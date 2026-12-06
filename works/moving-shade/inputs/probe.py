"""Reproduce the preliminary point check; not a map renderer or final model."""
import math as m
import json
import sys
from datetime import date
from pathlib import Path

from shapely.geometry import shape, LineString
from shapely.affinity import affine_transform

source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("footprints.json")
lon, lat = -73.98320, 40.75360
d = date(2026, 6, 21)
rows = json.loads(source.read_text(encoding="utf-8"))
kx, ky = 111320*m.cos(m.radians(lat)), 111132
buildings = [(r["bin"], float(r["height_roof"])*.3048,
              affine_transform(shape(r["the_geom"]), [kx, 0, 0, ky, -lon*kx, -lat*ky]))
             for r in rows if float(r.get("height_roof") or 0) > 0]
print(f"records={len(rows)} positive_height={len(buildings)}")
for hour in [9, 11, 13, 15, 17, 18]:
    g = 2*m.pi/365*(d.timetuple().tm_yday-1+(hour-12)/24)
    e = 229.18*(.000075+.001868*m.cos(g)-.032077*m.sin(g)-.014615*m.cos(2*g)-.040849*m.sin(2*g))
    dec = .006918-.399912*m.cos(g)+.070257*m.sin(g)-.006758*m.cos(2*g)+.000907*m.sin(2*g)-.002697*m.cos(3*g)+.00148*m.sin(3*g)
    h = m.radians((60*hour+e+4*lon+240)/4-180)
    phi = m.radians(lat)
    alt = m.asin(m.sin(phi)*m.sin(dec)+m.cos(phi)*m.cos(dec)*m.cos(h))
    az = (m.atan2(m.sin(h), m.cos(h)*m.sin(phi)-m.tan(dec)*m.cos(phi))+m.pi) % (2*m.pi)
    ray_ratio = 1/m.tan(alt)
    hits = []
    for bid, height, geom in buildings:
        reach = height*ray_ratio
        ray = LineString([(0, 0), (reach*m.sin(az), reach*m.cos(az))])
        if geom.intersects(ray):
            hits.append((bid, round(height, 1), round(reach, 1)))
    print(f"{hour}:00  elevation={m.degrees(alt):.1f} azimuth={m.degrees(az):.1f}  hits={hits}")
