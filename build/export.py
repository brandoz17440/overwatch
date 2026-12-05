import sys, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from program import PROGRAM, PDF_REST, LEGEXT, LEGCURL, BACKEXT, CHOP
import mapping2 as M
from mapping import rd, OFF, LONG, has_swim

cost, plan, slots = M.solve(8, K=4, swim_pen=12)
pos = {sid: t for sid, t, d in plan}
# move the one spare day in cycle 5 from D1 to D7, so the Week 6 retest follows D5-D7 off
c5d1 = 3 + 30  # C2 D1 is offset 3; C5 D1 is offset 33
assert c5d1 not in pos.values() and rd(c5d1, 8) == 1
for sid in ["5.3", "5.4", "6.1b", "6.3"]:
    pos[sid] -= 1
    if rd(pos[sid], 8) == 4:
        pass
# 5.3: D2->D1, 5.4: D3->D2, 6.1b: D4->D3, 6.3: D7->D4 (skip nights)
pos["6.3"] = c5d1 + 3
assert [rd(pos[s], 8) for s in ["5.3", "5.4", "6.1b", "6.3"]] == [1, 2, 3, 4], [rd(pos[s], 8) for s in ["5.3", "5.4", "6.1b", "6.3"]]
assert len(set(pos.values())) == 61
TESTS = {"1.1", "1.2", "6.1", "6.2", "12.2", "12.3"}
for sid, t in pos.items():
    d = rd(t, 8)
    assert d in (1, 2, 3, 4, 7, 8, 9), (sid, d)
    if sid in TESTS:
        assert d in (8, 9), (sid, d)
    if sid in LONG:
        assert d in OFF, (sid, d)
s_by = {s["id"]: s for s in PROGRAM}
swims12 = [sid for sid, t in pos.items() if has_swim(s_by[sid]) and rd(t, 8) in (1, 2)]
assert not swims12, swims12
for a, b in (("1.1", "1.2"), ("6.1", "6.2"), ("12.2", "12.3")):
    assert pos[b] == pos[a] + 1
PLAN = sorted(([sid, t] for sid, t in pos.items()), key=lambda x: x[1])
# reason a session moved from printed order
order = [s["id"] for s in PROGRAM]
moved = []
placed = [p[0] for p in PLAN]
for i, sid in enumerate(placed):
    j = order.index(sid)
    if j != i and sid not in [m[0] for m in moved]:
        moved.append((sid, j - i))
print("days", PLAN[-1][1] + 1)
print(" ".join("%s@D%d" % (sid, rd(t, 8)) for sid, t in PLAN))

data = {"sessions": PROGRAM, "plan": PLAN, "pdfRest": PDF_REST, "tests": sorted(TESTS), "long": sorted(LONG),
        "swaps": {"Seated Leg Extension": LEGEXT, "Hamstring Curls / Seated Leg Curl": LEGCURL,
                  "Back Extension (Body Weight)": BACKEXT, "Ball Slams (10kg Ball)": CHOP}}
js = "// Overwatch Fitness Force Element Program on the 2-2-2-4 roster. Generated from build/program.py and build/export.py.\n" \
     "// p = line as printed in the PDF; t = line shown when an approved fix or kit swap changes it.\n" \
     "window.OW = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(os.path.join(HERE, "..", "program.js"), "w", encoding="utf-8").write(js)
print("program.js bytes", len(js.encode()))
