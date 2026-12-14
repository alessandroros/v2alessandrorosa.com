#!/usr/bin/env python3
"""
Bake the skin track from Rifugio Tuckett to the Bocca di Tuckett.

Finds the route a ski tourer would take on the LiDAR patch
(public/terrain/lidar.u16): the cheapest path where steep ground costs much
more than gentle ground, so it avoids rock steps and zig-zags where the
slope steepens. Writes public/terrain/route.json as [lat, lon] points.

Standard library only:

  python3 scripts/bake-route.py
"""

import heapq
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TERRAIN = ROOT / "public" / "terrain"

START = (46.19196, 10.88228)  # Rifugio Tuckett
END = (46.18556, 10.90102)  # Bocca di Tuckett
START_OFFSET = 25  # metres from the hut towards the pass: the terrace in front of it
STRIDE = 3  # LiDAR cells per graph node (9 m)
COMFORT = 0.32  # tan of the slope a skin track likes (about 18 degrees)


def main():
    meta = json.loads((TERRAIN / "lidar.json").read_text())
    W, H, b, size = meta["width"], meta["height"], meta["bounds"], meta["sizeMeters"]
    raw = struct.unpack(f"<{W * H}H", (TERRAIN / "lidar.u16").read_bytes())
    cell_x, cell_z = size["x"] / (W - 1), size["z"] / (H - 1)

    def to_cell(lat, lon):
        return (
            (lon - b["west"]) / (b["east"] - b["west"]) * (W - 1),
            (b["north"] - lat) / (b["north"] - b["south"]) * (H - 1),
        )

    def to_geo(i, j):
        return (
            round(b["north"] - (b["north"] - b["south"]) * j / (H - 1), 6),
            round(b["west"] + (b["east"] - b["west"]) * i / (W - 1), 6),
        )

    si, sj = to_cell(*START)
    ei, ej = to_cell(*END)
    length = math.hypot((ei - si) * cell_x, (ej - sj) * cell_z)
    si += (ei - si) * START_OFFSET / length
    sj += (ej - sj) * START_OFFSET / length

    cols, rows = (W - 1) // STRIDE + 1, (H - 1) // STRIDE + 1
    height = lambda c, r: raw[min(H - 1, r * STRIDE) * W + min(W - 1, c * STRIDE)] / 10
    start = (round(si / STRIDE), round(sj / STRIDE))
    goal = (round(ei / STRIDE), round(ej / STRIDE))

    steps = [(dc, dr) for dc in (-2, -1, 0, 1, 2) for dr in (-2, -1, 0, 1, 2) if (dc, dr) != (0, 0) and math.gcd(dc, dr) == 1]
    dist = {start: 0.0}
    prev = {}
    heap = [(0.0, start)]
    while heap:
        d, node = heapq.heappop(heap)
        if node == goal:
            break
        if d > dist.get(node, math.inf):
            continue
        c, r = node
        h0 = height(c, r)
        for dc, dr in steps:
            nc, nr = c + dc, r + dr
            if not (0 <= nc < cols and 0 <= nr < rows):
                continue
            run = math.hypot(dc * STRIDE * cell_x, dr * STRIDE * cell_z)
            grade = abs(height(nc, nr) - h0) / run
            cost = run * (1 + (grade / COMFORT) ** 4)
            nd = d + cost
            if nd < dist.get((nc, nr), math.inf):
                dist[(nc, nr)] = nd
                prev[(nc, nr)] = node
                heapq.heappush(heap, (nd, (nc, nr)))

    path = [goal]
    while path[-1] != start:
        path.append(prev[path[-1]])
    path.reverse()
    points = [to_geo(si, sj)] + [to_geo(c * STRIDE, r * STRIDE) for c, r in path[1:]]

    total, climb, steepest = 0.0, 0.0, 0.0
    for (c0, r0), (c1, r1) in zip(path, path[1:]):
        run = math.hypot((c1 - c0) * STRIDE * cell_x, (r1 - r0) * STRIDE * cell_z)
        rise = height(c1, r1) - height(c0, r0)
        total += run
        climb += max(0, rise)
        steepest = max(steepest, abs(rise) / run)
    out = {
        "points": points,
        "lengthMeters": round(total),
        "climbMeters": round(climb),
        "steepestDegrees": round(math.degrees(math.atan(steepest)), 1),
        "startAltitude": round(height(*start)),
        "endAltitude": round(height(*goal)),
    }
    (TERRAIN / "route.json").write_text(json.dumps(out) + "\n")
    print({k: v for k, v in out.items() if k != "points"}, len(points), "points")


if __name__ == "__main__":
    main()
