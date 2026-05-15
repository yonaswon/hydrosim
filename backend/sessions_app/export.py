"""
CSV and JSON export logic for SimulationSession results.

CSV format: one row per time-series data point across all models.
Columns: time_step, model, parameter, value, unit

JSON format: full nested result structure as pretty-printed JSON.
"""

import csv
import io
import json

from django.http import HttpResponse


# Maps model key → list of (field_name, unit_string) for time-series data
_MODEL_FIELDS = {
    "scs_cn": [],  # SCS-CN is a single-step result, not a time-series
    "green_ampt": [
        ("infiltration_rate_mm_hr", "mm/hr"),
        ("cumulative_infiltration_mm", "mm"),
        ("surface_runoff_mm", "mm"),
    ],
    "mannings": [],  # Manning's is also a single-step result
    "water_balance": [
        ("precipitation_mm", "mm"),
        ("ET_mm", "mm"),
        ("deep_percolation_mm", "mm"),
        ("runoff_mm", "mm"),
        ("soil_moisture_pct", "%"),
        ("storage_mm", "mm"),
    ],
}

# Single-step models: emit one row per parameter
_SINGLE_STEP_FIELDS = {
    "scs_cn": [
        ("Q", "mm or inches"),
        ("S", "mm or inches"),
        ("Ia", "mm or inches"),
    ],
    "mannings": [
        ("V", "m/s"),
        ("Q", "m3/s"),
        ("R", "m"),
        ("froude_number", "dimensionless"),
    ],
}


def export_session_csv(session) -> HttpResponse:
    """Return a CSV HttpResponse for a completed SimulationSession."""
    results = session.results or {}
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["time_step", "model", "parameter", "value", "unit"])

    # Single-step models
    for model_key, fields in _SINGLE_STEP_FIELDS.items():
        model_result = results.get(model_key, {})
        for field, unit in fields:
            value = model_result.get(field, "")
            writer.writerow([0, model_key, field, value, unit])

    # Time-series models
    for model_key, fields in _MODEL_FIELDS.items():
        if not fields:
            continue
        model_result = results.get(model_key, {})
        time_series = model_result.get("time_series", [])
        for entry in time_series:
            time_val = entry.get("time_hr") or entry.get("timestep", "")
            for field, unit in fields:
                value = entry.get(field, "")
                writer.writerow([time_val, model_key, field, value, unit])

    csv_content = output.getvalue()
    response = HttpResponse(csv_content, content_type="text/csv")
    response["Content-Disposition"] = (
        f'attachment; filename="session_{session.id}_results.csv"'
    )
    return response


def export_session_json(session) -> HttpResponse:
    """Return a JSON HttpResponse for a completed SimulationSession."""
    payload = {
        "session_id": session.id,
        "session_name": session.name,
        "status": session.status,
        "created_at": session.created_at.isoformat(),
        "parameters": session.parameters,
        "results": session.results,
    }
    json_content = json.dumps(payload, indent=2, default=str)
    response = HttpResponse(json_content, content_type="application/json")
    response["Content-Disposition"] = (
        f'attachment; filename="session_{session.id}_results.json"'
    )
    return response
