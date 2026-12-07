"""Build the offline table and derive the mixture; uses only Python stdlib."""
from csv import reader
from fractions import Fraction as F
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
with (DATA / "CIE_illum_LEDs_1nm.csv").open(newline="") as source:
    led = {int(row[0]): [row[i] for i in (2, 5, 7, 8)] for row in reader(source)}
with (DATA / "CIE_xyz_1931_2deg.csv").open(newline="") as source:
    cmf = {int(row[0]): row[1:] for row in reader(source)}

rows = [led[nm] + cmf[nm] for nm in range(380, 781)]
numbers = [list(map(F, row)) for row in rows]
xyz = [[sum(row[lamp] * row[channel] for row in numbers) for channel in range(4, 7)]
       for lamp in range(4)]
normalized = [[v * 100 / triplet[1] for v in triplet] for triplet in xyz]
# Solve for the shares, using columns B5, RGB1, V1 and B2 as the right-hand side.
system = [[normalized[lamp][k] for lamp in (1, 2, 3, 0)] for k in range(3)]
for k in range(3):
    system[k] = [v / system[k][k] for v in system[k]]
    for i in range(3):
        if i != k:
            system[i] = [a - system[i][k] * b for a, b in zip(system[i], system[k])]
weights = [f"{float(row[-1]):.12f}" for row in system]
assert min(map(F, weights)) > 0
recipe = {"start": 380, "lights": ["LED-B2", "LED-B5", "LED-RGB1", "LED-V1"],
          "shares": weights, "passband": [620, 650], "displayScale": 0.0042}
out = "// Offline excerpt of the two CIE tables (CC BY-SA 4.0); see METHOD.md.\n"
out += "const recipe = " + json.dumps(recipe, separators=(",", ":")) + ";\n"
out += "const sourceRows = [\n" + ",\n".join(
    "  " + json.dumps(row, separators=(",", ":")) for row in rows
) + "\n];\n"
(DATA / "records.js").write_text(out, encoding="utf-8", newline="\n")
print(recipe)
