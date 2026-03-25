"""
==============================================================================
scripts/derive_shift_requirements_from_sling_pdfs.py
==============================================================================

PURPOSE
------------------------------------------------------------------------------
Derive SHIFT_REQUIREMENT rows from historical Sling weekly schedule PDFs.

This script:
- reads one or more Sling weekly schedule PDFs
- extracts outlet + shift occurrences from parsed PDF text
- maps occurrences into a selected week
- filters out non-requirement entries like OFF / SCHOOL / Discipline Issue
- aggregates required_workers by:
    date + restaurant_name + shift
- outputs JSON rows that can be:
    1) reviewed manually
    2) converted to DynamoDB items
    3) later loaded into AX_SCHEDULER_MASTER(_STAGING)

IMPORTANT
------------------------------------------------------------------------------
This is a pragmatic MVP parser for Sling exports.

Sling PDF text extraction is flattened and lossy. This script therefore:
- uses worker-row parsing heuristics
- normalizes outlet and worker labels
- filters obvious parser noise
- emits diagnostics for manual review

This is the safest practical approach for the current scheduler MVP,
but results should still be spot-checked before DynamoDB import.

CHANGELOG
------------------------------------------------------------------------------
2026-03-24
- ADD: initial PDF-to-SHIFT_REQUIREMENT derivation utility
- ADD: weekly date expansion from Sling header
- ADD: outlet/time extraction with requirement-safe filtering
- ADD: JSON export for review before DynamoDB load

2026-03-24
- FIX: remove duplicate day-stream expansion
- FIX: parse worker rows once per page instead of per fake day column
- FIX: normalize worker labels before worker-set aggregation
- FIX: add stronger restaurant noise filtering
- FIX: add invalid shift guards
- FIX: add suspicious output diagnostics
- IMPROVE: collapse obvious parser noise before requirement aggregation
==============================================================================
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence, Set, Tuple

from pypdf import PdfReader


# =============================================================================
# TYPES
# =============================================================================

@dataclass(frozen=True)
class ShiftOccurrence:
    pdf_name: str
    page_number: int
    worker_label: str
    date: str
    restaurant_name: str
    shift: str


@dataclass(frozen=True)
class RequirementRow:
    tenant_id: str
    restaurant_id: str
    restaurant_name: str
    date: str
    shift: str
    required_workers: int
    required_skill: str


@dataclass(frozen=True)
class ParsedBlock:
    restaurant_name: str
    shift: str


# =============================================================================
# CONSTANTS
# =============================================================================

DAY_LABELS: Tuple[str, ...] = ("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN")

MONTH_NAME_TO_NUMBER: Dict[str, int] = {
    "january": 1,
    "february": 2,
    "march": 3,
    "april": 4,
    "may": 5,
    "june": 6,
    "july": 7,
    "august": 8,
    "september": 9,
    "october": 10,
    "november": 11,
    "december": 12,
}

NOISE_PREFIXES: Tuple[str, ...] = (
    "OFF",
    "SCHOOL",
    "DISCIPLINE ISSUE",
    "DISCIPLINE",
    "STANDBY",
    "PH OFF",
    "OFFDAYWORK",
    "OT",
)

NOISE_CONTAINS: Tuple[str, ...] = (
    "DISCIPLINE ISSUE",
    "SCHOOL",
    "PH OFF",
    "STANDBY",
    "OFFDAYWORK",
    "NEW CONTRACT",
    "CANNOT BE LATE",
    "REM TO CHARGE",
    "ADDITIONAL WORK",
    "LAST DAY OF WORK",
    "PH OIL",
)

EXCLUDED_RESTAURANT_CONTAINS: Tuple[str, ...] = (
    "INFINIX STUDIO",
    "PT - FLOATER",
    "MISC CREW",
    "HOTEL HOUSEKEEPING",
)

TIME_RANGE_RE = re.compile(
    r"(?P<start>\d{1,2}:\d{2}\s*[AP]M)\s*-\s*(?P<end>\d{1,2}:\d{2}\s*[AP]M)",
    flags=re.IGNORECASE,
)

WEEK_HEADER_RE = re.compile(
    r"(?P<start_day>\d{1,2})\s*-\s*(?P<end_day>\d{1,2})\s+"
    r"(?P<month>[A-Za-z]+)\s+"
    r"(?P<year>\d{4})",
    flags=re.IGNORECASE,
)

MONEY_LINE_RE = re.compile(r"^\$?\d+(?:\.\d{2})?$")
DURATION_HINT_RE = re.compile(r"•\s*\d", flags=re.IGNORECASE)


# =============================================================================
# GENERIC HELPERS
# =============================================================================

def as_clean_line(line: str) -> str:
    line = line.replace("\x00", "")
    line = line.replace("…", " ")
    line = line.replace("•", " • ")
    line = re.sub(r"\s+", " ", line).strip()
    return line


def normalize_text(value: str) -> str:
    value = value.replace("\x00", "")
    value = value.replace("…", " ")
    value = value.replace("’", "'")
    value = value.replace("•", " • ")
    value = re.sub(r"\s+", " ", value).strip()
    return value


def normalize_worker_label(value: str) -> str:
    value = normalize_text(value).lower()
    return value


def normalize_restaurant_name(value: str) -> str:
    value = normalize_text(value)

    replacements = {
        "in n ix": "infinix",
        "in nix": "infinix",
        "in finix": "infinix",
        "m arina": "marina",
        "m andarin": "mandarin",
        "m all": "mall",
        "am k": "amk",
        "clem enti": "clementi",
        "ram en": "ramen",
        "paya lebar": "paya lebar",
        "north point": "north point",
        "wood square": "wood square",
    }

    lowered = value.lower()
    for wrong, correct in replacements.items():
        lowered = lowered.replace(wrong, correct)

    lowered = re.sub(r"\s+", " ", lowered).strip()

    titleized = lowered.title()
    titleized = (
        titleized.replace("Amk", "AMK")
        .replace("Sq2", "SQ2")
        .replace("Ts", "TS")
        .replace("Km", "KM")
        .replace("Np", "NP")
        .replace("Pl", "PL")
        .replace("Jwl", "JWL")
        .replace("Fn", "FN")
        .replace("Sc", "SC")
        .replace("Ws", "WS")
        .replace("Hm", "HM")
        .replace("Ocd", "OCD")
        .replace("Ifm", "IFM")
        .replace("Ihm", "IHM")
        .replace("Is", "IS")
    )
    return titleized


def slugify_for_id(value: str) -> str:
    value = normalize_restaurant_name(value).upper()
    value = value.replace("&", "AND")
    value = re.sub(r"[^A-Z0-9]+", "_", value)
    value = re.sub(r"_+", "_", value).strip("_")
    return value


def parse_month_name(name: str) -> int:
    month = MONTH_NAME_TO_NUMBER.get(name.strip().lower())
    if month is None:
        raise ValueError(f"Unsupported month name: {name}")
    return month


def to_24h_hhmm(value: str) -> str:
    parsed = dt.datetime.strptime(value.upper().replace(" ", ""), "%I:%M%p")
    return parsed.strftime("%H:%M")


def normalize_shift_string(raw_start: str, raw_end: str) -> str:
    return f"{to_24h_hhmm(raw_start)}-{to_24h_hhmm(raw_end)}"


def shift_duration_hours(shift: str) -> Optional[float]:
    try:
        start_str, end_str = shift.split("-")
        start_dt = dt.datetime.strptime(start_str, "%H:%M")
        end_dt = dt.datetime.strptime(end_str, "%H:%M")
    except ValueError:
        return None

    if end_dt <= start_dt:
        return None

    seconds = (end_dt - start_dt).total_seconds()
    return seconds / 3600.0


def is_invalid_shift(shift: str) -> bool:
    duration = shift_duration_hours(shift)
    if duration is None:
        return True

    # Disallow obviously broken very short / very long shifts
    if duration < 0.5:
        return True
    if duration > 16:
        return True

    return False


def looks_like_noise_outlet(value: str) -> bool:
    text = normalize_text(value).upper()
    if not text:
        return True

    for prefix in NOISE_PREFIXES:
        if text.startswith(prefix):
            return True

    for token in NOISE_CONTAINS:
        if token in text:
            return True

    return False


def is_money_line(value: str) -> bool:
    return bool(MONEY_LINE_RE.match(normalize_text(value)))


def looks_like_worker_label(value: str) -> bool:
    """
    Sling row labels often look like:
    - IHM - FT - WP KALAI
    - PT - FLOATER ...
    - DA - FT - ...
    """
    text = normalize_text(value).upper()
    if not text:
        return False

    if text.startswith(
        (
            "DA -",
            "PT -",
            "IHM - FT -",
            "IFM - FT -",
            "OCD - FT -",
            "LOKAL - FT -",
            "MISC CREW",
        )
    ):
        return True

    return False


def looks_like_outlet_line(value: str) -> bool:
    text = normalize_text(value)
    if not text:
        return False

    upper = text.upper()

    if looks_like_noise_outlet(text):
        return False

    if looks_like_worker_label(text):
        return False

    if TIME_RANGE_RE.search(text):
        return False

    if is_money_line(text):
        return False

    if upper.startswith("XXXXXXXXX"):
        return False

    if "PT - FLOATER" in upper:
        return False

    return " - " in text


def is_excluded_restaurant(value: str) -> bool:
    upper = normalize_restaurant_name(value).upper()

    for token in EXCLUDED_RESTAURANT_CONTAINS:
        if token in upper:
            return True

    if upper.startswith("XXXXXXXXX"):
        return True

    return False


# =============================================================================
# WEEK HELPERS
# =============================================================================

def derive_week_dates_from_header(page_text: str) -> List[str]:
    match = WEEK_HEADER_RE.search(page_text)
    if not match:
        raise ValueError("Could not find Sling week header like '16 - 22 March 2026'.")

    start_day = int(match.group("start_day"))
    month = parse_month_name(match.group("month"))
    year = int(match.group("year"))

    week_start = dt.date(year, month, start_day)
    return [(week_start + dt.timedelta(days=offset)).isoformat() for offset in range(7)]


# =============================================================================
# PDF PARSING
# =============================================================================

def extract_text_from_pdf(pdf_path: Path) -> List[str]:
    reader = PdfReader(str(pdf_path))
    pages: List[str] = []

    for page in reader.pages:
        text = page.extract_text() or ""
        pages.append(text)

    return pages


def extract_relevant_lines(page_text: str) -> List[str]:
    """
    Return flattened cleaned lines after the weekly day header.
    """
    normalized_text = page_text.replace("\r", "\n")
    lines = [as_clean_line(line) for line in normalized_text.splitlines()]
    lines = [line for line in lines if line]

    start_idx = 0
    for idx, line in enumerate(lines):
        upper = line.upper()
        if all(day in upper for day in DAY_LABELS):
            start_idx = idx + 1
            break

    return lines[start_idx:]


def find_shift_nearby(lines: Sequence[str], start_index: int) -> Optional[str]:
    for j in range(start_index + 1, min(start_index + 6, len(lines))):
        candidate = as_clean_line(lines[j])
        time_match = TIME_RANGE_RE.search(candidate)
        if not time_match:
            continue

        shift = normalize_shift_string(
            time_match.group("start"),
            time_match.group("end"),
        )

        if is_invalid_shift(shift):
            continue

        return shift

    return None


def parse_worker_row_blocks(lines: Sequence[str]) -> Dict[str, List[ParsedBlock]]:
    """
    Parse flattened page text into worker -> ordered slot blocks.

    We keep the worker row order, then later map each worker's first 7 blocks
    to the week dates in order. This is still heuristic, but much safer than
    fake day-stream duplication.
    """
    worker_blocks: Dict[str, List[ParsedBlock]] = {}

    current_worker_label = ""
    current_blocks: List[ParsedBlock] = []

    def flush_current_row() -> None:
        nonlocal current_worker_label, current_blocks

        if current_worker_label and current_blocks:
            worker_blocks.setdefault(current_worker_label, []).extend(current_blocks)

        current_worker_label = ""
        current_blocks = []

    i = 0
    while i < len(lines):
        line = as_clean_line(lines[i])

        if looks_like_worker_label(line):
            flush_current_row()
            current_worker_label = normalize_worker_label(line)
            i += 1
            continue

        if current_worker_label and looks_like_outlet_line(line):
            restaurant_name = normalize_restaurant_name(line)

            if looks_like_noise_outlet(restaurant_name):
                i += 1
                continue

            if is_excluded_restaurant(restaurant_name):
                i += 1
                continue

            shift = find_shift_nearby(lines, i)
            if shift:
                current_blocks.append(
                    ParsedBlock(
                        restaurant_name=restaurant_name,
                        shift=shift,
                    )
                )

        i += 1

    flush_current_row()
    return worker_blocks


def map_worker_blocks_to_occurrences(
    pdf_name: str,
    page_number: int,
    week_dates: Sequence[str],
    worker_blocks: Dict[str, List[ParsedBlock]],
) -> List[ShiftOccurrence]:
    occurrences: List[ShiftOccurrence] = []

    for worker_label, blocks in worker_blocks.items():
        # Only first 7 blocks are interpreted as Mon..Sun.
        # Extra blocks are usually parser spillover / notes / repeated fragments.
        for idx, block in enumerate(blocks[:7]):
            if idx >= len(week_dates):
                break

            if is_excluded_restaurant(block.restaurant_name):
                continue

            if is_invalid_shift(block.shift):
                continue

            occurrences.append(
                ShiftOccurrence(
                    pdf_name=pdf_name,
                    page_number=page_number,
                    worker_label=worker_label,
                    date=week_dates[idx],
                    restaurant_name=block.restaurant_name,
                    shift=block.shift,
                )
            )

    return occurrences


def parse_pdf_occurrences(pdf_path: Path) -> List[ShiftOccurrence]:
    pages = extract_text_from_pdf(pdf_path)
    if not pages:
        return []

    week_dates = derive_week_dates_from_header(pages[0])
    all_occurrences: List[ShiftOccurrence] = []

    for page_index, page_text in enumerate(pages, start=1):
        lines = extract_relevant_lines(page_text)
        if not lines:
            continue

        worker_blocks = parse_worker_row_blocks(lines)
        occurrences = map_worker_blocks_to_occurrences(
            pdf_name=pdf_path.name,
            page_number=page_index,
            week_dates=week_dates,
            worker_blocks=worker_blocks,
        )
        all_occurrences.extend(occurrences)

    return all_occurrences


# =============================================================================
# AGGREGATION
# =============================================================================

def build_requirement_rows(
    tenant_id: str,
    occurrences: Iterable[ShiftOccurrence],
) -> List[RequirementRow]:
    """
    Slot-level worker-set aggregation.

    Correct logic:
    - one requirement row per (date, restaurant, shift)
    - required_workers = number of unique workers found for that slot
    """
    slot_workers_map: Dict[Tuple[str, str, str], Set[str]] = {}

    for occ in occurrences:
        restaurant_name = normalize_restaurant_name(occ.restaurant_name)
        if looks_like_noise_outlet(restaurant_name):
            continue

        if is_excluded_restaurant(restaurant_name):
            continue

        if is_invalid_shift(occ.shift):
            continue

        worker_label = normalize_worker_label(occ.worker_label)
        if not worker_label:
            continue

        slot_key = (occ.date, restaurant_name, occ.shift)
        slot_workers_map.setdefault(slot_key, set()).add(worker_label)

    rows: List[RequirementRow] = []

    for (date, restaurant_name, shift), workers in sorted(slot_workers_map.items()):
        required_workers = len(workers)

        if required_workers <= 0:
            continue

        rows.append(
            RequirementRow(
                tenant_id=tenant_id,
                restaurant_id=slugify_for_id(restaurant_name),
                restaurant_name=restaurant_name,
                date=date,
                shift=shift,
                required_workers=required_workers,
                required_skill="",
            )
        )

    return rows


def requirement_rows_to_json(rows: Sequence[RequirementRow]) -> List[Dict[str, object]]:
    return [
        {
            "tenant_id": row.tenant_id,
            "restaurant_id": row.restaurant_id,
            "restaurant_name": row.restaurant_name,
            "date": row.date,
            "shift": row.shift,
            "required_workers": row.required_workers,
            "required_skill": row.required_skill,
        }
        for row in rows
    ]


def build_diagnostics(
    occurrences: Sequence[ShiftOccurrence],
    requirement_rows: Sequence[RequirementRow],
) -> Dict[str, object]:
    suspicious_rows: List[Dict[str, object]] = []

    for row in requirement_rows:
        duration = shift_duration_hours(row.shift)
        if row.required_workers >= 8:
            suspicious_rows.append(
                {
                    "reason": "high_required_workers",
                    "restaurant_name": row.restaurant_name,
                    "date": row.date,
                    "shift": row.shift,
                    "required_workers": row.required_workers,
                }
            )
        elif duration is not None and duration > 13:
            suspicious_rows.append(
                {
                    "reason": "long_shift",
                    "restaurant_name": row.restaurant_name,
                    "date": row.date,
                    "shift": row.shift,
                    "required_workers": row.required_workers,
                }
            )

    return {
        "occurrence_count": len(occurrences),
        "requirement_count": len(requirement_rows),
        "suspicious_count": len(suspicious_rows),
        "suspicious_rows": suspicious_rows[:50],
    }


# =============================================================================
# MAIN
# =============================================================================

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Derive SHIFT_REQUIREMENT JSON from Sling weekly schedule PDFs."
    )
    parser.add_argument(
        "--tenant",
        required=True,
        help="Tenant id, e.g. infinix",
    )
    parser.add_argument(
        "--pdf",
        action="append",
        required=True,
        help="Path to a Sling weekly schedule PDF. Repeatable.",
    )
    parser.add_argument(
        "--output",
        required=True,
        help="Output JSON file path.",
    )
    parser.add_argument(
        "--diagnostics-output",
        default="",
        help="Optional diagnostics JSON file path.",
    )
    args = parser.parse_args()

    pdf_paths = [Path(path) for path in args.pdf]
    for pdf_path in pdf_paths:
        if not pdf_path.exists():
            raise FileNotFoundError(f"PDF not found: {pdf_path}")

    all_occurrences: List[ShiftOccurrence] = []
    for pdf_path in pdf_paths:
        all_occurrences.extend(parse_pdf_occurrences(pdf_path))

    requirement_rows = build_requirement_rows(
        tenant_id=args.tenant,
        occurrences=all_occurrences,
    )

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(requirement_rows_to_json(requirement_rows), indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    diagnostics = build_diagnostics(all_occurrences, requirement_rows)

    if args.diagnostics_output:
        diagnostics_path = Path(args.diagnostics_output)
        diagnostics_path.parent.mkdir(parents=True, exist_ok=True)
        diagnostics_path.write_text(
            json.dumps(diagnostics, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

    print(
        json.dumps(
            {
                "ok": True,
                "tenant_id": args.tenant,
                "pdf_count": len(pdf_paths),
                "occurrence_count": len(all_occurrences),
                "requirement_count": len(requirement_rows),
                "output": str(output_path),
                "diagnostics_output": args.diagnostics_output or "",
                "suspicious_count": diagnostics["suspicious_count"],
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()