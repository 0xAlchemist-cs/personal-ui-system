"""Independently audit the installed exhibit from the CIE CSV files."""
from csv import reader
from decimal import Decimal as D, getcontext
import json
from pathlib import Path

getcontext().prec = 46
data = Path(__file__).resolve().parent / "data"
with (data / "CIE_illum_LEDs_1nm.csv").open(newline="") as f:
    led = list(reader(f))
with (data / "CIE_xyz_1931_2deg.csv").open(newline="") as f:
    weights = list(reader(f))
assert [int(r[0]) for r in led] == list(range(380, 781))
assert [int(r[0]) for r in weights] == list(range(360, 831))
_, recipe_js, csv_js = (data / "records.js").read_text(encoding="utf-8").split("\n", 2)
recipe = json.loads(recipe_js.removeprefix("const recipe = ").removesuffix(";"))
installed = json.loads(csv_js.strip().removeprefix("const sourceRows = ").removesuffix(";"))
# Join rows independently by the original wavelength key; compare source literals as well.
cmf = {r[0]: r[1:] for r in weights}
columns = (2, 5, 7, 8)
source = [[r[c] for c in columns] + cmf[r[0]] for r in led]
assert source == installed
assert recipe["lights"] == ["LED-B2", "LED-B5", "LED-RGB1", "LED-V1"]
assert recipe["start"] == 380
assert recipe["passband"] == [620, 650]
lamps = [[D(r[c]) for r in led] for c in columns]
observer = [[D(cmf[r[0]][k]) for r in led] for k in range(3)]
dot = lambda a, b: sum(x * y for x, y in zip(a, b))
normalizers = [100 / dot(s, observer[1]) for s in lamps]
# Reconstruct samples from the published shares, without importing the builder or JS.
shares = list(map(D, recipe["shares"]))
assert all(w > 0 for w in shares)
a = [sample * normalizers[0] for sample in lamps[0]]
b = [sum(s * n * w for s, n, w in zip(parts, normalizers[1:], shares)) for parts in zip(*lamps[1:])]
mask = [D(620 <= int(r[0]) <= 650) for r in led]
full = [[dot(s, w) for w in observer] for s in (a, b)]
band = [[dot(s, [shape * t for shape, t in zip(w, mask)]) for w in observer] for s in (a, b)]
delta = max(abs(x-y) for x, y in zip(*full))
assert delta < D("1e-8")
assert round(a[256], 3) != round(b[256], 3)
assert round(band[0][0], 3) != round(band[1][0], 3)
assert round(band[0][1], 3) != round(band[1][1], 3)
assert band[0][2] != band[1][2]
print("LED-B2, LED-B5, LED-RGB1, LED-V1 normalizers:", *(f"{n:.12f}" for n in normalizers))
print("636 nm LED / CMF input:", ", ".join(source[256]))
print(f"636 nm A={a[256]:.12f}, B={b[256]:.12f}")
for name, data_set in [("full", full), ("620-650 nm", band)]:
    for beam, triple in zip("AB", data_set):
        print(name, beam, *(f"{x:.12f}" for x in triple))
print(f"Full max component residual: {delta:.4e}")

display_scale = D(str(recipe["displayScale"]))
# CSS Color 4, XYZ_to_lin_sRGB matrix. Check both original swatches before gamma.
matrix = [
    [D(12831)/3959, -D(329)/214, -D(1974)/3959],
    [-D(851781)/878810, D(1648619)/878810, D(36519)/878810],
    [D(705)/12673, -D(2585)/12673, D(705)/667],
]
for xyz in full:
    rgb = [dot(xyz, m) * display_scale for m in matrix]
    assert all(0 <= channel <= 1 for channel in rgb)
    print("Linear sRGB (one patch):", *(f"{x:.6f}" for x in rgb))
