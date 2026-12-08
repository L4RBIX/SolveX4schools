# Extract the third-term rows from the school KTP text files.
# Usage: python3 scripts/primary-ktp-extract.py <dir with g1.txt..g5.txt> > ktp3.json
# The KTP files themselves are not in the repo (they carry staff names).
import re, json, sys
out = {}
for g in range(1, 6):
    lines = open(f"{sys.argv[1]}/g{g}.txt", encoding="utf-8").read().split("\n")
    start = next(i for i, l in enumerate(lines) if l.startswith("3-четверть"))
    end = next(i for i, l in enumerate(lines) if l.startswith("4-четверть"))
    rows, cur = [], None
    for l in lines[start:end]:
        if not l.startswith("|"):
            continue
        cells = [c.strip() for c in l.strip().strip("|").split("|")]
        if len(cells) < 4:
            continue
        num = cells[0]
        if re.fullmatch(r"\d+-\d+", num):
            a, b = map(int, num.split("-"))
            cur = {"ktp": [a, b], "label": "", "objectives": [], "date": ""}
            rows.append(cur)
        if cur is None:
            continue
        if cells[1]:
            cur["label"] = (cur["label"] + " " + cells[1]).strip()
        for code in re.findall(r"\b(\d\.\d+\.\d+\.\d+)\b", cells[2]):
            if code not in cur["objectives"]:
                cur["objectives"].append(code)
        for c in cells[3:]:
            m = re.fullmatch(r"(\d\d)\.(\d\d)\.(\d{4})", c)
            if m:
                cur["date"] = f"{m[3]}-{m[2]}-{m[1]}"
    out[g] = rows
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
