"""
==============================================================================
scripts/load_shift_requirements_to_dynamodb.py
==============================================================================

PURPOSE
------------------------------------------------------------------------------
Load derived SHIFT_REQUIREMENT JSON rows into DynamoDB master table.

This script:
- reads requirement JSON generated from Sling PDFs
- converts rows into AX Scheduler master-table items
- writes items into DynamoDB in batch
- supports dry-run mode for safe validation

TARGET TABLE
------------------------------------------------------------------------------
Default target:
- AX_SCHEDULER_MASTER_STAGING

EXPECTED INPUT JSON SHAPE
------------------------------------------------------------------------------
[
  {
    "tenant_id": "infinix",
    "restaurant_id": "IFM_CHIN_CHIN_RESTAURANT",
    "restaurant_name": "IFM - CHIN CHIN RESTAURANT",
    "date": "2026-03-16",
    "shift": "09:00-21:00",
    "required_workers": 2,
    "required_skill": ""
  }
]

CHANGELOG
------------------------------------------------------------------------------
2026-03-24
- ADD: SHIFT_REQUIREMENT DynamoDB batch loader
- ADD: dry-run validation mode
- ADD: batch write with overwrite-safe deterministic keys
==============================================================================
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Dict, List, Sequence

import boto3


# =============================================================================
# HELPERS
# =============================================================================

def normalize_master_tenant_id(tenant_id: str) -> str:
    return tenant_id.strip().upper()


def normalize_shift(shift: str) -> str:
    return re.sub(r"\s+", "", shift.strip())


def normalize_required_skill(value: str) -> str:
    return value.strip()


def normalize_restaurant_id(value: str) -> str:
    return value.strip().upper()


def normalize_restaurant_name(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip())


def normalize_date(value: str) -> str:
    return value.strip()


def normalize_required_workers(value: object) -> int:
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str):
        return int(value.strip())
    raise ValueError(f"Unsupported required_workers value: {value!r}")


def load_json_rows(path: Path) -> List[Dict[str, object]]:
    if not path.exists():
        raise FileNotFoundError(f"Input JSON not found: {path}")

    raw = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw, list):
        raise ValueError("Input JSON must be a list of requirement rows.")

    rows: List[Dict[str, object]] = []
    for item in raw:
        if not isinstance(item, dict):
            raise ValueError(f"Each row must be an object, got: {type(item)}")
        rows.append(item)

    return rows


def build_requirement_item(row: Dict[str, object]) -> Dict[str, object]:
    tenant_id_raw = str(row.get("tenant_id", "")).strip()
    restaurant_id_raw = str(row.get("restaurant_id", "")).strip()
    restaurant_name_raw = str(row.get("restaurant_name", "")).strip()
    date_raw = str(row.get("date", "")).strip()
    shift_raw = str(row.get("shift", "")).strip()
    required_skill_raw = str(row.get("required_skill", "")).strip()
    required_workers_raw = row.get("required_workers", 0)

    if not tenant_id_raw:
        raise ValueError(f"Missing tenant_id in row: {row}")
    if not restaurant_id_raw:
        raise ValueError(f"Missing restaurant_id in row: {row}")
    if not restaurant_name_raw:
        raise ValueError(f"Missing restaurant_name in row: {row}")
    if not date_raw:
        raise ValueError(f"Missing date in row: {row}")
    if not shift_raw:
        raise ValueError(f"Missing shift in row: {row}")

    tenant_id = tenant_id_raw.lower()
    tenant_upper = normalize_master_tenant_id(tenant_id_raw)
    restaurant_id = normalize_restaurant_id(restaurant_id_raw)
    restaurant_name = normalize_restaurant_name(restaurant_name_raw)
    date = normalize_date(date_raw)
    shift = normalize_shift(shift_raw)
    required_skill = normalize_required_skill(required_skill_raw)
    required_workers = normalize_required_workers(required_workers_raw)

    if required_workers <= 0:
        raise ValueError(f"required_workers must be > 0, got: {row}")

    pk = f"TENANT#{tenant_upper}"
    sk = f"SHIFTREQ#{restaurant_id}#{date}#{shift}"

    return {
        "pk": pk,
        "sk": sk,
        "entity_type": "SHIFT_REQUIREMENT",
        "tenant_id": tenant_id,
        "restaurant_id": restaurant_id,
        "restaurant_name": restaurant_name,
        "date": date,
        "shift": shift,
        "required_workers": required_workers,
        "required_skill": required_skill,
    }


def dedupe_items(items: Sequence[Dict[str, object]]) -> List[Dict[str, object]]:
    deduped: Dict[str, Dict[str, object]] = {}
    for item in items:
        key = f"{item['pk']}|{item['sk']}"
        deduped[key] = dict(item)
    return list(deduped.values())


def chunked(items: Sequence[Dict[str, object]], size: int) -> List[List[Dict[str, object]]]:
    return [list(items[i:i + size]) for i in range(0, len(items), size)]


# =============================================================================
# MAIN
# =============================================================================

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Load SHIFT_REQUIREMENT JSON rows into DynamoDB."
    )
    parser.add_argument(
        "--input",
        required=True,
        help="Path to requirement JSON file.",
    )
    parser.add_argument(
        "--table",
        default="AX_SCHEDULER_MASTER_STAGING",
        help="Target DynamoDB table name. Default: AX_SCHEDULER_MASTER_STAGING",
    )
    parser.add_argument(
        "--region",
        default="ap-southeast-1",
        help="AWS region. Default: ap-southeast-1",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate and print summary only. Do not write to DynamoDB.",
    )
    args = parser.parse_args()

    input_path = Path(args.input)
    rows = load_json_rows(input_path)

    built_items: List[Dict[str, object]] = [build_requirement_item(row) for row in rows]
    items = dedupe_items(built_items)

    summary = {
        "ok": True,
        "input_rows": len(rows),
        "deduped_items": len(items),
        "table": args.table,
        "region": args.region,
        "dry_run": args.dry_run,
        "sample_keys": [
            {
                "pk": item["pk"],
                "sk": item["sk"],
            }
            for item in items[:5]
        ],
    }

    if args.dry_run:
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return

    dynamodb = boto3.resource("dynamodb", region_name=args.region)
    table = dynamodb.Table(args.table)

    batch_count = 0
    with table.batch_writer(overwrite_by_pkeys=["pk", "sk"]) as batch:
        for group in chunked(items, 25):
            batch_count += 1
            for item in group:
                batch.put_item(Item=item)

    summary["batch_count"] = batch_count
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()