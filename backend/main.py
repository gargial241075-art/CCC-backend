# Run from the project root with:
#   uvicorn backend.main:app --reload --port 8000
# Or from inside backend/ with:
#   uvicorn main:app --reload --port 8000

from contextlib import asynccontextmanager
from datetime import datetime, timedelta
import json
import re
import secrets
import sqlite3
import sys
from pathlib import Path
from typing import Optional
import uuid

from fastapi import (
    Body,
    FastAPI,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from fastapi.middleware.cors import CORSMiddleware

# Ensure sibling imports work whether launched as `backend.main:app` or `main:app`.
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import get_connection, init_db
from eta_model import get_model_info, is_break_rush_time, predict_eta
from models import (
    AddGroupItemRequest,
    AnalyticsSummaryResponse,
    BatchGroupResponse,
    CancelOrderRequest,
    CancelOrderResponse,
    CheckoutGroupCartRequest,
    CreateGroupCartRequest,
    CreateOrderRequest,
    EtaModelInfoResponse,
    EtaPredictRequest,
    EtaPredictResponse,
    GroupCartItemResponse,
    GroupCartMemberResponse,
    GroupCartResponse,
    HealthResponse,
    InventoryAdjustRequest,
    InventoryItemResponse,
    JoinGroupCartRequest,
    JoinGroupCartResponse,
    MemberSplitItem,
    MemberSplitResponse,
    MenuItemResponse,
    OrderItemResponse,
    OrderResponse,
    OrderStatusUpdate,
    RescheduleOrderRequest,
    SlotResponse,
    SplitBillResponse,
    StockUpdateRequest,
    SwapOfferRequest,
    SwapRespondRequest,
    SwapRespondResponse,
    ToggleReadyRequest,
    TopSellingItemResponse,
    UpdateGroupItemRequest,
)
from scheduling import (
    FIXED_BREAK_SLOTS,
    IST,
    compute_pickup_and_kitchen_start,
    evaluate_slot_status,
    get_now_ist,
    parse_hhmm,
)
from seed import seed_inventory_items, seed_menu_items


# ---------------------------------------------------------------------------
# WebSocket Connection Managers
# ---------------------------------------------------------------------------
class ConnectionManager:
    """Manages active WebSocket clients and broadcasts real-time order events."""

    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict) -> None:
        """Broadcast a JSON event to all connected clients, dropping dead sockets."""
        disconnected: list[WebSocket] = []
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)

        for connection in disconnected:
            self.disconnect(connection)


class RoomConnectionManager:
    """Manages room-based WebSocket clients keyed by 4-digit group cart code."""

    def __init__(self) -> None:
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, room_code: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.rooms.setdefault(room_code, []).append(websocket)

    def disconnect(self, room_code: str, websocket: WebSocket) -> None:
        connections = self.rooms.get(room_code)
        if not connections:
            return
        if websocket in connections:
            connections.remove(websocket)
        if not connections:
            self.rooms.pop(room_code, None)

    async def broadcast(self, room_code: str, message: dict) -> None:
        """Broadcast a JSON event only to phones joined to the specified room."""
        connections = list(self.rooms.get(room_code, []))
        disconnected: list[WebSocket] = []
        for connection in connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)

        for connection in disconnected:
            self.disconnect(room_code, connection)


orders_ws_manager = ConnectionManager()
group_cart_ws_manager = RoomConnectionManager()


# ---------------------------------------------------------------------------
# Row Mapping & Shared Domain Helpers
# ---------------------------------------------------------------------------
def _row_to_menu_item(row: sqlite3.Row) -> MenuItemResponse:
    """Convert a SQLite row from menu_items into a MenuItemResponse model."""
    raw_tags = row["mood_tags"] or "[]"
    try:
        mood_tags = json.loads(raw_tags)
        if not isinstance(mood_tags, list):
            mood_tags = []
    except json.JSONDecodeError:
        mood_tags = []

    return MenuItemResponse(
        id=row["id"],
        name=row["name"],
        category=row["category"],
        price=row["price"],
        prep_time_mins=row["prep_time_mins"],
        image=row["image"],
        description=row["description"],
        mood_tags=mood_tags,
        in_stock=bool(row["in_stock"]),
        is_popular=bool(row["is_popular"]),
    )


def _row_to_order_item(row: sqlite3.Row) -> OrderItemResponse:
    """Convert a SQLite row from order_items into an OrderItemResponse model."""
    return OrderItemResponse(
        id=row["id"],
        item_id=row["item_id"],
        item_name=row["item_name"],
        quantity=row["quantity"],
        unit_price=row["unit_price"],
        added_by=row["added_by"],
        member_id=row["member_id"],
    )


def _rows_to_orders(
    conn: sqlite3.Connection, order_rows: list[sqlite3.Row]
) -> list[OrderResponse]:
    """Hydrate order rows with their nested order_items in a single batched query."""
    if not order_rows:
        return []

    order_ids = [row["id"] for row in order_rows]
    placeholders = ",".join("?" for _ in order_ids)
    item_rows = conn.execute(
        f"""
        SELECT id, order_id, item_id, item_name, quantity, unit_price, added_by, member_id
        FROM order_items
        WHERE order_id IN ({placeholders})
        ORDER BY id ASC
        """,
        order_ids,
    ).fetchall()

    items_by_order: dict[str, list[OrderItemResponse]] = {oid: [] for oid in order_ids}
    for item_row in item_rows:
        items_by_order[item_row["order_id"]].append(_row_to_order_item(item_row))

    return [
        OrderResponse(
            id=row["id"],
            token_number=row["token_number"],
            table_number=row["table_number"],
            customer_name=row["customer_name"] or "Guest",
            group_code=row["group_code"],
            status=row["status"],
            payment_method=row["payment_method"],
            total_amount=row["total_amount"],
            scheduled_slot=row["scheduled_slot"],
            scheduled_for=row["scheduled_for"],
            kitchen_start_at=row["kitchen_start_at"],
            rescheduled_from=row["rescheduled_from"],
            reschedule_note=row["reschedule_note"],
            swap_offer_message=row["swap_offer_message"],
            swap_status=row["swap_status"],
            refundable=bool(row["refundable"]),
            items=items_by_order.get(row["id"], []),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
        for row in order_rows
    ]


def _next_token_number(conn: sqlite3.Connection) -> tuple[str, str]:
    """Generate the next sequential order ID and Digital Token (#CC-101, #CC-102, ...)."""
    rows = conn.execute("SELECT token_number FROM orders").fetchall()
    max_num = 100
    for row in rows:
        token = row["token_number"] or ""
        match = re.fullmatch(r"#?CC-(\d+)", token.strip(), re.IGNORECASE)
        if match:
            max_num = max(max_num, int(match.group(1)))

    next_num = max_num + 1
    return f"CC-{next_num}", f"#CC-{next_num}"


def _get_order_max_prep_time(conn: sqlite3.Connection, order_id: str) -> int:
    """Return the maximum prep_time_mins among an order's items (fallback 8 mins)."""
    row = conn.execute(
        """
        SELECT MAX(m.prep_time_mins)
        FROM order_items oi
        JOIN menu_items m ON m.id = oi.item_id
        WHERE oi.order_id = ?
        """,
        (order_id,),
    ).fetchone()
    if row and row[0] is not None:
        return int(row[0])
    return 8


def _validate_and_compute_slot(
    conn: sqlite3.Connection,
    slot_id: Optional[str],
    resolved_items: list[dict],
    now: datetime,
) -> tuple[Optional[str], Optional[str]]:
    """Validate fixed break-slot rules and return (scheduled_for, kitchen_start_at)."""
    if slot_id is None:
        return None, None

    slot_cfg = FIXED_BREAK_SLOTS[slot_id]
    slot_state = evaluate_slot_status(conn, slot_id, now)
    now_hm = (now.hour, now.minute)
    open_hm = parse_hhmm(slot_cfg["window_open"])
    close_hm = parse_hhmm(slot_cfg["window_close"])

    if now_hm < open_hm:
        raise HTTPException(
            status_code=400,
            detail=f"Opens at {slot_cfg['window_open_label']}",
        )
    if now_hm > close_hm:
        raise HTTPException(
            status_code=400,
            detail="Pre-order window closed",
        )
    if slot_state["remaining"] <= 0:
        raise HTTPException(
            status_code=400,
            detail="Break slot is full",
        )

    max_prep_time = max(entry["prep_time_mins"] for entry in resolved_items)
    return compute_pickup_and_kitchen_start(
        slot_cfg["target_pickup"], max_prep_time, now
    )


def _generate_unique_group_code(conn: sqlite3.Connection) -> str:
    """Generate a unique 4-digit Buddy Run join code."""
    for _ in range(100):
        candidate = f"{secrets.randbelow(9000) + 1000}"
        exists = conn.execute(
            "SELECT 1 FROM group_carts WHERE code = ?", (candidate,)
        ).fetchone()
        if exists is None:
            return candidate
    raise HTTPException(
        status_code=500, detail="Unable to allocate a unique group cart code"
    )


def _build_group_cart_response(
    conn: sqlite3.Connection, code: str
) -> GroupCartResponse:
    """Fetch and hydrate a group cart with members, items, and live total_amount."""
    cart_row = conn.execute(
        "SELECT * FROM group_carts WHERE code = ?", (code,)
    ).fetchone()
    if cart_row is None:
        raise HTTPException(status_code=404, detail=f"Group cart '{code}' not found")

    member_rows = conn.execute(
        """
        SELECT id, name, is_ready
        FROM group_cart_members
        WHERE group_code = ?
        ORDER BY rowid ASC
        """,
        (code,),
    ).fetchall()

    item_rows = conn.execute(
        """
        SELECT
            gci.id,
            gci.item_id,
            gci.quantity,
            gci.added_by,
            gci.member_id,
            m.name AS item_name,
            m.price AS unit_price
        FROM group_cart_items gci
        JOIN menu_items m ON m.id = gci.item_id
        WHERE gci.group_code = ?
        ORDER BY gci.id ASC
        """,
        (code,),
    ).fetchall()

    items: list[GroupCartItemResponse] = []
    total_amount = 0
    for row in item_rows:
        unit_price = int(row["unit_price"])
        quantity = int(row["quantity"])
        line_total = unit_price * quantity
        total_amount += line_total
        items.append(
            GroupCartItemResponse(
                id=row["id"],
                item_id=row["item_id"],
                item_name=row["item_name"],
                unit_price=unit_price,
                quantity=quantity,
                line_total=line_total,
                added_by=row["added_by"],
                member_id=row["member_id"],
            )
        )

    members = [
        GroupCartMemberResponse(
            id=row["id"],
            name=row["name"],
            is_ready=bool(row["is_ready"]),
        )
        for row in member_rows
    ]

    return GroupCartResponse(
        code=cart_row["code"],
        table_number=cart_row["table_number"],
        host_name=cart_row["host_name"],
        status=cart_row["status"],
        members=members,
        items=items,
        total_amount=total_amount,
        created_at=cart_row["created_at"],
    )


def _require_active_group_cart(conn: sqlite3.Connection, code: str) -> sqlite3.Row:
    """Return the group_carts row if it exists and is still active."""
    cart_row = conn.execute(
        "SELECT * FROM group_carts WHERE code = ?", (code,)
    ).fetchone()
    if cart_row is None:
        raise HTTPException(status_code=404, detail=f"Group cart '{code}' not found")
    if cart_row["status"] != "active":
        raise HTTPException(
            status_code=400,
            detail=f"Group cart '{code}' is not active (status: {cart_row['status']})",
        )
    return cart_row


def _inventory_status(current_stock: int, low_threshold: int, mid_threshold: int) -> str:
    """Compute stock health label from current stock and thresholds."""
    if current_stock <= low_threshold:
        return "low"
    if current_stock <= mid_threshold:
        return "mid"
    return "good"


def _row_to_inventory_item(row: sqlite3.Row) -> InventoryItemResponse:
    """Convert an inventory_items row into InventoryItemResponse with computed status."""
    raw_links = row["linked_menu_ids"] or "[]"
    try:
        linked = json.loads(raw_links)
        if not isinstance(linked, list):
            linked = []
    except json.JSONDecodeError:
        linked = []

    current_stock = int(row["current_stock"])
    low_t = int(row["low_threshold"])
    mid_t = int(row["mid_threshold"])
    return InventoryItemResponse(
        id=row["id"],
        name=row["name"],
        unit=row["unit"],
        current_stock=current_stock,
        max_stock=int(row["max_stock"]),
        low_threshold=low_t,
        mid_threshold=mid_t,
        linked_menu_ids=linked,
        status=_inventory_status(current_stock, low_t, mid_t),
    )


def _sync_linked_menu_stock(
    conn: sqlite3.Connection, linked_menu_ids: list[str], current_stock: int
) -> None:
    """Auto-flip linked menu items to sold out (0) at zero stock and back to 1 above zero."""
    if not linked_menu_ids:
        return
    flag = 1 if current_stock > 0 else 0
    placeholders = ",".join("?" for _ in linked_menu_ids)
    conn.execute(
        f"UPDATE menu_items SET in_stock = ? WHERE id IN ({placeholders})",
        [flag, *linked_menu_ids],
    )


def _check_and_deduct_inventory(
    conn: sqlite3.Connection, resolved_items: list[dict]
) -> list[InventoryItemResponse]:
    """Atomically verify & deduct inventory inside an open BEGIN IMMEDIATE transaction.

    Aggregates required quantities per inventory pool so multiple items sharing the
    same raw ingredient cannot oversell past zero. Raises HTTP 400 on insufficient stock.
    """
    inv_rows = conn.execute("SELECT * FROM inventory_items").fetchall()
    if not inv_rows:
        return []

    inv_by_id: dict[str, sqlite3.Row] = {}
    menu_to_inv_id: dict[str, str] = {}
    linked_by_inv: dict[str, list[str]] = {}

    for row in inv_rows:
        inv_id = row["id"]
        inv_by_id[inv_id] = row
        parsed = _row_to_inventory_item(row).linked_menu_ids
        linked_by_inv[inv_id] = parsed
        for menu_id in parsed:
            menu_to_inv_id[menu_id] = inv_id

    required_by_inv: dict[str, int] = {}
    item_names_by_inv: dict[str, list[str]] = {}

    for entry in resolved_items:
        inv_id = menu_to_inv_id.get(entry["item_id"])
        if inv_id is None:
            continue
        required_by_inv[inv_id] = required_by_inv.get(inv_id, 0) + int(entry["quantity"])
        names = item_names_by_inv.setdefault(inv_id, [])
        if entry["item_name"] not in names:
            names.append(entry["item_name"])

    # Pass 1: verify every required pool BEFORE mutating any stock row.
    for inv_id, needed in required_by_inv.items():
        row = inv_by_id[inv_id]
        available = int(row["current_stock"])
        if available < needed:
            names = item_names_by_inv[inv_id]
            display_name = names[0] if len(names) == 1 else row["name"]
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Sorry! {display_name} just sold out (only {available} left). "
                    "Please remove or adjust it to continue."
                ),
            )

    # Pass 2: deduct quantities and auto-sync linked menu_items.in_stock.
    updated_inventory: list[InventoryItemResponse] = []
    for inv_id, needed in required_by_inv.items():
        row = inv_by_id[inv_id]
        new_stock = max(0, int(row["current_stock"]) - needed)
        conn.execute(
            "UPDATE inventory_items SET current_stock = ? WHERE id = ?",
            (new_stock, inv_id),
        )
        if new_stock == 0:
            _sync_linked_menu_stock(conn, linked_by_inv[inv_id], 0)
        fresh_row = conn.execute(
            "SELECT * FROM inventory_items WHERE id = ?", (inv_id,)
        ).fetchone()
        updated_inventory.append(_row_to_inventory_item(fresh_row))

    return updated_inventory


def _now_iso() -> str:
    return get_now_ist().isoformat()


# ---------------------------------------------------------------------------
# FastAPI App Setup
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize SQLite schema and seed menu_items / inventory_items when empty."""
    init_db()
    conn = get_connection()
    try:
        menu_count = conn.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0]
        inv_count = conn.execute("SELECT COUNT(*) FROM inventory_items").fetchone()[0]
    finally:
        conn.close()

    if menu_count == 0:
        seed_menu_items()
    if inv_count == 0:
        seed_inventory_items()
    yield


app = FastAPI(
    title="Chilly Chills Cafe API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Step 1 Endpoints: Health & Menu
# ---------------------------------------------------------------------------
@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(status="ok", service="Chilly Chills Cafe API")


@app.get("/api/menu", response_model=list[MenuItemResponse])
def list_menu_items(
    category: Optional[str] = Query(default=None, description="Filter by menu category"),
    mood: Optional[str] = Query(
        default=None,
        description="Filter by campus mood: broke-week, 5-min-dash, comfort, study-fuel",
    ),
    search: Optional[str] = Query(
        default=None, description="Case-insensitive substring match on item name"
    ),
    in_stock_only: bool = Query(
        default=False, description="When true, return only in-stock items"
    ),
) -> list[MenuItemResponse]:
    """Return menu items filtered by optional category, mood, search, and stock flags."""
    clauses: list[str] = []
    params: list[object] = []

    if category and category.strip().lower() != "all":
        clauses.append("LOWER(category) = LOWER(?)")
        params.append(category.strip())

    if search and search.strip():
        clauses.append("LOWER(name) LIKE LOWER(?)")
        params.append(f"%{search.strip()}%")

    if in_stock_only:
        clauses.append("in_stock = 1")

    normalized_mood = mood.strip().lower() if mood and mood.strip() else None
    if normalized_mood == "broke-week":
        clauses.append("price <= 50")
    elif normalized_mood == "5-min-dash":
        clauses.append("prep_time_mins <= 6")

    sql = "SELECT * FROM menu_items"
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY rowid ASC"

    conn = get_connection()
    try:
        rows = conn.execute(sql, params).fetchall()
    finally:
        conn.close()

    items = [_row_to_menu_item(row) for row in rows]

    # Tag-based campus moods (comfort, study-fuel, or any other tag in mood_tags).
    if normalized_mood and normalized_mood not in ("broke-week", "5-min-dash"):
        items = [
            item
            for item in items
            if normalized_mood in [tag.lower() for tag in item.mood_tags]
        ]

    return items


@app.get("/api/menu/{item_id}", response_model=MenuItemResponse)
def get_menu_item(item_id: str) -> MenuItemResponse:
    """Return a single menu item by its ID."""
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM menu_items WHERE id = ?", (item_id,)
        ).fetchone()
    finally:
        conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail=f"Menu item '{item_id}' not found")

    return _row_to_menu_item(row)


@app.patch("/api/menu/{item_id}/stock", response_model=MenuItemResponse)
def update_menu_item_stock(
    item_id: str, payload: StockUpdateRequest
) -> MenuItemResponse:
    """Toggle menu item availability from the Kitchen Board."""
    conn = get_connection()
    try:
        cursor = conn.execute(
            "UPDATE menu_items SET in_stock = ? WHERE id = ?",
            (1 if payload.in_stock else 0, item_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404, detail=f"Menu item '{item_id}' not found"
            )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM menu_items WHERE id = ?", (item_id,)
        ).fetchone()
    finally:
        conn.close()

    return _row_to_menu_item(row)


# ---------------------------------------------------------------------------
# Step 3 Endpoint: Fixed Break Pre-Order Slots
# ---------------------------------------------------------------------------
@app.get("/api/slots", response_model=list[SlotResponse])
def list_break_slots() -> list[SlotResponse]:
    """Return live window status and remaining capacity for both fixed break slots."""
    now = get_now_ist()
    conn = get_connection()
    try:
        return [
            SlotResponse(**evaluate_slot_status(conn, slot_id, now))
            for slot_id in FIXED_BREAK_SLOTS
        ]
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Step 2 & Step 3 Endpoints: Orders, Tokens, Scheduling, Reschedule & Cancel
# ---------------------------------------------------------------------------
@app.post(
    "/api/orders",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_order(payload: CreateOrderRequest) -> OrderResponse:
    """Validate cart items, optional break slot, calculate total server-side, assign a token, and broadcast."""
    now = get_now_ist()
    slot_id = payload.scheduled_slot

    if slot_id is not None and slot_id not in FIXED_BREAK_SLOTS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid scheduled_slot '{slot_id}'. Allowed values: 'break_1130', 'break_1400'.",
        )

    conn = get_connection()
    # Explicit transaction prevents duplicate tokens and slot overbooking under concurrent writes.
    conn.isolation_level = None
    try:
        conn.execute("BEGIN IMMEDIATE")

        resolved_items: list[dict] = []
        total_amount = 0

        for item in payload.items:
            menu_row = conn.execute(
                "SELECT id, name, price, prep_time_mins, in_stock FROM menu_items WHERE id = ?",
                (item.item_id,),
            ).fetchone()
            if menu_row is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"Menu item '{item.item_id}' not found",
                )
            if not bool(menu_row["in_stock"]):
                raise HTTPException(
                    status_code=400,
                    detail=f"Menu item '{menu_row['name']}' is currently out of stock",
                )

            unit_price = int(menu_row["price"])
            total_amount += unit_price * item.quantity
            resolved_items.append(
                {
                    "item_id": menu_row["id"],
                    "item_name": menu_row["name"],
                    "quantity": item.quantity,
                    "unit_price": unit_price,
                    "prep_time_mins": int(menu_row["prep_time_mins"]),
                    "added_by": item.added_by,
                    "member_id": item.member_id,
                }
            )

        scheduled_for, kitchen_start_at = _validate_and_compute_slot(
            conn, slot_id, resolved_items, now
        )
        updated_inventory = _check_and_deduct_inventory(conn, resolved_items)

        order_id, token_number = _next_token_number(conn)
        now_iso = now.isoformat()

        conn.execute(
            """
            INSERT INTO orders (
                id, token_number, table_number, customer_name,
                status, payment_method, total_amount,
                scheduled_slot, scheduled_for, kitchen_start_at,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_id,
                token_number,
                payload.table_number,
                payload.customer_name,
                "pending",
                payload.payment_method,
                total_amount,
                slot_id,
                scheduled_for,
                kitchen_start_at,
                now_iso,
                now_iso,
            ),
        )

        for entry in resolved_items:
            conn.execute(
                """
                INSERT INTO order_items (
                    order_id, item_id, item_name, quantity, unit_price, added_by, member_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order_id,
                    entry["item_id"],
                    entry["item_name"],
                    entry["quantity"],
                    entry["unit_price"],
                    entry["added_by"],
                    entry["member_id"],
                ),
            )

        conn.execute("COMMIT")

        order_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (order_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [order_row])[0]
    except Exception:
        if conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {"event": "order_created", "order": order.model_dump()}
    )
    for inv_item in updated_inventory:
        await orders_ws_manager.broadcast(
            {"event": "inventory_updated", "item": inv_item.model_dump()}
        )
    return order


@app.get("/api/orders", response_model=list[OrderResponse])
def list_orders(
    order_status: Optional[str] = Query(
        default=None, alias="status", description="Filter orders by status"
    ),
    table_number: Optional[str] = Query(
        default=None, description="Filter orders by table number"
    ),
    active_only: bool = Query(
        default=False,
        description="When true, exclude collected and cancelled orders",
    ),
) -> list[OrderResponse]:
    """Return orders sorted newest first with their nested items."""
    clauses: list[str] = []
    params: list[object] = []

    if order_status and order_status.strip():
        clauses.append("LOWER(status) = LOWER(?)")
        params.append(order_status.strip())

    if table_number and table_number.strip():
        clauses.append("LOWER(table_number) = LOWER(?)")
        params.append(table_number.strip())

    if active_only:
        clauses.append("status NOT IN ('collected', 'cancelled')")

    sql = "SELECT * FROM orders"
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY created_at DESC, rowid DESC"

    conn = get_connection()
    try:
        rows = conn.execute(sql, params).fetchall()
        return _rows_to_orders(conn, rows)
    finally:
        conn.close()


@app.get("/api/orders/last", response_model=OrderResponse)
def get_last_order(
    customer_name: Optional[str] = Query(
        default=None, description="Filter by customer name (case-insensitive)"
    ),
    table_number: Optional[str] = Query(
        default=None, description="Filter by table number (case-insensitive)"
    ),
) -> OrderResponse:
    """Return the most recent non-cancelled order for 1-tap Reorder My Usual."""
    clauses = ["status != 'cancelled'"]
    params: list[object] = []

    if customer_name and customer_name.strip():
        clauses.append("LOWER(customer_name) = LOWER(?)")
        params.append(customer_name.strip())

    if table_number and table_number.strip():
        clauses.append("LOWER(table_number) = LOWER(?)")
        params.append(table_number.strip())

    sql = f"SELECT * FROM orders WHERE {' AND '.join(clauses)} ORDER BY created_at DESC, rowid DESC LIMIT 1"

    conn = get_connection()
    try:
        row = conn.execute(sql, params).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="No previous order found")
        return _rows_to_orders(conn, [row])[0]
    finally:
        conn.close()


@app.get("/api/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: str) -> OrderResponse:
    """Return a single order by its ID or token number."""
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM orders WHERE id = ? OR token_number = ?",
            (order_id, order_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found")
        return _rows_to_orders(conn, [row])[0]
    finally:
        conn.close()


@app.patch("/api/orders/{order_id}/status", response_model=OrderResponse)
async def update_order_status(
    order_id: str, payload: OrderStatusUpdate
) -> OrderResponse:
    """Update order status and broadcast an order_updated WebSocket event."""
    now_iso = _now_iso()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT id FROM orders WHERE id = ? OR token_number = ?",
            (order_id, order_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found")

        resolved_id = row["id"]
        conn.execute(
            "UPDATE orders SET status = ?, updated_at = ? WHERE id = ?",
            (payload.status, now_iso, resolved_id),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (resolved_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [updated_row])[0]
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {"event": "order_updated", "order": order.model_dump()}
    )
    return order


@app.patch("/api/orders/{order_id}/reschedule", response_model=OrderResponse)
async def reschedule_order(
    order_id: str, payload: RescheduleOrderRequest
) -> OrderResponse:
    """Reschedule an order to a custom HH:MM pickup time anytime before collection/cancellation."""
    now = get_now_ist()
    now_iso = now.isoformat()

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM orders WHERE id = ? OR token_number = ?",
            (order_id, order_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found")

        if row["status"] in ("cancelled", "collected"):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot reschedule an order that is already {row['status']}",
            )

        resolved_id = row["id"]
        previous_time = row["scheduled_for"] if row["scheduled_for"] else "Immediate"
        max_prep_time = _get_order_max_prep_time(conn, resolved_id)
        new_scheduled_for, new_kitchen_start_at = compute_pickup_and_kitchen_start(
            payload.new_time, max_prep_time, now
        )

        conn.execute(
            """
            UPDATE orders
            SET scheduled_slot = 'custom',
                scheduled_for = ?,
                kitchen_start_at = ?,
                rescheduled_from = ?,
                reschedule_note = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (
                new_scheduled_for,
                new_kitchen_start_at,
                previous_time,
                payload.note,
                now_iso,
                resolved_id,
            ),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (resolved_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [updated_row])[0]
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {
            "event": "order_rescheduled",
            "order": order.model_dump(),
            "message": f"Token {order.token_number} rescheduled to {payload.new_time}",
        }
    )
    return order


@app.post("/api/orders/{order_id}/cancel", response_model=CancelOrderResponse)
async def cancel_order(
    order_id: str, payload: Optional[CancelOrderRequest] = Body(default=None)
) -> CancelOrderResponse:
    """Cancel an order anytime before collection (non-refundable)."""
    now_iso = _now_iso()
    reason = payload.reason if payload is not None else None

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM orders WHERE id = ? OR token_number = ?",
            (order_id, order_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found")

        if row["status"] in ("cancelled", "collected"):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot cancel an order that is already {row['status']}",
            )

        resolved_id = row["id"]
        new_note = (
            f"Cancelled: {reason}" if reason is not None else row["reschedule_note"]
        )

        conn.execute(
            """
            UPDATE orders
            SET status = 'cancelled',
                reschedule_note = ?,
                refundable = 0,
                updated_at = ?
            WHERE id = ?
            """,
            (new_note, now_iso, resolved_id),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (resolved_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [updated_row])[0]
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {
            "event": "order_cancelled",
            "order": order.model_dump(),
            "message": f"Token {order.token_number} cancelled by student",
        }
    )
    return CancelOrderResponse(
        order=order,
        refundable=False,
        warning="Order cancelled. Payment is non-refundable.",
    )


# ---------------------------------------------------------------------------
# Step 4 Endpoints: Buddy Run (Shared Group Cart) & Smart Split Bill
# ---------------------------------------------------------------------------
@app.post(
    "/api/group-carts",
    response_model=GroupCartResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_group_cart(payload: CreateGroupCartRequest) -> GroupCartResponse:
    """Create a new Buddy Run shared group cart with a unique 4-digit join code."""
    now_iso = _now_iso()
    conn = get_connection()
    conn.isolation_level = None
    try:
        conn.execute("BEGIN IMMEDIATE")
        code = _generate_unique_group_code(conn)
        host_id = f"m-{uuid.uuid4().hex[:8]}"

        conn.execute(
            """
            INSERT INTO group_carts (code, table_number, host_name, status, created_at)
            VALUES (?, ?, ?, 'active', ?)
            """,
            (code, payload.table_number, payload.host_name, now_iso),
        )
        conn.execute(
            """
            INSERT INTO group_cart_members (id, group_code, name, is_ready)
            VALUES (?, ?, ?, 0)
            """,
            (host_id, code, payload.host_name),
        )
        conn.execute("COMMIT")
        return _build_group_cart_response(conn, code)
    except Exception:
        if conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


@app.post("/api/group-carts/{code}/join", response_model=JoinGroupCartResponse)
async def join_group_cart(
    code: str, payload: JoinGroupCartRequest
) -> JoinGroupCartResponse:
    """Join an active Buddy Run cart and broadcast the updated member list."""
    conn = get_connection()
    try:
        _require_active_group_cart(conn, code)
        member_id = f"m-{uuid.uuid4().hex[:8]}"
        conn.execute(
            """
            INSERT INTO group_cart_members (id, group_code, name, is_ready)
            VALUES (?, ?, ?, 0)
            """,
            (member_id, code, payload.name),
        )
        conn.commit()
        cart = _build_group_cart_response(conn, code)
    finally:
        conn.close()

    await group_cart_ws_manager.broadcast(
        code, {"event": "group_cart_updated", "cart": cart.model_dump()}
    )
    return JoinGroupCartResponse(member_id=member_id, cart=cart)


@app.get("/api/group-carts/{code}", response_model=GroupCartResponse)
def get_group_cart(code: str) -> GroupCartResponse:
    """Return the live state of a Buddy Run shared group cart."""
    conn = get_connection()
    try:
        return _build_group_cart_response(conn, code)
    finally:
        conn.close()


@app.post("/api/group-carts/{code}/items", response_model=GroupCartResponse)
async def add_group_cart_item(
    code: str, payload: AddGroupItemRequest
) -> GroupCartResponse:
    """Add an item (or increment quantity) for a member in an active group cart."""
    conn = get_connection()
    try:
        _require_active_group_cart(conn, code)

        member_row = conn.execute(
            "SELECT id, name FROM group_cart_members WHERE id = ? AND group_code = ?",
            (payload.member_id, code),
        ).fetchone()
        if member_row is None:
            raise HTTPException(
                status_code=400,
                detail=f"Member '{payload.member_id}' does not belong to group cart '{code}'",
            )

        menu_row = conn.execute(
            "SELECT id, name, in_stock FROM menu_items WHERE id = ?",
            (payload.item_id,),
        ).fetchone()
        if menu_row is None:
            raise HTTPException(
                status_code=400,
                detail=f"Menu item '{payload.item_id}' not found",
            )
        if not bool(menu_row["in_stock"]):
            raise HTTPException(
                status_code=400,
                detail=f"Menu item '{menu_row['name']}' is currently out of stock",
            )

        existing = conn.execute(
            """
            SELECT id, quantity
            FROM group_cart_items
            WHERE group_code = ? AND member_id = ? AND item_id = ?
            """,
            (code, payload.member_id, payload.item_id),
        ).fetchone()
        if existing is not None:
            conn.execute(
                "UPDATE group_cart_items SET quantity = ? WHERE id = ?",
                (int(existing["quantity"]) + payload.quantity, existing["id"]),
            )
        else:
            conn.execute(
                """
                INSERT INTO group_cart_items (
                    group_code, item_id, quantity, added_by, member_id
                ) VALUES (?, ?, ?, ?, ?)
                """,
                (code, payload.item_id, payload.quantity, member_row["name"], member_row["id"]),
            )

        conn.commit()
        cart = _build_group_cart_response(conn, code)
    finally:
        conn.close()

    await group_cart_ws_manager.broadcast(
        code, {"event": "group_cart_updated", "cart": cart.model_dump()}
    )
    return cart


@app.patch(
    "/api/group-carts/{code}/items/{cart_item_id}",
    response_model=GroupCartResponse,
)
async def update_group_cart_item(
    code: str, cart_item_id: int, payload: UpdateGroupItemRequest
) -> GroupCartResponse:
    """Update or remove a group cart item — strictly restricted to the member who added it."""
    conn = get_connection()
    try:
        _require_active_group_cart(conn, code)

        item_row = conn.execute(
            "SELECT * FROM group_cart_items WHERE id = ? AND group_code = ?",
            (cart_item_id, code),
        ).fetchone()
        if item_row is None:
            raise HTTPException(
                status_code=404,
                detail=f"Group cart item {cart_item_id} not found in cart '{code}'",
            )

        if item_row["member_id"] != payload.member_id:
            raise HTTPException(
                status_code=403,
                detail="Only the member who added this item can modify or remove it",
            )

        if payload.quantity == 0:
            conn.execute("DELETE FROM group_cart_items WHERE id = ?", (cart_item_id,))
        else:
            conn.execute(
                "UPDATE group_cart_items SET quantity = ? WHERE id = ?",
                (payload.quantity, cart_item_id),
            )

        conn.commit()
        cart = _build_group_cart_response(conn, code)
    finally:
        conn.close()

    await group_cart_ws_manager.broadcast(
        code, {"event": "group_cart_updated", "cart": cart.model_dump()}
    )
    return cart


@app.patch("/api/group-carts/{code}/ready", response_model=GroupCartResponse)
async def toggle_group_member_ready(
    code: str, payload: ToggleReadyRequest
) -> GroupCartResponse:
    """Toggle a member's 'I'm Ready' status in the group cart."""
    conn = get_connection()
    try:
        _require_active_group_cart(conn, code)

        cursor = conn.execute(
            """
            UPDATE group_cart_members
            SET is_ready = ?
            WHERE id = ? AND group_code = ?
            """,
            (1 if payload.is_ready else 0, payload.member_id, code),
        )
        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=400,
                detail=f"Member '{payload.member_id}' does not belong to group cart '{code}'",
            )

        conn.commit()
        cart = _build_group_cart_response(conn, code)
    finally:
        conn.close()

    await group_cart_ws_manager.broadcast(
        code, {"event": "group_cart_updated", "cart": cart.model_dump()}
    )
    return cart


@app.get("/api/group-carts/{code}/split", response_model=SplitBillResponse)
def get_group_cart_split(code: str) -> SplitBillResponse:
    """Return server-computed equal split and exact person-wise subtotals."""
    conn = get_connection()
    try:
        cart = _build_group_cart_response(conn, code)
    finally:
        conn.close()

    member_count = len(cart.members)
    equal_split = round(cart.total_amount / member_count, 2) if member_count > 0 else 0.0

    items_by_member: dict[str, list[MemberSplitItem]] = {
        m.id: [] for m in cart.members
    }
    subtotals: dict[str, int] = {m.id: 0 for m in cart.members}

    for item in cart.items:
        items_by_member.setdefault(item.member_id, []).append(
            MemberSplitItem(
                item_id=item.item_id,
                item_name=item.item_name,
                quantity=item.quantity,
                unit_price=item.unit_price,
                line_total=item.line_total,
            )
        )
        subtotals[item.member_id] = subtotals.get(item.member_id, 0) + item.line_total

    member_splits = [
        MemberSplitResponse(
            member_id=member.id,
            name=member.name,
            subtotal=subtotals.get(member.id, 0),
            items=items_by_member.get(member.id, []),
        )
        for member in cart.members
    ]

    return SplitBillResponse(
        code=cart.code,
        total_amount=cart.total_amount,
        member_count=member_count,
        equal_split=equal_split,
        member_splits=member_splits,
    )


@app.post(
    "/api/group-carts/{code}/checkout",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
)
async def checkout_group_cart(
    code: str, payload: CheckoutGroupCartRequest
) -> OrderResponse:
    """Lock a ready Buddy Run cart and convert it into one combined order."""
    now = get_now_ist()
    slot_id = payload.scheduled_slot

    if slot_id is not None and slot_id not in FIXED_BREAK_SLOTS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid scheduled_slot '{slot_id}'. Allowed values: 'break_1130', 'break_1400'.",
        )

    conn = get_connection()
    conn.isolation_level = None
    try:
        conn.execute("BEGIN IMMEDIATE")
        cart_row = _require_active_group_cart(conn, code)

        member_rows = conn.execute(
            """
            SELECT id, name, is_ready
            FROM group_cart_members
            WHERE group_code = ?
            ORDER BY rowid ASC
            """,
            (code,),
        ).fetchall()

        not_ready = [row["name"] for row in member_rows if not bool(row["is_ready"])]
        if not_ready:
            raise HTTPException(
                status_code=400,
                detail=f"All members must be ready before checkout. Waiting on: {', '.join(not_ready)}",
            )

        item_rows = conn.execute(
            """
            SELECT
                gci.item_id,
                gci.quantity,
                gci.added_by,
                gci.member_id,
                m.name AS item_name,
                m.price AS unit_price,
                m.prep_time_mins,
                m.in_stock
            FROM group_cart_items gci
            JOIN menu_items m ON m.id = gci.item_id
            WHERE gci.group_code = ?
            ORDER BY gci.id ASC
            """,
            (code,),
        ).fetchall()

        if not item_rows:
            raise HTTPException(
                status_code=400,
                detail="Cannot checkout an empty group cart",
            )

        resolved_items: list[dict] = []
        total_amount = 0
        for row in item_rows:
            if not bool(row["in_stock"]):
                raise HTTPException(
                    status_code=400,
                    detail=f"Menu item '{row['item_name']}' is currently out of stock",
                )
            unit_price = int(row["unit_price"])
            quantity = int(row["quantity"])
            total_amount += unit_price * quantity
            resolved_items.append(
                {
                    "item_id": row["item_id"],
                    "item_name": row["item_name"],
                    "quantity": quantity,
                    "unit_price": unit_price,
                    "prep_time_mins": int(row["prep_time_mins"]),
                    "added_by": row["added_by"],
                    "member_id": row["member_id"],
                }
            )

        scheduled_for, kitchen_start_at = _validate_and_compute_slot(
            conn, slot_id, resolved_items, now
        )
        updated_inventory = _check_and_deduct_inventory(conn, resolved_items)

        order_id, token_number = _next_token_number(conn)
        now_iso = now.isoformat()

        conn.execute(
            """
            INSERT INTO orders (
                id, token_number, table_number, customer_name, group_code,
                status, payment_method, total_amount,
                scheduled_slot, scheduled_for, kitchen_start_at,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_id,
                token_number,
                cart_row["table_number"],
                cart_row["host_name"],
                code,
                "pending",
                payload.payment_method,
                total_amount,
                slot_id,
                scheduled_for,
                kitchen_start_at,
                now_iso,
                now_iso,
            ),
        )

        for entry in resolved_items:
            conn.execute(
                """
                INSERT INTO order_items (
                    order_id, item_id, item_name, quantity, unit_price, added_by, member_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order_id,
                    entry["item_id"],
                    entry["item_name"],
                    entry["quantity"],
                    entry["unit_price"],
                    entry["added_by"],
                    entry["member_id"],
                ),
            )

        conn.execute(
            "UPDATE group_carts SET status = 'checked_out' WHERE code = ?",
            (code,),
        )
        conn.execute("COMMIT")

        order_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (order_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [order_row])[0]
        updated_cart = _build_group_cart_response(conn, code)
    except Exception:
        if conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {"event": "order_created", "order": order.model_dump()}
    )
    for inv_item in updated_inventory:
        await orders_ws_manager.broadcast(
            {"event": "inventory_updated", "item": inv_item.model_dump()}
        )
    await group_cart_ws_manager.broadcast(
        code,
        {
            "event": "group_cart_checked_out",
            "code": code,
            "order": order.model_dump(),
            "cart": updated_cart.model_dump(),
        },
    )
    return order


# ---------------------------------------------------------------------------
# Step 5 Endpoints: Smart Kitchen Batching, Analytics & ML ETA Prediction
# ---------------------------------------------------------------------------
def _parse_iso_ist(raw_ts: Optional[str]) -> Optional[datetime]:
    """Parse an ISO timestamp string safely into an IST-aware datetime."""
    if not raw_ts:
        return None
    try:
        dt = datetime.fromisoformat(raw_ts)
        if dt.tzinfo is None:
            return dt.replace(tzinfo=IST)
        return dt.astimezone(IST)
    except ValueError:
        return None


def _slot_key_and_label(scheduled_slot: Optional[str]) -> tuple[str, str]:
    """Map an order's scheduled_slot to a consistent batch key and display label."""
    if scheduled_slot in FIXED_BREAK_SLOTS:
        return scheduled_slot, FIXED_BREAK_SLOTS[scheduled_slot]["label"]
    if scheduled_slot == "custom":
        return "custom", "Custom"
    return "immediate", "Immediate"


@app.get("/api/kitchen/batching", response_model=list[BatchGroupResponse])
def get_kitchen_batching() -> list[BatchGroupResponse]:
    """Group identical active items sharing a break slot or recent immediate window."""
    now = get_now_ist()
    recent_cutoff = now - timedelta(minutes=10)

    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                o.id AS order_id,
                o.token_number,
                o.scheduled_slot,
                o.created_at,
                oi.item_id,
                oi.item_name,
                oi.quantity
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            WHERE o.status IN ('pending', 'preparing')
            ORDER BY o.created_at ASC, oi.id ASC
            """
        ).fetchall()
    finally:
        conn.close()

    groups: dict[tuple[str, str], dict] = {}
    for row in rows:
        slot_key, slot_label = _slot_key_and_label(row["scheduled_slot"])
        if slot_key == "immediate":
            created_dt = _parse_iso_ist(row["created_at"])
            if created_dt is None or created_dt < recent_cutoff:
                continue

        key = (slot_key, row["item_id"])
        entry = groups.setdefault(
            key,
            {
                "item_id": row["item_id"],
                "item_name": row["item_name"],
                "total_quantity": 0,
                "order_ids": set(),
                "tokens": [],
                "slot_label": slot_label,
            },
        )
        entry["total_quantity"] += int(row["quantity"])
        if row["order_id"] not in entry["order_ids"]:
            entry["order_ids"].add(row["order_id"])
            entry["tokens"].append(row["token_number"])

    batches: list[BatchGroupResponse] = []
    for entry in groups.values():
        order_count = len(entry["order_ids"])
        total_qty = entry["total_quantity"]
        if total_qty < 2 and order_count < 2:
            continue

        suffix = (
            f" ({entry['slot_label']})" if entry["slot_label"] != "Immediate" else ""
        )
        batches.append(
            BatchGroupResponse(
                item_id=entry["item_id"],
                item_name=entry["item_name"],
                total_quantity=total_qty,
                order_count=order_count,
                tokens=entry["tokens"],
                slot_label=entry["slot_label"],
                suggestion=f"Batch {total_qty}x {entry['item_name']} together{suffix}",
            )
        )

    batches.sort(key=lambda b: (-b.total_quantity, -b.order_count, b.item_name))
    return batches


@app.get("/api/analytics", response_model=AnalyticsSummaryResponse)
def get_daily_analytics(
    date: Optional[str] = Query(
        default=None,
        description="Target date in YYYY-MM-DD format (defaults to today in IST)",
    ),
) -> AnalyticsSummaryResponse:
    """Compute order counts, revenue, average order value, peak slot, and top 5 items."""
    if date and date.strip():
        target_date = date.strip()
        try:
            datetime.strptime(target_date, "%Y-%m-%d")
        except ValueError as exc:
            raise HTTPException(
                status_code=400,
                detail="Invalid date format. Expected YYYY-MM-DD.",
            ) from exc
    else:
        target_date = get_now_ist().date().isoformat()

    date_prefix = f"{target_date}%"
    conn = get_connection()
    try:
        order_rows = conn.execute(
            """
            SELECT status, total_amount, scheduled_slot
            FROM orders
            WHERE created_at LIKE ?
            """,
            (date_prefix,),
        ).fetchall()

        top_rows = conn.execute(
            """
            SELECT
                oi.item_id,
                oi.item_name,
                SUM(oi.quantity) AS quantity_sold,
                SUM(oi.quantity * oi.unit_price) AS revenue
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE o.created_at LIKE ?
              AND o.status != 'cancelled'
            GROUP BY oi.item_id, oi.item_name
            ORDER BY quantity_sold DESC, revenue DESC, oi.item_name ASC
            LIMIT 5
            """,
            (date_prefix,),
        ).fetchall()
    finally:
        conn.close()

    total_orders = len(order_rows)
    completed_orders = sum(1 for r in order_rows if r["status"] == "collected")
    active_orders = sum(
        1 for r in order_rows if r["status"] in ("pending", "preparing", "ready")
    )
    cancelled_orders = sum(1 for r in order_rows if r["status"] == "cancelled")

    valid_orders = [r for r in order_rows if r["status"] != "cancelled"]
    total_revenue = sum(int(r["total_amount"]) for r in valid_orders)
    average_order_value = (
        round(total_revenue / len(valid_orders), 2) if valid_orders else 0.0
    )

    slot_counts: dict[str, int] = {}
    for row in valid_orders:
        slot = row["scheduled_slot"] if row["scheduled_slot"] else "immediate"
        slot_counts[slot] = slot_counts.get(slot, 0) + 1
    peak_slot = (
        max(slot_counts.items(), key=lambda pair: pair[1])[0]
        if slot_counts
        else None
    )

    top_items = [
        TopSellingItemResponse(
            item_id=row["item_id"],
            item_name=row["item_name"],
            quantity_sold=int(row["quantity_sold"]),
            revenue=int(row["revenue"]),
        )
        for row in top_rows
    ]

    return AnalyticsSummaryResponse(
        date=target_date,
        total_orders=total_orders,
        completed_orders=completed_orders,
        active_orders=active_orders,
        cancelled_orders=cancelled_orders,
        total_revenue=total_revenue,
        average_order_value=average_order_value,
        peak_slot=peak_slot,
        top_items=top_items,
    )


@app.post("/api/eta/predict", response_model=EtaPredictResponse)
def predict_order_eta(
    payload: Optional[EtaPredictRequest] = Body(default=None),
) -> EtaPredictResponse:
    """Predict order wait time using the live kitchen queue and ETA model."""
    now = get_now_ist()
    items = payload.items if payload and payload.items else None

    conn = get_connection()
    try:
        queue_length = int(
            conn.execute(
                "SELECT COUNT(*) FROM orders WHERE status IN ('pending', 'preparing')"
            ).fetchone()[0]
        )

        if items:
            total_items = 0
            max_prep_time = 0
            for item in items:
                menu_row = conn.execute(
                    "SELECT prep_time_mins FROM menu_items WHERE id = ?",
                    (item.item_id,),
                ).fetchone()
                if menu_row is None:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Menu item '{item.item_id}' not found",
                    )
                total_items += item.quantity
                max_prep_time = max(max_prep_time, int(menu_row["prep_time_mins"]))
        else:
            # Standard 1-item order default when no items are provided.
            total_items = 1
            max_prep_time = 8
    finally:
        conn.close()

    rush_flag = is_break_rush_time(now)
    result = predict_eta(
        queue_length=queue_length,
        total_items=total_items,
        max_prep_time=max_prep_time,
        hour_of_day=now.hour,
        is_break_rush=rush_flag,
    )

    return EtaPredictResponse(
        predicted_eta_mins=result["predicted_eta_mins"],
        queue_length=queue_length,
        is_break_rush=bool(rush_flag),
        load_level=result["load_level"],
        model_type=result["model_type"],
        factors=result["factors"],
    )


@app.get("/api/eta/model-info", response_model=EtaModelInfoResponse)
def get_eta_model_info() -> EtaModelInfoResponse:
    """Return metadata about the active ETA prediction model for demos and viva."""
    return EtaModelInfoResponse(**get_model_info())


# ---------------------------------------------------------------------------
# Step 6 Endpoints: Inventory, Swap Offer & Refund-Eligible Cancellation
# ---------------------------------------------------------------------------
@app.get("/api/inventory", response_model=list[InventoryItemResponse])
def list_inventory_items() -> list[InventoryItemResponse]:
    """Return all inventory pools with computed low/mid/good status."""
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM inventory_items ORDER BY rowid ASC"
        ).fetchall()
        return [_row_to_inventory_item(row) for row in rows]
    finally:
        conn.close()


@app.patch("/api/inventory/{inventory_id}", response_model=InventoryItemResponse)
async def adjust_inventory_item(
    inventory_id: str, payload: InventoryAdjustRequest
) -> InventoryItemResponse:
    """Apply exactly one adjustment (full_restock, exact_stock, or delta) and sync menu stock."""
    selected_modes = sum(
        [
            bool(payload.full_restock),
            payload.exact_stock is not None,
            payload.delta is not None,
        ]
    )
    if selected_modes != 1:
        raise HTTPException(
            status_code=400,
            detail="Provide exactly one of: full_restock=true, exact_stock, or delta.",
        )

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM inventory_items WHERE id = ?", (inventory_id,)
        ).fetchone()
        if row is None:
            raise HTTPException(
                status_code=404, detail=f"Inventory item '{inventory_id}' not found"
            )

        current = int(row["current_stock"])
        max_stock = int(row["max_stock"])
        if payload.full_restock:
            new_stock = max_stock
        elif payload.exact_stock is not None:
            new_stock = max(0, int(payload.exact_stock))
        else:
            new_stock = max(0, current + int(payload.delta))

        linked_ids = _row_to_inventory_item(row).linked_menu_ids
        conn.execute(
            "UPDATE inventory_items SET current_stock = ? WHERE id = ?",
            (new_stock, inventory_id),
        )
        _sync_linked_menu_stock(conn, linked_ids, new_stock)
        conn.commit()

        fresh_row = conn.execute(
            "SELECT * FROM inventory_items WHERE id = ?", (inventory_id,)
        ).fetchone()
        item = _row_to_inventory_item(fresh_row)
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {"event": "inventory_updated", "item": item.model_dump()}
    )
    return item


@app.post("/api/orders/{order_id}/swap-offer", response_model=OrderResponse)
async def offer_order_swap(
    order_id: str, payload: SwapOfferRequest
) -> OrderResponse:
    """Allow kitchen staff to send a substitute/swap offer on a pending order."""
    now_iso = _now_iso()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM orders WHERE id = ? OR token_number = ?",
            (order_id, order_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found")

        if row["status"] in ("cancelled", "collected"):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot offer a swap on an order that is already {row['status']}",
            )
        if row["status"] != "pending":
            raise HTTPException(
                status_code=400,
                detail="Swap offers are only allowed for pending orders",
            )

        resolved_id = row["id"]
        conn.execute(
            """
            UPDATE orders
            SET swap_offer_message = ?,
                swap_status = 'offered',
                updated_at = ?
            WHERE id = ?
            """,
            (payload.message, now_iso, resolved_id),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (resolved_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [updated_row])[0]
    finally:
        conn.close()

    await orders_ws_manager.broadcast(
        {"event": "order_swap_offered", "order": order.model_dump()}
    )
    return order


@app.post("/api/orders/{order_id}/swap-respond", response_model=SwapRespondResponse)
async def respond_to_order_swap(
    order_id: str, payload: SwapRespondRequest
) -> SwapRespondResponse:
    """Let a student accept a kitchen swap offer or cancel with refund eligibility."""
    now_iso = _now_iso()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM orders WHERE id = ? OR token_number = ?",
            (order_id, order_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found")

        if row["swap_status"] != "offered":
            raise HTTPException(
                status_code=400,
                detail="No active swap offer to respond to for this order",
            )

        resolved_id = row["id"]
        if payload.action == "accept":
            conn.execute(
                """
                UPDATE orders
                SET swap_status = 'accepted',
                    updated_at = ?
                WHERE id = ?
                """,
                (now_iso, resolved_id),
            )
            ws_event = "order_updated"
            refundable = False
            message = "Swap accepted. Please meet at the counter."
        else:
            conn.execute(
                """
                UPDATE orders
                SET status = 'cancelled',
                    swap_status = 'cancelled_refund',
                    refundable = 1,
                    updated_at = ?
                WHERE id = ?
                """,
                (now_iso, resolved_id),
            )
            ws_event = "order_cancelled"
            refundable = True
            message = "Order cancelled due to kitchen stockout. Refund eligible."

        conn.commit()
        updated_row = conn.execute(
            "SELECT * FROM orders WHERE id = ?", (resolved_id,)
        ).fetchone()
        order = _rows_to_orders(conn, [updated_row])[0]
    finally:
        conn.close()

    broadcast_payload: dict = {"event": ws_event, "order": order.model_dump()}
    if ws_event == "order_cancelled":
        broadcast_payload["message"] = (
            f"Token {order.token_number} cancelled due to kitchen stockout (refund eligible)"
        )
    await orders_ws_manager.broadcast(broadcast_payload)

    return SwapRespondResponse(order=order, refundable=refundable, message=message)


# ---------------------------------------------------------------------------
# WebSocket Endpoints for Real-Time Multi-Device Sync
# ---------------------------------------------------------------------------
@app.websocket("/ws/orders")
async def orders_websocket(websocket: WebSocket) -> None:
    """Stream real-time order events to connected clients."""
    await orders_ws_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        orders_ws_manager.disconnect(websocket)
    except Exception:
        orders_ws_manager.disconnect(websocket)


@app.websocket("/ws/group-carts/{code}")
async def group_cart_websocket(websocket: WebSocket, code: str) -> None:
    """Stream real-time updates for a specific Buddy Run group cart room."""
    await group_cart_ws_manager.connect(code, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        group_cart_ws_manager.disconnect(code, websocket)
    except Exception:
        group_cart_ws_manager.disconnect(code, websocket)
