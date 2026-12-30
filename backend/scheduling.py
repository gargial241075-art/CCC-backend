"""Fixed break-slot scheduling helpers for Chilly Chills Cafe (IST / UTC+5:30)."""

from datetime import datetime, timedelta, timezone
import os
import re
import sqlite3

IST = timezone(timedelta(hours=5, minutes=30), name="IST")

# Exactly two fixed campus break pre-order slots.
FIXED_BREAK_SLOTS: dict[str, dict] = {
    "break_1130": {
        "id": "break_1130",
        "label": "11:30 AM",
        "title": "Break 1",
        "window_open": "11:00",
        "window_close": "11:25",
        "window_open_label": "11:00 AM",
        "target_pickup": "11:30",
        "capacity": 15,
    },
    "break_1400": {
        "id": "break_1400",
        "label": "2:00 PM",
        "title": "Break 2",
        "window_open": "13:30",
        "window_close": "13:55",
        "window_open_label": "1:30 PM",
        "target_pickup": "14:00",
        "capacity": 15,
    },
}

_HHMM_PATTERN = re.compile(r"^(\d{2}):(\d{2})$")


def parse_hhmm(value: str) -> tuple[int, int]:
    """Parse and strictly validate a 24-hour 'HH:MM' time string."""
    cleaned = value.strip()
    match = _HHMM_PATTERN.fullmatch(cleaned)
    if not match:
        raise ValueError("Time must be in 24-hour HH:MM format (e.g., '14:40')")
    hour, minute = int(match.group(1)), int(match.group(2))
    if not (0 <= hour <= 23 and 0 <= minute <= 59):
        raise ValueError("Hour must be 00-23 and minute must be 00-59")
    return hour, minute


def get_now_ist() -> datetime:
    """Return the current datetime in IST.

    Supports optional CCC_MOCK_TIME env var ('HH:MM' or ISO datetime) strictly for
    automated testing; unset in production so real-time window checks stay active.
    """
    mock_time = os.getenv("CCC_MOCK_TIME", "").strip()
    real_now = datetime.now(IST)
    if not mock_time:
        return real_now

    try:
        hour, minute = parse_hhmm(mock_time)
        return real_now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    except ValueError:
        parsed = datetime.fromisoformat(mock_time)
        if parsed.tzinfo is None:
            return parsed.replace(tzinfo=IST)
        return parsed.astimezone(IST)


def count_slot_bookings(
    conn: sqlite3.Connection, slot_id: str, now: datetime | None = None
) -> int:
    """Count today's non-cancelled orders booked into the given break slot."""
    current = now or get_now_ist()
    today_prefix = f"{current.date().isoformat()}%"
    row = conn.execute(
        """
        SELECT COUNT(*)
        FROM orders
        WHERE scheduled_slot = ?
          AND status != 'cancelled'
          AND scheduled_for LIKE ?
        """,
        (slot_id, today_prefix),
    ).fetchone()
    return int(row[0]) if row else 0


def evaluate_slot_status(
    conn: sqlite3.Connection, slot_id: str, now: datetime | None = None
) -> dict:
    """Compute live capacity, window state, and status message for a fixed slot."""
    slot = FIXED_BREAK_SLOTS[slot_id]
    current = now or get_now_ist()
    booked = count_slot_bookings(conn, slot_id, current)
    capacity = slot["capacity"]
    remaining = max(0, capacity - booked)

    now_hm = (current.hour, current.minute)
    open_hm = parse_hhmm(slot["window_open"])
    close_hm = parse_hhmm(slot["window_close"])

    if booked >= capacity:
        is_open = False
        status_message = "Slot full"
    elif now_hm < open_hm:
        is_open = False
        status_message = f"Opens at {slot['window_open_label']}"
    elif now_hm > close_hm:
        is_open = False
        status_message = "Closed"
    else:
        is_open = True
        status_message = "Open now"

    return {
        "id": slot["id"],
        "label": slot["label"],
        "title": slot["title"],
        "window_open": slot["window_open"],
        "window_close": slot["window_close"],
        "capacity": capacity,
        "booked": booked,
        "remaining": remaining,
        "is_open": is_open,
        "status_message": status_message,
    }


def compute_pickup_and_kitchen_start(
    target_hhmm: str, max_prep_time_mins: int, now: datetime | None = None
) -> tuple[str, str]:
    """Return ISO timestamps for (scheduled_for, kitchen_start_at) on today's IST date."""
    current = now or get_now_ist()
    hour, minute = parse_hhmm(target_hhmm)
    scheduled_for_dt = current.replace(
        hour=hour, minute=minute, second=0, microsecond=0
    )
    kitchen_start_dt = scheduled_for_dt - timedelta(minutes=max(0, max_prep_time_mins))
    return scheduled_for_dt.isoformat(), kitchen_start_dt.isoformat()
