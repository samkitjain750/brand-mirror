#!/usr/bin/env python3
"""Read jewellers_contacts.xlsx and write JSON for import-jewellers.ts."""
import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
XLSX = ROOT / "jewellers_contacts.xlsx"
OUT = Path(__file__).resolve().parent / "jewellers-import.json"

USERNAME_RE = re.compile(r"^[a-z0-9._-]{3,50}$")


def normalize_phone(val) -> str:
    if val is None or val == "":
        return ""
    if isinstance(val, float):
        if val != val:
            return ""
        if val == int(val):
            val = int(val)
    digits = re.sub(r"\D", "", str(val).strip())
    return digits if len(digits) == 10 else ""


def main() -> int:
    if not XLSX.exists():
        print(f"Missing {XLSX}", file=sys.stderr)
        return 1

    wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
    ws = wb.active
    rows = []
    seen_phones: set[str] = set()
    seen_usernames: dict[str, int] = {}

    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i == 0:
            continue
        name = row[0]
        if not name:
            continue
        store_name = str(name).strip()
        if len(store_name) > 30:
            continue
        phone = normalize_phone(row[1] if len(row) > 1 else None)
        if not phone or phone in seen_phones:
            continue
        city = (str(row[2]).strip() if len(row) > 2 and row[2] else "") or "Other"
        username = str(row[3]).strip().lower() if len(row) > 3 and row[3] else ""
        if not username or not USERNAME_RE.match(username):
            continue
        if username in seen_usernames:
            seen_usernames[username] += 1
            username = f"{username}_{seen_usernames[username]}"
        else:
            seen_usernames[username] = 1
        seen_phones.add(phone)
        rows.append(
            {
                "storeName": store_name,
                "phone": phone,
                "city": city,
                "username": username,
            }
        )

    wb.close()
    OUT.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
