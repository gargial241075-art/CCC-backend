"""Idempotent menu seeding script for Chilly Chills Cafe.

Reads MENU_ITEMS from ../app.js when placed inside the frontend project folder,
and falls back to the exact MENU_ITEMS snapshot copied from app.js otherwise.
"""

import json
from pathlib import Path
import re

from database import get_connection, init_db

APP_JS_PATH = Path(__file__).resolve().parent.parent / "app.js"

# Campus mood tags keyed by item id.
# Dynamic rules ("broke-week" when price <= 50 and "5-min-dash" when prep_time_mins <= 6)
# are also ensured when computing mood_tags.
MOOD_TAGS_BY_ID: dict[str, list[str]] = {
    "maggi-classic": ["broke-week", "comfort", "study-fuel"],
    "maggi-cheese": ["comfort"],
    "maggi-tadka": ["comfort"],
    "maggi-schezwan": ["comfort", "study-fuel"],
    "sandwich-grilled": ["study-fuel"],
    "sandwich-bombay": ["broke-week", "comfort"],
    "sandwich-cheese-corn": ["comfort"],
    "sandwich-paneer": ["study-fuel"],
    "burger-aloo": ["broke-week", "comfort"],
    "burger-cheese": ["comfort"],
    "burger-paneer": ["study-fuel"],
    "momos-steamed": ["comfort"],
    "momos-fried": ["comfort"],
    "momos-tandoori": ["comfort"],
    "fries-salted": ["comfort"],
    "fries-periperi": ["study-fuel", "comfort"],
    "fries-cheesy": ["comfort"],
    "chai-kullad": ["broke-week", "5-min-dash", "comfort", "study-fuel"],
    "chai-masala": ["broke-week", "5-min-dash", "study-fuel"],
    "coffee-hot": ["broke-week", "5-min-dash", "study-fuel"],
    "coffee-cold": ["5-min-dash", "study-fuel"],
    "coffee-icecream": ["5-min-dash", "comfort", "study-fuel"],
}

# Exact MENU_ITEMS from Chilly Chills Cafe app.js (CCC_webstie/app.js).
DEFAULT_MENU_ITEMS: list[dict] = [
    # Maggi
    {
        "id": "maggi-classic",
        "name": "Classic Masala Maggi",
        "category": "Maggi",
        "price": 45,
        "prep_time_mins": 8,
        "image": "images/maggi-classic.jpg",
        "description": "Hot hostel-style masala noodles tossed with green peas & fresh coriander.",
        "is_popular": 0,
    },
    {
        "id": "maggi-cheese",
        "name": "Double Cheese Maggi",
        "category": "Maggi",
        "price": 65,
        "prep_time_mins": 10,
        "image": "images/maggi-cheese.jpg",
        "description": "Rich melted cheddar & mozzarella folded into steaming masala Maggi.",
        "is_popular": 1,
    },
    {
        "id": "maggi-tadka",
        "name": "Veg Tadka Maggi",
        "category": "Maggi",
        "price": 60,
        "prep_time_mins": 10,
        "image": "images/maggi-tadka.jpg",
        "description": "Sautéed onions, capsicum, tomatoes & roasted jeera tadka.",
        "is_popular": 0,
    },
    {
        "id": "maggi-schezwan",
        "name": "Peri-Peri Schezwan Maggi",
        "category": "Maggi",
        "price": 65,
        "prep_time_mins": 10,
        "image": "images/maggi-schezwan.jpg",
        "description": "Fiery wok-tossed schezwan & peri-peri Maggi with spring onions.",
        "is_popular": 1,
    },
    # Sandwiches
    {
        "id": "sandwich-grilled",
        "name": "Veg Grilled Sandwich",
        "category": "Sandwiches",
        "price": 55,
        "prep_time_mins": 9,
        "image": "images/sandwich-grilled.jpg",
        "description": "Crispy butter-grilled bread layered with fresh veggies & mint chutney.",
        "is_popular": 0,
    },
    {
        "id": "sandwich-bombay",
        "name": "Bombay Masala Toast",
        "category": "Sandwiches",
        "price": 50,
        "prep_time_mins": 8,
        "image": "images/sandwich-bombay.jpg",
        "description": "Spiced aloo masala, green chutney, melted cheese & crunchy sev.",
        "is_popular": 1,
    },
    {
        "id": "sandwich-cheese-corn",
        "name": "Cheese Corn Sandwich",
        "category": "Sandwiches",
        "price": 75,
        "prep_time_mins": 10,
        "image": "images/sandwich-cheese-corn.jpg",
        "description": "Creamy sweet corn, mozzarella melt & crushed black pepper.",
        "is_popular": 0,
    },
    {
        "id": "sandwich-paneer",
        "name": "Paneer Tikka Sandwich",
        "category": "Sandwiches",
        "price": 85,
        "prep_time_mins": 12,
        "image": "images/sandwich-paneer.jpg",
        "description": "Smoky tandoori paneer cubes, capsicum, red onion & cheese grill.",
        "is_popular": 1,
    },
    # Burgers
    {
        "id": "burger-aloo",
        "name": "Crispy Aloo Tikki Burger",
        "category": "Burgers",
        "price": 50,
        "prep_time_mins": 9,
        "image": "images/burger-aloo.jpg",
        "description": "Golden spiced potato patty with lettuce, tomato & tangy mint mayo.",
        "is_popular": 1,
    },
    {
        "id": "burger-cheese",
        "name": "Double Cheese Burger",
        "category": "Burgers",
        "price": 75,
        "prep_time_mins": 11,
        "image": "images/burger-cheese.jpg",
        "description": "Twin crispy veg patties stacked with double cheddar & house sauce.",
        "is_popular": 0,
    },
    {
        "id": "burger-paneer",
        "name": "Peri-Peri Paneer Burger",
        "category": "Burgers",
        "price": 85,
        "prep_time_mins": 12,
        "image": "images/burger-paneer.jpg",
        "description": "Thick peri-peri crusted paneer fillet, spicy mayo & crunchy slaw.",
        "is_popular": 1,
    },
    # Momos
    {
        "id": "momos-steamed",
        "name": "Veg Steamed Momos",
        "category": "Momos",
        "price": 60,
        "prep_time_mins": 10,
        "image": "images/momos-steamed.jpg",
        "description": "8 juicy steamed veg dumplings served with fiery red chili chutney.",
        "is_popular": 0,
    },
    {
        "id": "momos-fried",
        "name": "Crispy Fried Momos",
        "category": "Momos",
        "price": 70,
        "prep_time_mins": 11,
        "image": "images/momos-fried.jpg",
        "description": "Crunchy golden-fried momos dusted with chaat masala & schezwan dip.",
        "is_popular": 0,
    },
    {
        "id": "momos-tandoori",
        "name": "Schezwan Tandoori Momos",
        "category": "Momos",
        "price": 85,
        "prep_time_mins": 12,
        "image": "images/momos-tandoori.svg",
        "description": "Char-glazed momos tossed in creamy tandoori schezwan sauce.",
        "is_popular": 1,
    },
    # Fries & Snacks
    {
        "id": "fries-salted",
        "name": "Classic Salted Fries",
        "category": "Fries & Snacks",
        "price": 60,
        "prep_time_mins": 8,
        "image": "images/fries-salted.svg",
        "description": "Crisp golden potato fries lightly salted, served with ketchup.",
        "is_popular": 0,
    },
    {
        "id": "fries-periperi",
        "name": "Peri-Peri Masala Fries",
        "category": "Fries & Snacks",
        "price": 75,
        "prep_time_mins": 9,
        "image": "images/fries-periperi.svg",
        "description": "Zesty peri-peri spiced fries paired with creamy garlic mayo.",
        "is_popular": 1,
    },
    {
        "id": "fries-cheesy",
        "name": "Cheesy Loaded Fries",
        "category": "Fries & Snacks",
        "price": 90,
        "prep_time_mins": 10,
        "image": "images/fries-cheesy.svg",
        "description": "Warm cheddar cheese drizzle, jalapeños, sweet corn & herbs.",
        "is_popular": 0,
    },
    # Tea & Coffee
    {
        "id": "chai-kullad",
        "name": "Kullad Adrak Chai",
        "category": "Tea & Coffee",
        "price": 20,
        "prep_time_mins": 5,
        "image": "images/chai-kullad.svg",
        "description": "Freshly brewed ginger tea served steaming hot in an earthy clay kullad.",
        "is_popular": 1,
    },
    {
        "id": "chai-masala",
        "name": "Masala Chai",
        "category": "Tea & Coffee",
        "price": 25,
        "prep_time_mins": 5,
        "image": "images/chai-masala.svg",
        "description": "Aromatic cardamom, cinnamon & clove kadak cutting chai.",
        "is_popular": 0,
    },
    {
        "id": "coffee-hot",
        "name": "Hot Coffee",
        "category": "Tea & Coffee",
        "price": 35,
        "prep_time_mins": 5,
        "image": "images/coffee-hot.svg",
        "description": "Classic whipped cafe-style frothy hot coffee dusted with cocoa.",
        "is_popular": 0,
    },
    {
        "id": "coffee-cold",
        "name": "Thick Cold Coffee",
        "category": "Tea & Coffee",
        "price": 60,
        "prep_time_mins": 6,
        "image": "images/coffee-cold.svg",
        "description": "Creamy blended iced coffee with rich chocolate swirl inside.",
        "is_popular": 1,
    },
    {
        "id": "coffee-icecream",
        "name": "Cold Coffee with Ice Cream",
        "category": "Tea & Coffee",
        "price": 80,
        "prep_time_mins": 6,
        "image": "images/coffee-icecream.svg",
        "description": "Thick cold coffee crowned with vanilla ice cream & choco drizzle.",
        "is_popular": 0,
    },
]


def _parse_prep_time_mins(prep_time_str: str) -> int:
    """Convert a string like '6–8 min' or '4-6 min' into its upper-bound integer minutes."""
    numbers = re.findall(r"\d+", prep_time_str)
    if not numbers:
        return 8
    return int(numbers[-1])


def _build_mood_tags(item: dict) -> list[str]:
    """Compute mood tags for a menu item, preserving consistent ordering without duplicates."""
    tags: list[str] = list(MOOD_TAGS_BY_ID.get(item["id"], []))
    if item["price"] <= 50 and "broke-week" not in tags:
        tags.append("broke-week")
    if item["prep_time_mins"] <= 6 and "5-min-dash" not in tags:
        tags.append("5-min-dash")
    return tags


def load_menu_items_from_app_js(app_js_path: Path = APP_JS_PATH) -> list[dict]:
    """Parse MENU_ITEMS directly from app.js if available, otherwise return DEFAULT_MENU_ITEMS."""
    if not app_js_path.exists():
        return [dict(item) for item in DEFAULT_MENU_ITEMS]

    content = app_js_path.read_text(encoding="utf-8")
    array_match = re.search(r"const\s+MENU_ITEMS\s*=\s*\[(.*?)\];", content, re.DOTALL)
    if not array_match:
        return [dict(item) for item in DEFAULT_MENU_ITEMS]

    block_pattern = re.compile(r"\{([^{}]*)\}", re.DOTALL)
    parsed_items: list[dict] = []

    for obj_match in block_pattern.finditer(array_match.group(1)):
        body = obj_match.group(1)

        def get_str(key: str) -> str | None:
            m = re.search(rf"\b{key}\s*:\s*'((?:\\'|[^'])*)'", body)
            return m.group(1).replace("\\'", "'") if m else None

        def get_int(key: str) -> int | None:
            m = re.search(rf"\b{key}\s*:\s*(\d+)", body)
            return int(m.group(1)) if m else None

        def get_bool(key: str) -> bool:
            m = re.search(rf"\b{key}\s*:\s*(true|false)", body)
            return m.group(1) == "true" if m else False

        item_id = get_str("id")
        name = get_str("name")
        category = get_str("category")
        price = get_int("price")
        prep_time = get_str("prepTime")
        image = get_str("image")
        desc = get_str("desc")

        if None in (item_id, name, category, price, prep_time, image, desc):
            continue

        parsed_items.append(
            {
                "id": item_id,
                "name": name,
                "category": category,
                "price": price,
                "prep_time_mins": _parse_prep_time_mins(prep_time),
                "image": image,
                "description": desc,
                "is_popular": 1 if get_bool("bestseller") else 0,
            }
        )

    return parsed_items if parsed_items else [dict(item) for item in DEFAULT_MENU_ITEMS]


def seed_menu_items(app_js_path: Path = APP_JS_PATH) -> int:
    """Insert menu items idempotently into SQLite. Returns count of newly inserted rows."""
    init_db()
    items = load_menu_items_from_app_js(app_js_path)

    conn = get_connection()
    try:
        cursor = conn.cursor()
        inserted = 0
        for item in items:
            mood_tags_json = json.dumps(_build_mood_tags(item))
            cursor.execute(
                """
                INSERT OR IGNORE INTO menu_items (
                    id, name, category, price, prep_time_mins,
                    image, description, mood_tags, in_stock, is_popular
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    item["id"],
                    item["name"],
                    item["category"],
                    item["price"],
                    item["prep_time_mins"],
                    item["image"],
                    item["description"],
                    mood_tags_json,
                    1,
                    item["is_popular"],
                ),
            )
            inserted += cursor.rowcount
        conn.commit()
        return inserted
    finally:
        conn.close()


# Default raw/portion inventory pools mapped to all 22 MENU_ITEMS IDs.
DEFAULT_INVENTORY_ITEMS: list[dict] = [
    {
        "id": "inv-maggi",
        "name": "Maggi Noodle Packets",
        "unit": "packets",
        "current_stock": 40,
        "max_stock": 60,
        "low_threshold": 10,
        "mid_threshold": 25,
        "linked_menu_ids": [
            "maggi-classic",
            "maggi-cheese",
            "maggi-tadka",
            "maggi-schezwan",
        ],
    },
    {
        "id": "inv-sandwich-bread",
        "name": "Sandwich Bread Sets",
        "unit": "sets",
        "current_stock": 30,
        "max_stock": 50,
        "low_threshold": 8,
        "mid_threshold": 20,
        "linked_menu_ids": [
            "sandwich-grilled",
            "sandwich-bombay",
            "sandwich-cheese-corn",
            "sandwich-paneer",
        ],
    },
    {
        "id": "inv-burger-buns",
        "name": "Burger Buns",
        "unit": "buns",
        "current_stock": 28,
        "max_stock": 50,
        "low_threshold": 8,
        "mid_threshold": 20,
        "linked_menu_ids": [
            "burger-aloo",
            "burger-cheese",
            "burger-paneer",
        ],
    },
    {
        "id": "inv-momo-plates",
        "name": "Momo Plates",
        "unit": "plates",
        "current_stock": 25,
        "max_stock": 45,
        "low_threshold": 8,
        "mid_threshold": 18,
        "linked_menu_ids": [
            "momos-steamed",
            "momos-fried",
            "momos-tandoori",
        ],
    },
    {
        "id": "inv-fries-packs",
        "name": "Fries Portions",
        "unit": "portions",
        "current_stock": 32,
        "max_stock": 50,
        "low_threshold": 10,
        "mid_threshold": 22,
        "linked_menu_ids": [
            "fries-salted",
            "fries-periperi",
            "fries-cheesy",
        ],
    },
    {
        "id": "inv-chai-cups",
        "name": "Chai Cups",
        "unit": "cups",
        "current_stock": 50,
        "max_stock": 80,
        "low_threshold": 15,
        "mid_threshold": 35,
        "linked_menu_ids": [
            "chai-kullad",
            "chai-masala",
        ],
    },
    {
        "id": "inv-coffee-cups",
        "name": "Coffee Cups",
        "unit": "cups",
        "current_stock": 35,
        "max_stock": 60,
        "low_threshold": 10,
        "mid_threshold": 25,
        "linked_menu_ids": [
            "coffee-hot",
            "coffee-cold",
            "coffee-icecream",
        ],
    },
]


def seed_inventory_items() -> int:
    """Insert inventory items idempotently into SQLite. Returns newly inserted count."""
    init_db()
    conn = get_connection()
    try:
        cursor = conn.cursor()
        inserted = 0
        for item in DEFAULT_INVENTORY_ITEMS:
            cursor.execute(
                """
                INSERT OR IGNORE INTO inventory_items (
                    id, name, unit, current_stock, max_stock,
                    low_threshold, mid_threshold, linked_menu_ids
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    item["id"],
                    item["name"],
                    item["unit"],
                    item["current_stock"],
                    item["max_stock"],
                    item["low_threshold"],
                    item["mid_threshold"],
                    json.dumps(item["linked_menu_ids"]),
                ),
            )
            inserted += cursor.rowcount
        conn.commit()
        return inserted
    finally:
        conn.close()


if __name__ == "__main__":
    menu_count = seed_menu_items()
    inv_count = seed_inventory_items()
    print(f"Seeded {menu_count} new menu item(s) and {inv_count} new inventory item(s).")
