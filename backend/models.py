"""Pydantic schemas for Chilly Chills Cafe API."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

from scheduling import parse_hhmm

OrderStatus = Literal["pending", "preparing", "ready", "collected", "cancelled"]


def _strip_required(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("field cannot be empty")
    return cleaned


def _strip_optional(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


# ---------------------------------------------------------------------------
# Step 1: Health & Menu
# ---------------------------------------------------------------------------
class HealthResponse(BaseModel):
    status: str
    service: str


class MenuItemResponse(BaseModel):
    id: str
    name: str
    category: str
    price: int
    prep_time_mins: int
    image: str
    description: str
    mood_tags: list[str]
    in_stock: bool
    is_popular: bool


class StockUpdateRequest(BaseModel):
    in_stock: bool


# ---------------------------------------------------------------------------
# Step 2 & Step 3: Orders, Tokens, Pre-Scheduling, Reschedule & Cancel
# ---------------------------------------------------------------------------
class SlotResponse(BaseModel):
    id: str
    label: str
    title: str
    window_open: str
    window_close: str
    capacity: int
    booked: int
    remaining: int
    is_open: bool
    status_message: str


class OrderItemInput(BaseModel):
    item_id: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=1)
    added_by: Optional[str] = None
    member_id: Optional[str] = None

    @field_validator("item_id")
    @classmethod
    def strip_item_id(cls, value: str) -> str:
        return _strip_required(value)


class CreateOrderRequest(BaseModel):
    table_number: str = Field(..., min_length=1)
    customer_name: Optional[str] = "Guest"
    payment_method: str = Field(..., min_length=1)
    scheduled_slot: Optional[str] = None
    items: List[OrderItemInput] = Field(..., min_length=1)

    @field_validator("table_number", "payment_method")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        return _strip_required(value)

    @field_validator("customer_name")
    @classmethod
    def normalize_customer_name(cls, value: Optional[str]) -> str:
        return _strip_optional(value) or "Guest"

    @field_validator("scheduled_slot")
    @classmethod
    def normalize_scheduled_slot(cls, value: Optional[str]) -> Optional[str]:
        return _strip_optional(value)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class RescheduleOrderRequest(BaseModel):
    new_time: str = Field(..., description="Custom 24-hour pickup time in HH:MM format")
    note: Optional[str] = None

    @field_validator("new_time")
    @classmethod
    def validate_new_time(cls, value: str) -> str:
        parse_hhmm(value)
        return value.strip()

    @field_validator("note")
    @classmethod
    def normalize_note(cls, value: Optional[str]) -> Optional[str]:
        return _strip_optional(value)


class CancelOrderRequest(BaseModel):
    reason: Optional[str] = None

    @field_validator("reason")
    @classmethod
    def normalize_reason(cls, value: Optional[str]) -> Optional[str]:
        return _strip_optional(value)


class OrderItemResponse(BaseModel):
    id: int
    item_id: str
    item_name: str
    quantity: int
    unit_price: int
    added_by: Optional[str] = None
    member_id: Optional[str] = None


class OrderResponse(BaseModel):
    id: str
    token_number: str
    table_number: str
    customer_name: str
    group_code: Optional[str] = None
    status: OrderStatus
    payment_method: str
    total_amount: int
    scheduled_slot: Optional[str] = None
    scheduled_for: Optional[str] = None
    kitchen_start_at: Optional[str] = None
    rescheduled_from: Optional[str] = None
    reschedule_note: Optional[str] = None
    swap_offer_message: Optional[str] = None
    swap_status: Optional[str] = None
    refundable: bool = False
    items: List[OrderItemResponse]
    created_at: str
    updated_at: str


class CancelOrderResponse(BaseModel):
    order: OrderResponse
    refundable: bool = False
    warning: str = "Order cancelled. Payment is non-refundable."


# ---------------------------------------------------------------------------
# Step 4: Buddy Run (Live Shared Group Cart) & Smart Split Bill
# ---------------------------------------------------------------------------
class CreateGroupCartRequest(BaseModel):
    table_number: str = Field(..., min_length=1)
    host_name: str = Field(..., min_length=1)

    @field_validator("table_number", "host_name")
    @classmethod
    def strip_fields(cls, value: str) -> str:
        return _strip_required(value)


class JoinGroupCartRequest(BaseModel):
    name: str = Field(..., min_length=1)

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        return _strip_required(value)


class AddGroupItemRequest(BaseModel):
    member_id: str = Field(..., min_length=1)
    item_id: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=1)

    @field_validator("member_id", "item_id")
    @classmethod
    def strip_ids(cls, value: str) -> str:
        return _strip_required(value)


class UpdateGroupItemRequest(BaseModel):
    member_id: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=0)

    @field_validator("member_id")
    @classmethod
    def strip_member_id(cls, value: str) -> str:
        return _strip_required(value)


class ToggleReadyRequest(BaseModel):
    member_id: str = Field(..., min_length=1)
    is_ready: bool

    @field_validator("member_id")
    @classmethod
    def strip_member_id(cls, value: str) -> str:
        return _strip_required(value)


class CheckoutGroupCartRequest(BaseModel):
    payment_method: str = Field(..., min_length=1)
    scheduled_slot: Optional[str] = None

    @field_validator("payment_method")
    @classmethod
    def strip_payment_method(cls, value: str) -> str:
        return _strip_required(value)

    @field_validator("scheduled_slot")
    @classmethod
    def normalize_slot(cls, value: Optional[str]) -> Optional[str]:
        return _strip_optional(value)


class GroupCartMemberResponse(BaseModel):
    id: str
    name: str
    is_ready: bool


class GroupCartItemResponse(BaseModel):
    id: int
    item_id: str
    item_name: str
    unit_price: int
    quantity: int
    line_total: int
    added_by: str
    member_id: str


class GroupCartResponse(BaseModel):
    code: str
    table_number: str
    host_name: str
    status: str
    members: List[GroupCartMemberResponse]
    items: List[GroupCartItemResponse]
    total_amount: int
    created_at: str


class JoinGroupCartResponse(BaseModel):
    member_id: str
    cart: GroupCartResponse


class MemberSplitItem(BaseModel):
    item_id: str
    item_name: str
    quantity: int
    unit_price: int
    line_total: int


class MemberSplitResponse(BaseModel):
    member_id: str
    name: str
    subtotal: int
    items: List[MemberSplitItem]


class SplitBillResponse(BaseModel):
    code: str
    total_amount: int
    member_count: int
    equal_split: float
    member_splits: List[MemberSplitResponse]


# ---------------------------------------------------------------------------
# Step 5: Smart Kitchen Batching, Analytics & ML ETA Prediction
# ---------------------------------------------------------------------------
class BatchGroupResponse(BaseModel):
    item_id: str
    item_name: str
    total_quantity: int
    order_count: int
    tokens: List[str]
    slot_label: str
    suggestion: str


class TopSellingItemResponse(BaseModel):
    item_id: str
    item_name: str
    quantity_sold: int
    revenue: int


class AnalyticsSummaryResponse(BaseModel):
    date: str
    total_orders: int
    completed_orders: int
    active_orders: int
    cancelled_orders: int
    total_revenue: int
    average_order_value: float
    peak_slot: Optional[str] = None
    top_items: List[TopSellingItemResponse]


class EtaPredictRequest(BaseModel):
    items: Optional[List[OrderItemInput]] = None


class EtaPredictResponse(BaseModel):
    predicted_eta_mins: int
    queue_length: int
    is_break_rush: bool
    load_level: Literal["Low", "Moderate", "Busy"]
    model_type: str
    factors: dict[str, int | float | str | bool]


class EtaModelInfoResponse(BaseModel):
    model_type: str
    sklearn_active: bool
    features: List[str]
    training_samples: int
    fallback_available: bool
    rush_windows: List[str]


# ---------------------------------------------------------------------------
# Step 6: Smart Stock & Inventory, Swap Offer & Refund-Eligible Cancellation
# ---------------------------------------------------------------------------
InventoryStatus = Literal["low", "mid", "good"]
SwapAction = Literal["accept", "cancel_refund"]


class InventoryItemResponse(BaseModel):
    id: str
    name: str
    unit: str
    current_stock: int
    max_stock: int
    low_threshold: int
    mid_threshold: int
    linked_menu_ids: List[str]
    status: InventoryStatus


class InventoryAdjustRequest(BaseModel):
    delta: Optional[int] = None
    exact_stock: Optional[int] = Field(default=None, ge=0)
    full_restock: Optional[bool] = False


class SwapOfferRequest(BaseModel):
    message: str = Field(..., min_length=1)

    @field_validator("message")
    @classmethod
    def strip_message(cls, value: str) -> str:
        return _strip_required(value)


class SwapRespondRequest(BaseModel):
    action: SwapAction


class SwapRespondResponse(BaseModel):
    order: OrderResponse
    refundable: bool
    message: str
