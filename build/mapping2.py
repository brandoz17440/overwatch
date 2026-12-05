# Order-keeping placement of the 61 Overwatch sessions on the 2-2-2-4 roster (start on D8: the first full day off after nights).
# Hard: fitness-test pairs (1.1+1.2, 6.1+6.2, 12.2+12.3) run on D8+D9 of one cycle, after every session of earlier weeks.
# Hard: long sessions (printed main work 45 min or more) on D7-D9. Each training day takes one of the next K sessions in printed order.
import sys
from functools import lru_cache
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from program import PROGRAM
from mapping import TRAIN, OFF, LONG, has_swim, rd

PAIRS = {"1.1": "1.2", "6.1": "6.2", "12.2": "12.3"}
SECOND = set(PAIRS.values())
ids = [s["id"] for s in PROGRAM]
wk = [s["wk"] for s in PROGRAM]
n = len(PROGRAM)
idx = {s: i for i, s in enumerate(ids)}


def solve(start_day=8, K=4, empty_cost=25, jump_cost=10, swim_pen=3):
    slots = [t for t in range(0, 240) if rd(t, start_day) in TRAIN]

    @lru_cache(maxsize=None)
    def best(si, i, mask):
        if i >= n:
            return 0.0, ()
        if si >= len(slots) - 1 or si > n + 25:
            return 1e9, ()
        d = rd(slots[si], start_day)
        placed = {i + 1 + b for b in range(K) if (mask >> b) & 1}
        opts = []
        c, p = best(si + 1, i, mask)
        opts.append((c + empty_cost, (None,) + p))
        cand = [i] + [j for j in range(i + 1, min(n, i + K)) if j not in placed]
        for j in cand:
            sid = ids[j]
            if sid in SECOND:
                continue  # placed together with its partner
            unplaced_before = [x for x in range(i, j) if x not in placed]
            if sid in PAIRS:
                if d != 8 or rd(slots[si + 1], start_day) != 9 or slots[si + 1] != slots[si] + 1:
                    continue
                if any(wk[x] < wk[j] for x in unplaced_before):
                    continue
                j2 = idx[PAIRS[sid]]
                if j2 >= i + K + 1:
                    continue
                newp = set(placed) | {j, j2}
                step = 2
                cost = jump_cost * len(unplaced_before)
            else:
                if sid in LONG and d not in OFF:
                    continue
                newp = set(placed) | {j}
                step = 1
                cost = jump_cost * len(unplaced_before)
                if has_swim(PROGRAM[j]) and d in (1, 2):
                    cost += swim_pen
            ni = i
            while ni in newp:
                ni += 1
            nm = 0
            ok = True
            for x in newp:
                if x > ni:
                    if x - ni - 1 >= K:
                        ok = False
                        break
                    nm |= 1 << (x - ni - 1)
            if not ok:
                continue
            c, p = best(si + step, ni, nm)
            opts.append((c + cost, ((j,) if step == 1 else (j, idx[PAIRS[sid]])) + p))
        return min(opts, key=lambda x: x[0])

    cost, seq = best(0, 0, 0)
    plan = [(ids[j], slots[si], rd(slots[si], start_day)) for si, j in enumerate(seq) if j is not None]
    return cost, plan, slots


def show(plan, slots, start_day):
    by_t = {t: sid for sid, t, d in plan}
    last = max(by_t)
    out, cyc = [], []
    for t in range(0, last + 1):
        d = rd(t, start_day)
        if d == 1 and cyc:
            out.append(" ".join(cyc)); cyc = []
        cyc.append("D%d:%s" % (d, by_t.get(t, "rest" if d in (5, 6, 10) else "--")))
    out.append(" ".join(cyc))
    return "\n".join(out)


if __name__ == "__main__":
    for K in (3, 4):
        cost, plan, slots = solve(8, K=K)
        oop = sum(1 for i, p in enumerate(plan) if ids[i] != p[0])
        empties = sum(1 for t in slots if t <= plan[-1][1]) - len(plan)
        print("K%d cost %.0f days %d out-of-place %d empty %d" % (K, cost, plan[-1][1] + 1, oop, empties))
        print(show(plan, slots, 8))
