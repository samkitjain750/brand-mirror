#!/usr/bin/env python3
"""Read RCM transformed xlsx and write JSON for import-rcm-retailers.ts."""
import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_XLSX = ROOT / "CDR Pending Request 27 April to 10 may - transformed.xlsx"
OUT = Path(__file__).resolve().parent / "rcm-retailers-import.json"

STATE_ALIASES = {
    "up": "Uttar Pradesh",
    "mp": "Madhya Pradesh",
    "wb": "West Bengal",
    "delhi": "Delhi",
    "south delhi": "Delhi",
    "jammu kashmir": "Jammu & Kashmir",
    "west midnapore": "West Bengal",
    "paschim burdhman": "West Bengal",
    "paschim medinipur": "West Bengal",
    "west midnapur": "West Bengal",
    "burdhman": "West Bengal",
    "khowai": "Tripura",
    "cachar": "Assam",
    "deoria": "Uttar Pradesh",
    "jaipur": "Rajasthan",
}

INDIAN_STATES = {
    "andhra pradesh",
    "assam",
    "bihar",
    "delhi",
    "haryana",
    "jharkhand",
    "jammu & kashmir",
    "jammu kashmir",
    "maharashtra",
    "odisha",
    "punjab",
    "rajasthan",
    "telangana",
    "tripura",
    "uttar pradesh",
    "west bengal",
    "madhya pradesh",
}

LANGUAGE_ALIASES = {
    "bengoli": "Bengali",
    "devnagari": "Hindi",
    "english": "English",
    "odia": "Odia",
    "telugu": "Telugu",
    "punjabi": "Punjabi",
    "assamese": "Assamese",
}

USERNAME_RE = re.compile(r"^[a-z0-9._-]{3,50}$")
PIN_RE = re.compile(r"\b(\d{6})\b")


def normalize_phone(val) -> str:
    if val is None or val == "":
        return ""
    if isinstance(val, float):
        if val != val:
            return ""
        if val == int(val):
            val = int(val)
    digits = re.sub(r"\D", "", str(val).strip())
    if len(digits) > 10:
        digits = digits[-10:]
    return digits if len(digits) == 10 else ""


def normalize_state(token: str) -> str | None:
    cleaned = token.strip()
    if not cleaned:
        return None
    key = cleaned.lower()
    if key in STATE_ALIASES:
        return STATE_ALIASES[key]
    if key in INDIAN_STATES:
        return cleaned.title() if key not in {"delhi", "odisha"} else (
            "Delhi" if key == "delhi" else "Odisha"
        )
    # Title-case known multi-word states
    title_map = {
        "andhra pradesh": "Andhra Pradesh",
        "uttar pradesh": "Uttar Pradesh",
        "west bengal": "West Bengal",
        "madhya pradesh": "Madhya Pradesh",
        "jammu & kashmir": "Jammu & Kashmir",
        "jammu kashmir": "Jammu & Kashmir",
    }
    if key in title_map:
        return title_map[key]
    if key.endswith(" pradesh") or key.endswith(" bengal"):
        return cleaned.title()
    return None


def normalize_language(val) -> str:
    raw = str(val or "").strip()
    if not raw:
        return "Other"
    return LANGUAGE_ALIASES.get(raw.lower(), raw)


def parse_address(raw: str) -> dict:
    text = re.sub(r",?\s*Mobile:\s*\d+.*$", "", str(raw or "").strip(), flags=re.I)
    text = re.sub(r"\s+", " ", text).strip(" ,")
    parts = [p.strip() for p in text.split(",") if p.strip()]

    pincode = ""
    pin_matches = PIN_RE.findall(text)
    if pin_matches:
        pincode = pin_matches[-1]
        if parts and parts[-1] == pincode:
            parts.pop()

    state = ""
    state_idx = -1
    for i in range(len(parts) - 1, -1, -1):
        candidate = normalize_state(parts[i])
        if candidate:
            state = candidate
            state_idx = i
            break

    if state_idx >= 0:
        parts.pop(state_idx)

    city = parts[-1] if parts else ""
    if city and normalize_state(city):
        city = parts[-2] if len(parts) > 1 else ""
        if city:
            parts = parts[:-1]

    if city and parts and parts[-1] == city:
        parts.pop()

    address_line1 = ", ".join(parts).strip()
    if not address_line1 and text:
        address_line1 = text

    return {
        "addressLine1": address_line1[:191],
        "city": city[:100] if city else "",
        "state": state[:100] if state else "",
        "pincode": pincode[:20] if pincode else "",
    }


def slug_username(store_code: str, store_name: str) -> str:
    code = re.sub(r"\D", "", str(store_code or ""))
    if code:
        return f"rcm{code}"[:50]
    slug = re.sub(r"[^a-z0-9]+", "", store_name.lower())[:20]
    return (slug if len(slug) >= 3 else "rcmstore")[:50]


def trim_store_name(name: str) -> str:
    cleaned = re.sub(r"\s+", " ", name.strip())
    if len(cleaned) <= 30:
        return cleaned
    short = cleaned[:30].rsplit(" ", 1)[0].strip()
    return short if len(short) >= 2 else cleaned[:30]


def main() -> int:
    xlsx = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_XLSX
    if not xlsx.exists():
        print(f"Missing {xlsx}", file=sys.stderr)
        return 1

    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    ws = wb["Transformed"] if "Transformed" in wb.sheetnames else wb.active

    rows = []
    seen_phones: set[str] = set()
    seen_usernames: dict[str, int] = {}

    for row in ws.iter_rows(min_row=2, values_only=True):
        store_name_raw = row[3] if len(row) > 3 else None
        if not store_name_raw:
            continue

        store_name = trim_store_name(str(store_name_raw))
        phone = normalize_phone(row[7] if len(row) > 7 else None)
        if not phone or phone in seen_phones:
            continue

        language = normalize_language(row[5] if len(row) > 5 else "")
        address = parse_address(row[6] if len(row) > 6 else "")
        store_code = str(row[2] or "").strip()
        username = slug_username(store_code, store_name).lower()
        if not USERNAME_RE.match(username):
            username = re.sub(r"[^a-z0-9._-]", "", username)[:50] or "rcmstore"

        if username in seen_usernames:
            seen_usernames[username] += 1
            username = f"{username}_{seen_usernames[username]}"[:50]
        else:
            seen_usernames[username] = 1

        seen_phones.add(phone)
        rows.append(
            {
                "storeName": store_name,
                "phone": phone,
                "language": language,
                "username": username,
                "storeCode": store_code,
                **address,
            }
        )

    wb.close()
    OUT.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
