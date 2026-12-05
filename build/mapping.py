# Place the 61 Overwatch sessions on the 2-2-2-4 roster.
# Training days: D1-D2 (day shift, after work), D3-D4 (arvo, morning), D7-D9 (days off). Rest: D5, D6 (nights), D10 (last day off).
# Rules (user's choice 6 Dec 2026): keep printed order; neighbouring swaps only, so that fitness tests and long sessions land on D7-D9.
# Soft rules: swims off the day-shift days (D1, D2); fitness tests on D8-D9 ahead of D7 (D7 follows the last night shift).
import sys
import numpy as np
from scipy.optimize import linear_sum_assignment
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from program import PROGRAM

TRAIN = {1, 2, 3, 4, 7, 8, 9}
OFF = {7, 8, 9}
TESTS = {"1.1", "1.2", "6.1", "6.2", "12.2", "12.3"}
# long: printed main work of 45 min or more (3 x 15 min machines, 1 hr stretch, 8km slow/long run, 30 min EMOM plus a run or swims)
LONG = {"5.5", "10.3", "8.5", "8.1", "10.1", "9.2", "11.4"}

PACE = {"walk": 10, "jog": 6.5, "run": 6, "treadmill": 6, "jogwalk": 8, "row": 5, "cross": 6, "bike": 3}


def est_item(it):
    k = it["k"]
    if k == "cd":
        if it.get("min"):
            return it["min"]
        if it.get("d"):
            if it["m"] == "swim":
                return it["d"] / 100 * 2.5
            return it["d"] / 1000 * PACE.get(it["m"], 7)
        return 60 if it["m"] == "stretch" else 10
    if k == "iv":
        if it["m"] == "swim":
            return it["n"] * it["d"] / 100 * 2.5
        if it["m"] == "sprint":
            return it["n"] * (it["d"] / 1000 * 4 + 1.5)
        return it["n"] * (it["d"] / 1000 * 6) + (it["n"] - 1) * 3
    if k == "lift":
        r = it["r"]
        if r == [1]:
            return 8
        return len(r) * (1.5 if it.get("bw") else 2.5)
    if k == "hold":
        return it["n"] * (it["sec"] + 60) / 60
    if k == "max":
        return it["n"] * 3 + (2 if it.get("lim") else 0)
    if k == "beep":
        return 15
    if k == "tt":
        return 18 if it["m"] == "run" else 6
    if k == "emom":
        return 30
    return 5


def est(s):
    return round(sum(est_item(it) for b in s["b"] for it in b["items"]) + 2 * len(s["b"]))


def has_swim(s):
    return any(it.get("m") == "swim" for b in s["b"] for it in b["items"])


def rd(t, start_day):  # roster day (1..10) of day offset t
    return ((start_day - 1 + t) % 10) + 1


def solve(start_day, long_cut=60, maxdisp=3, verbose=False):
    n = len(PROGRAM)
    slots = [t for t in range(0, 200) if rd(t, start_day) in TRAIN][: n + 12]
    INF = 1e6
    C = np.full((n, len(slots)), INF)
    for i, s in enumerate(PROGRAM):
        need_off = s["id"] in TESTS or s["id"] in LONG
        for j, t in enumerate(slots):
            d = rd(t, start_day)
            if abs(j - i) > maxdisp:
                continue
            if need_off and d not in OFF:
                continue
            c = 10 * abs(j - i) + 0.5 * j
            if has_swim(s) and d in (1, 2):
                c += 6
            if s["id"] in TESTS and d == 7:
                c += 4
            C[i, j] = c
    r, cidx = linear_sum_assignment(C)
    cost = C[r, cidx].sum()
    if cost >= INF:
        return None
    plan = [(PROGRAM[i]["id"], slots[cidx[i]], rd(slots[cidx[i]], start_day)) for i in r]
    plan.sort(key=lambda x: x[1])
    return cost, plan


if __name__ == "__main__":
    for sd in (7, 8):
        for md in (2, 3, 4):
            res = solve(sd, maxdisp=md)
            if not res:
                print("start D%d maxdisp %d: infeasible" % (sd, md)); continue
            cost, plan = res
            moved = sum(1 for i, p in enumerate(plan) if PROGRAM[i]["id"] != p[0])
            print("start D%d maxdisp %d: cost %.0f, last offset %d, out of place %d" % (sd, md, cost, plan[-1][1], moved))
            if md == 3:
                print(" ".join("%s@D%d" % (p[0], p[2]) for p in plan))


# ---- order-keeping placement: each training day takes one of the next K sessions in printed order ----
PAIRS = {"1.2": "1.1", "6.2": "6.1", "12.3": "12.2"}  # a test day never runs before its partner
from functools import lru_cache


def solve_dp(start_day, K=3, empty_cost=25, jump_cost=10, swim_pen=6, d7_test_pen=4):
    n = len(PROGRAM)
    ids = [s["id"] for s in PROGRAM]
    need_off = [s["id"] in TESTS or s["id"] in LONG for s in PROGRAM]
    swim = [has_swim(s) for s in PROGRAM]
    slots = [t for t in range(0, 220) if rd(t, start_day) in TRAIN]
    idx = {sid: i for i, sid in enumerate(ids)}

    @lru_cache(maxsize=None)
    def best(si, i, mask):
        # si: slot index; i: lowest unplaced session; mask: placed sessions among i+1 .. i+K-1 (bit b = session i+1+b)
        if i >= n:
            return 0.0, ()
        if si >= len(slots) or si > n + 20:
            return 1e9, ()
        d = rd(slots[si], start_day)
        opts = []
        # leave the day empty (it becomes an extra rest day)
        c, p = best(si + 1, i, mask)
        opts.append((c + empty_cost, (None,) + p))
        for off in range(K):
            j = i + off
            if j >= n:
                break
            if off > 0 and (mask >> (off - 1)) & 1:
                continue
            if need_off[j] and d not in OFF:
                continue
            if ids[j] in PAIRS:
                q = idx[PAIRS[ids[j]]]
                placed_q = q < i or (q > i and q - i - 1 < K - 1 and (mask >> (q - i - 1)) & 1)
                if not placed_q:
                    continue
            # number of unplaced sessions j jumps over
            jumps = sum(1 for o in range(off) if o == 0 or not (mask >> (o - 1)) & 1)
            cost = jump_cost * jumps
            if swim[j] and d in (1, 2):
                cost += swim_pen
            if ids[j] in TESTS and d == 7:
                cost += d7_test_pen
            # new state
            if off == 0:
                ni, nm = i + 1, mask
                while ni < n and (nm & 1):
                    nm >>= 1
                    ni += 1
                nm = nm >> 1 if ni == i + 1 and False else nm
                # shift: after placing i, bits refer to i+1.. so rebuild relative to ni
                placed = {i + 1 + b for b in range(K - 1) if (mask >> b) & 1}
                ni = i + 1
                while ni in placed:
                    ni += 1
                nm = 0
                for pj in placed:
                    if pj > ni:
                        nm |= 1 << (pj - ni - 1)
            else:
                ni, nm = i, mask | (1 << (off - 1))
            c, p = best(si + 1, ni, nm)
            opts.append((c + cost, (j,) + p))
        return min(opts, key=lambda x: x[0])

    cost, seq = best(0, 0, 0)
    plan = []
    for si, j in enumerate(seq):
        if j is not None:
            plan.append((ids[j], slots[si], rd(slots[si], start_day)))
    return cost, plan


def describe(plan):
    out = []
    prev_c = None
    for sid, t, d in plan:
        out.append("%s@D%d" % (sid, d))
    return " ".join(out)
