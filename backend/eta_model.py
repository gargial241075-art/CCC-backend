"""Lightweight ML ETA predictor for Chilly Chills Cafe.

Uses scikit-learn's RandomForestRegressor trained on a deterministic synthetic
campus canteen dataset (300 samples) when scikit-learn and numpy are installed.
Automatically falls back to a deterministic weighted linear formula otherwise so
the API server never crashes on minimal environments.
"""

from datetime import datetime
from typing import Any

FEATURES = [
    "queue_length",
    "total_items",
    "max_prep_time",
    "hour_of_day",
    "is_break_rush",
]
TRAINING_SAMPLES = 300
RUSH_WINDOWS = ["11:00-12:00", "13:30-14:30"]

_MODEL: Any = None
_SKLEARN_ACTIVE = False
_MODEL_TYPE = "formula_fallback"

try:
    import numpy as np
    from sklearn.ensemble import RandomForestRegressor

    def _generate_synthetic_dataset(n_samples: int = TRAINING_SAMPLES):
        """Generate realistic campus canteen wait-time observations."""
        rng = np.random.default_rng(42)

        queue_lengths = rng.integers(0, 16, size=n_samples)
        total_items = rng.integers(1, 10, size=n_samples)
        max_prep_times = rng.choice([5, 6, 8, 9, 10, 11, 12], size=n_samples)
        hours = rng.integers(8, 20, size=n_samples)
        is_rush = np.isin(hours, [11, 13, 14]).astype(int)

        # Ground-truth canteen delay model with mild batching efficiency + noise.
        queue_delay = queue_lengths * (1.8 + 0.65 * is_rush)
        extra_item_delay = np.maximum(0, total_items - 1) * 0.95
        rush_bump = is_rush * 3.5
        noise = rng.normal(0, 1.0, size=n_samples)

        eta = max_prep_times + queue_delay + extra_item_delay + rush_bump + noise
        eta = np.maximum(max_prep_times, np.round(eta))

        X = np.column_stack(
            [queue_lengths, total_items, max_prep_times, hours, is_rush]
        )
        return X, eta

    _X_train, _y_train = _generate_synthetic_dataset(TRAINING_SAMPLES)
    _MODEL = RandomForestRegressor(
        n_estimators=60,
        max_depth=10,
        random_state=42,
    )
    _MODEL.fit(_X_train, _y_train)
    _SKLEARN_ACTIVE = True
    _MODEL_TYPE = "RandomForestRegressor"
except ImportError:
    _MODEL = None
    _SKLEARN_ACTIVE = False
    _MODEL_TYPE = "formula_fallback"


def is_break_rush_time(dt: datetime) -> int:
    """Return 1 if dt falls within campus break rush windows (11:00-12:00 or 13:30-14:30)."""
    minutes = dt.hour * 60 + dt.minute
    in_morning_rush = 11 * 60 <= minutes <= 12 * 60
    in_afternoon_rush = 13 * 60 + 30 <= minutes <= 14 * 60 + 30
    return 1 if (in_morning_rush or in_afternoon_rush) else 0


def _compute_load_level(queue_length: int, is_break_rush: int) -> str:
    """Classify kitchen load into Low, Moderate, or Busy."""
    if queue_length >= 8 or (queue_length >= 5 and is_break_rush == 1):
        return "Busy"
    if queue_length >= 4 or is_break_rush == 1:
        return "Moderate"
    return "Low"


def _formula_predict(
    queue_length: int,
    total_items: int,
    max_prep_time: int,
    is_break_rush: int,
) -> int:
    """Deterministic weighted linear fallback formula."""
    queue_delay = queue_length * (1.8 + 0.65 * is_break_rush)
    extra_item_delay = max(0, total_items - 1) * 0.95
    rush_bump = is_break_rush * 3.5
    raw_eta = max_prep_time + queue_delay + extra_item_delay + rush_bump
    return max(max_prep_time, int(round(raw_eta)))


def predict_eta(
    queue_length: int,
    total_items: int,
    max_prep_time: int,
    hour_of_day: int,
    is_break_rush: int,
) -> dict[str, Any]:
    """Predict realistic order wait time in minutes."""
    q = max(0, int(queue_length))
    items = max(1, int(total_items))
    prep = max(1, int(max_prep_time))
    hour = min(23, max(0, int(hour_of_day)))
    rush = 1 if is_break_rush else 0

    if _SKLEARN_ACTIVE and _MODEL is not None:
        features_arr = [[q, items, prep, hour, rush]]
        raw_pred = float(_MODEL.predict(features_arr)[0])
        predicted_eta = max(prep, int(round(raw_pred)))
    else:
        predicted_eta = _formula_predict(q, items, prep, rush)

    load_level = _compute_load_level(q, rush)
    return {
        "predicted_eta_mins": predicted_eta,
        "load_level": load_level,
        "model_type": _MODEL_TYPE,
        "factors": {
            "queue_length": q,
            "total_items": items,
            "max_prep_time": prep,
            "hour_of_day": hour,
            "is_break_rush": bool(rush),
            "estimated_queue_overhead_mins": max(0, predicted_eta - prep),
        },
    }


def get_model_info() -> dict[str, Any]:
    """Return metadata describing the active ETA predictor (useful for demos/viva)."""
    return {
        "model_type": _MODEL_TYPE,
        "sklearn_active": _SKLEARN_ACTIVE,
        "features": list(FEATURES),
        "training_samples": TRAINING_SAMPLES if _SKLEARN_ACTIVE else 0,
        "fallback_available": True,
        "rush_windows": list(RUSH_WINDOWS),
    }
