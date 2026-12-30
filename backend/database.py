"""SQLite database configuration and schema initialization for Chilly Chills Cafe."""

from pathlib import Path
import sqlite3

DB_PATH = Path(__file__).resolve().parent / "chilly_chills.db"


def get_connection() -> sqlite3.Connection:
    """Open a SQLite connection configured with sqlite3.Row row factory."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create all future-ready Chilly Chills Cafe database tables if absent."""
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS menu_items (
                id TEXT PRIMARY KEY,
                name TEXT,
                category TEXT,
                price INTEGER,
                prep_time_mins INTEGER,
                image TEXT,
                description TEXT,
                mood_tags TEXT,
                in_stock INTEGER DEFAULT 1,
                is_popular INTEGER DEFAULT 0
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                token_number TEXT UNIQUE,
                table_number TEXT,
                customer_name TEXT,
                group_code TEXT,
                status TEXT DEFAULT 'pending',
                payment_method TEXT,
                total_amount INTEGER,
                scheduled_slot TEXT,
                scheduled_for TEXT,
                kitchen_start_at TEXT,
                rescheduled_from TEXT,
                reschedule_note TEXT,
                created_at TEXT,
                updated_at TEXT
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id TEXT,
                item_id TEXT,
                item_name TEXT,
                quantity INTEGER,
                unit_price INTEGER,
                added_by TEXT,
                member_id TEXT
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS group_carts (
                code TEXT PRIMARY KEY,
                table_number TEXT,
                host_name TEXT,
                status TEXT DEFAULT 'active',
                created_at TEXT
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS group_cart_members (
                id TEXT PRIMARY KEY,
                group_code TEXT,
                name TEXT,
                is_ready INTEGER DEFAULT 0
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS group_cart_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                group_code TEXT,
                item_id TEXT,
                quantity INTEGER,
                added_by TEXT,
                member_id TEXT
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS inventory_items (
                id TEXT PRIMARY KEY,
                name TEXT,
                unit TEXT DEFAULT 'units',
                current_stock INTEGER DEFAULT 0,
                max_stock INTEGER DEFAULT 50,
                low_threshold INTEGER DEFAULT 10,
                mid_threshold INTEGER DEFAULT 25,
                linked_menu_ids TEXT
            )
            """
        )

        # Safely migrate existing orders table without disturbing existing rows.
        existing_order_cols = {
            row["name"] for row in cursor.execute("PRAGMA table_info(orders)").fetchall()
        }
        migrations = [
            ("swap_offer_message", "TEXT"),
            ("swap_status", "TEXT"),
            ("refundable", "INTEGER DEFAULT 0"),
        ]
        for col_name, col_def in migrations:
            if col_name not in existing_order_cols:
                cursor.execute(f"ALTER TABLE orders ADD COLUMN {col_name} {col_def}")

        conn.commit()
    finally:
        conn.close()
