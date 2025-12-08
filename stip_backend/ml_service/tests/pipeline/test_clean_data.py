import os
import pandas as pd
import builtins
from unittest.mock import patch, MagicMock

import ml_service.api.data.pipeline.clean_data as clean


def test_parse_date_from_arg(monkeypatch):
    monkeypatch.setattr(clean.sys, "argv", ["script.py", "2025-01-01"])
    result = clean.parse_date_from_arg("")
    assert result == "2025-01-01"


def test_join_on_stop_id():
    processed_df = pd.DataFrame({
        "trip_id": [1, 2],
        "stop_id": [10, 20]
    })

    stops_df = pd.DataFrame({
        "stop_id": [10, 20],
        "stop_name": ["A", "B"]
    })

    joined = clean.join_on_stop_id(processed_df, stops_df)
    assert "stop_name" in joined.columns
    assert len(joined) == 2


def test_join_on_route_id():
    trip_df = pd.DataFrame({
        "route_id": [100],
        "trip_id": [900]
    })

    routes_df = pd.DataFrame({
        "route_id": [100],
        "route_type": [clean.BUS_ID]
    })

    joined = clean.join_on_route_id(trip_df, routes_df)
    assert "route_type" in joined.columns
    assert joined.iloc[0]["route_type"] == clean.BUS_ID


def test_join_on_trip_id():
    df1 = pd.DataFrame({"trip_id": [1], "value": [10]})
    df2 = pd.DataFrame({"trip_id": [1], "stop_id": [50]})

    joined = clean.join_on_trip_id(df1, df2)
    assert "stop_id" in joined.columns
    assert joined.iloc[0]["value"] == 10


def test_convert_txt_to_csv(monkeypatch):
    fake_files = ["routes.txt", "stops.txt", "readme.md"]

    # Mock directory listing
    monkeypatch.setattr(os, "listdir", lambda path: fake_files)

    # Capture rename calls
    rename_calls = []

    def fake_rename(old, new):
        rename_calls.append((old, new))

    monkeypatch.setattr(os, "rename", fake_rename)

    clean.convert_txt_to_csv("/fake/path")

    assert len(rename_calls) == 2
    assert rename_calls[0] == ("/fake/path/routes.txt", "/fake/path/routes.csv")
    assert rename_calls[1] == ("/fake/path/stops.txt", "/fake/path/stops.csv")


def test_read_csv(monkeypatch):
    mock_df = pd.DataFrame({"a": [1]})

    def fake_read_csv(path):
        return mock_df

    monkeypatch.setattr(pd, "read_csv", fake_read_csv)

    result = clean.read_csv("dummy/path.csv")
    assert isinstance(result, pd.DataFrame)
    assert result.equals(mock_df)
