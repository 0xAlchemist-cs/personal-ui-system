"""Build the offline printing plates from the fixed NYC snapshot (Shapely 2)."""
import json
import math as m
from datetime import date
from pathlib import Path

from shapely import union_all
from shapely.affinity import affine_transform, translate
from shapely.geometry import LineString, Point, Polygon, box, shape

ROOT = Path(__file__).parent
LON, LAT = -73.98320, 40.75360
KX, KY = 111320 * m.cos(m.radians(LAT)), 111132
DATE = date(2026, 6, 21)
HOURS = (9, 11, 13, 15, 17, 18)
SITES = (("A", "园中", LON, LAT), ("B", "图书馆侧", -73.982726, 40.753330))
DESKTOP = (-349, -208, 656, 392)
MOBILE = (-244, -169, 357, 358)
QUERY_BOX = box((-73.996 - LON) * KX, (LAT - 40.763) * KY,
                (-73.979 - LON) * KX, (LAT - 40.748) * KY)
FRAME = box(-349, -208, 307, 202)
UNKNOWN = "1089784"


def solar(hour):
    g = 2 * m.pi / 365 * (DATE.timetuple().tm_yday - 1 + (hour - 12) / 24)
    e = 229.18 * (.000075 + .001868*m.cos(g) - .032077*m.sin(g) - .014615*m.cos(2*g) - .040849*m.sin(2*g))
    dec = .006918 - .399912*m.cos(g) + .070257*m.sin(g) - .006758*m.cos(2*g) + .000907*m.sin(2*g) - .002697*m.cos(3*g) + .00148*m.sin(3*g)
    h = m.radians((60*hour + e + 4*LON + 240) / 4 - 180)
    phi = m.radians(LAT)
    alt = m.asin(m.sin(phi)*m.sin(dec) + m.cos(phi)*m.cos(dec)*m.cos(h))
    az = (m.atan2(m.sin(h), m.cos(h)*m.sin(phi) - m.tan(dec)*m.cos(phi)) + m.pi) % (2*m.pi)
    return alt, az


def polygons(geom):
    if geom.geom_type == "Polygon" and not geom.is_empty:
        yield geom
    elif hasattr(geom, "geoms"):
        for part in geom.geoms:
            yield from polygons(part)


def path(geom):
    return "".join("M" + "L".join(f"{x:.2f},{y:.2f}" for x, y in list(ring.coords)[:-1]) + "Z"
                   for p in polygons(geom) for ring in (p.exterior, *p.interiors))


def sweep(geom, dx, dy):
    # Union the translated endpoints and the strips swept by every ring edge.
    parts = [geom, translate(geom, dx, dy)]
    for p in polygons(geom):
        for ring in (p.exterior, *p.interiors):
            for (x,y), (u,v) in zip(ring.coords, list(ring.coords)[1:]):
                if abs((u-x)*dy - (v-y)*dx) > 1e-10:
                    parts.append(Polygon(((x,y), (u,v), (u+dx,v+dy), (x+dx,y+dy))))
    return union_all(parts)


def intervals(line, geom):
    if not line.intersects(geom):
        return []
    overlap = line.intersection(geom)
    parts = overlap.geoms if hasattr(overlap, "geoms") else [overlap]
    if overlap.is_empty:
        return []
    return [sorted(line.project(Point(c)) for c in (part.coords[0], part.coords[-1])) for part in parts]


rows = json.loads((ROOT / "inputs/footprints.json").read_text(encoding="utf-8"))
buildings = []
for row in rows:
    geom = affine_transform(shape(row["the_geom"]), [KX, 0, 0, -KY, -LON*KX, LAT*KY])
    assert geom.is_valid, row["bin"]
    buildings.append((row, float(row.get("height_roof") or 0)*.3048, geom))
max_height = max(b[1] for b in buildings)
points = [Point((lon - LON)*KX, (LAT - lat)*KY) for _, _, lon, lat in SITES]
assert not any(g.intersects(p) for _, _, g in buildings for p in points)
delta = points[0].distance(points[1])
ux, uy = points[1].x / delta, points[1].y / delta
transect = LineString([(-38*ux, -38*uy), ((delta+38)*ux, (delta+38)*uy)])
plates, collections, records = [], [], {}
for hour in HOURS:
    alt, az = solar(hour)
    sx, sy = m.sin(az), -m.cos(az)
    ratio = 1/m.tan(alt)
    projections = [(row, h, g, sweep(g, -sx*h*ratio, -sy*h*ratio))
                   for row, h, g in buildings if h > 0 and g.distance(FRAME) <= h*ratio]
    ink = union_all([s for _, _, _, s in projections if s.intersects(FRAME)]).intersection(FRAME)
    collections.append(ink)
    readings = []
    for point in points:
        hits = []
        ray = LineString([point, (point.x+sx*max_height*ratio, point.y+sy*max_height*ratio)])
        for row, h, g in buildings:
            if h == 0:
                continue
            for start, stop in intervals(ray, g):
                if start <= h*ratio:
                    hit = ray.interpolate(start)
                    bid = row["bin"]
                    assert bid not in records or records[bid]["raw"] == row
                    records[bid] = {"raw":row, "outline":path(g), "height":h, "bounds":list(g.bounds)}
                    shadow = next(s for r, _, _, s in projections if r is row)
                    assert shadow.covers(point), (hour, bid)
                    hits.append({"bin":bid, "xy":[hit.x,hit.y], "distance":start, "rayHeight":start/ratio,
                                 "ink":path(shadow), "span":[start,stop]})
                    break
        hits.sort(key=lambda x: x["distance"])
        assert ink.covers(point) == bool(hits), (hour, point)
        readings.append({"hits":hits, "edge":not QUERY_BOX.covers(ray)})
    plates.append({"hour":f"{hour:02}:00", "alt":m.degrees(alt), "az":m.degrees(az),
                   "sun":[sx,sy], "ink":path(ink), "readings":readings})

assert not plates[2]["readings"][0]["hits"]
assert [h["bin"] for h in plates[-1]["readings"][0]["hits"]] == ["1022565"]
assert not plates[-1]["readings"][1]["hits"]
known = [path(g) for _, h, g in buildings if h > 0 and g.intersects(FRAME)]
unknown = []
for row, h, g in buildings:
    if not h and g.intersects(FRAME):
        bid = row["bin"]
        records[bid] = {"raw":row,"outline":path(g),"height":None,"bounds":list(g.bounds)}
        unknown.append(path(g))

data = {"date":DATE.isoformat(), "cameras":[DESKTOP, MOBILE], "outline":known,
        "unknown":unknown, "specimen":UNKNOWN, "plates":plates, "records":records,
        "sites":[{"id":s[0],"name":s[1],"lon":s[2],"lat":s[3],"xy":[p.x,p.y]}
                 for s,p in zip(SITES,points)], "maxHeight":max_height}
(ROOT / "scene.js").write_text("const SCENE=" + json.dumps(data, ensure_ascii=False, separators=(",",":")) + ";\n",encoding="utf-8")

# Three composition tests: the same underlying experiment, three different images.
def sheet(filename, width, height, background, content):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img">
<rect width="100%" height="100%" fill="{background}"/>
<style>text{{font-family:Georgia,'Songti SC',SimSun,serif}} .meta{{font:14px Consolas,monospace;letter-spacing:2px}}</style>
{content}</svg>'''
    (ROOT / "plates" / filename).write_text(svg,encoding="utf-8")

sheet("01-impression.svg", 1120, 760, "#eee7bd", f'''
<title>印面 · 同一地点的两次印刷</title>
<text x="40" y="58" class="meta" fill="#912b1c">STUDY 01 / IMPRESSION</text>
<text x="36" y="141" font-size="68" fill="#292a62">一张纸，两道太阳</text>
<text x="40" y="712" class="meta" fill="#292a62">NYC OTI 建筑轮廓 / 模拟：2026-06-21 EDT · 空白不等于日照</text>
{''.join(f"""
<svg x="{38+i*528}" y="218" width="514" height="406" viewBox="-289 -163 460 360" overflow="hidden">
<rect x="-289" y="-163" width="460" height="360" fill="#e6da93"/>
<path d="{plate['ink']}" fill="#303576" fill-rule="evenodd"/>
{''.join(f'<path d="{d}" stroke="#605b54" stroke-width=".45" fill="#e6da93" fill-rule="evenodd"/>' for d in known)}
{''.join(f'<path d="{d}" fill="none" stroke="#922e21" stroke-dasharray="2 2"/>' for d in unknown)}
<circle cx="0" cy="0" r="10" fill="#ede4b7" stroke="#922e21" stroke-width="2"/>
<text x="0" y="4" font-size="10" text-anchor="middle" fill="#922e21">A</text></svg>
<text x="{38+i*528}" y="204" class="meta" fill="#292a62">{plate['hour']} EDT</text>
<text x="{38+i*528}" y="653" font-size="17" fill="#292a62">{['A · 未命中已建模建筑', 'A · 1022565 投影到达'][i]}</text>
""" for i,plate in enumerate([plates[2],plates[-1]]))}
''')

strands = []
strip = transect.length
for i, (plate, ink) in enumerate(zip(plates, collections)):
    y = 260 + i*55
    strands.append(f'<text x="52" y="{y+6}" class="meta" fill="#eee7bd">{plate["hour"]}</text>'
                   f'<line x1="173" x2="1033" y1="{y}" y2="{y}" stroke="#e3ddc9" stroke-dasharray="2 6"/>')
    for start,end in intervals(transect, ink):
        strands.append(f'<rect x="{173+860*start/strip:.1f}" y="{y-14}" width="{860*(end-start)/strip:.1f}" height="28" fill="#f3a262"/>')
threads = "".join(f'<line x1="{x}" x2="{x}" y1="215" y2="579" stroke="#fff4df" stroke-width="1"/><text x="{x}" y="202" text-anchor="middle" class="meta" fill="#fff4df">{s[0]}</text>' for x,s in zip([173+860*38/strip,173+860*(38+delta)/strip],SITES))
sheet("02-transect.svg",1120,720,"#271f3e",f'''
<title>织带 · A—B 同线六个采样时刻</title>
<text x="50" y="61" class="meta" fill="#f3a262">STUDY 02 / TRANSECT</text>
<text x="48" y="140" font-size="69" fill="#fff4df">地面有六道纬线</text>
{''.join(strands)}{threads}
<text x="52" y="637" font-size="19" fill="#fff4df">沿 A → B 截取投影；每条独立计算。横向是距离，纵向是六个时刻，不连续插值。</text>
<text x="52" y="674" class="meta" fill="#f3a262">BRYANT PARK / 2026-06-21 EDT / 采样线 {strip:.0f} m</text>''')

d = 310
alt, az = solar(18)
cut = LineString([(0,0), (d*m.sin(az), -d*m.cos(az))])
sections = "".join(f'<rect x="{180+2.1*a:.2f}" y="{520-2.1*h:.2f}" width="{2.1*(z-a):.2f}" height="{2.1*h:.2f}" fill="{"#9f3d29" if r["bin"] == "1022565" else "#d1cabb"}" stroke="#282521"/>'
                   for r,h,g in buildings if h > 0 for a,z in intervals(cut,g))
hi = plates[-1]['readings'][0]['hits'][0]
sheet("03-solar-cut.svg",1120,720,"#efebe0",f'''
<title>剖面 · A 点沿光线回到字模</title>
<text x="50" y="57" class="meta" fill="#963320">STUDY 03 / SOLAR CUT</text>
<text x="46" y="135" font-size="70" fill="#282521">沿一束光剖开街区</text>
<line x1="180" y1="520" x2="831" y2="520" stroke="#282521"/>
{sections}
<line x1="180" y1="520" x2="831" y2="{520-2.1*d*m.tan(alt):.2f}" stroke="#282521" stroke-dasharray="7 6" stroke-width="2"/>
<circle cx="180" cy="520" r="8" fill="#282521"/>
<circle cx="{180+2.1*hi['distance']:.2f}" cy="{520-2.1*hi['rayHeight']:.2f}" r="8" fill="#efebe0" stroke="#282521" stroke-width="2"/>
<text x="172" y="553" class="meta" fill="#282521">A</text>
<text x="{180+hi['distance']*2.1-140:.1f}" y="231" class="meta" fill="#963320">BIN 1022565 / 127.4 m</text>
<text x="50" y="628" font-size="19" fill="#282521">平地立柱模型 · 横向距离与垂直高度等尺度；建筑交面取自 A 点通往太阳的地面方向。</text>
<text x="50" y="668" class="meta" fill="#963320">2026-06-21 / 18:00 EDT / 高度角 {m.degrees(alt):.1f}°</text>''')

for plate in plates:
    print(plate["hour"], [(r["edge"], [h["bin"] for h in r["hits"]]) for r in plate["readings"]])
