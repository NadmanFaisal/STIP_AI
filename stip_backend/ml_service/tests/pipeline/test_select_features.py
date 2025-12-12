import pytest
from unittest.mock import patch, MagicMock
from datetime import datetime
from pathlib import Path

from ml_service.api.data.pipeline import select_features


# ----------------------------------------------------------------------
# get_season tests
# ----------------------------------------------------------------------
@pytest.mark.parametrize(
    "date_str, expected",
    [
        ("2025-01-15", 0),  # winter
        ("2025-04-10", 1),  # spring
        ("2025-07-20", 2),  # summer
        ("2025-10-05", 3),  # autumn
    ]
)
def test_get_season(date_str, expected):
    dt = datetime.strptime(date_str, "%Y-%m-%d")
    assert select_features.get_season(dt) == expected


# ----------------------------------------------------------------------
# build_paths_from_date tests
# ----------------------------------------------------------------------
def test_build_paths_from_date():
    service_date = "2025-01-01"

    in_path, out_path = select_features.build_paths_from_date(service_date)

    base = select_features.BASE_DIR.parent

    assert in_path == base / "output" / "bus_data_with_delays_2025-01-01.csv"
    assert out_path == base / "output" / "bus_data_feature_selected_2025-01-01.csv"


# ----------------------------------------------------------------------
# route_short_name fallback
# ----------------------------------------------------------------------
@patch("ml_service.api.data.pipeline.select_features.pd.read_csv")
@patch("ml_service.api.data.pipeline.select_features.pd.DataFrame.to_csv")
def test_transform_csv_missing_route_short_name(mock_to_csv, mock_read_csv):
    df = MagicMock()
    df.columns = [
        "final_delay", "departure_time", "direction_id",
        "route_id", "route_type", "stop_sequence"
    ]

    mock_read_csv.return_value = df

    select_features.transform_csv("/in.csv", "/out.csv", "2025-01-01")

    set_calls = [c.args for c in df.__setitem__.call_args_list]

    # Must have been set to None when missing
    assert any(col == "line_name" and value is None for col, value in set_calls)
