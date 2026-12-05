# Compare every printed line kept in program.py ("p", block "h") with the PDF text, session by session.
import re, sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from program import PROGRAM, PDF_REST
# usage: pdftotext -layout "01 - Overwatch Fitness Force Element Program.pdf" overwatch.txt; python3 verify.py overwatch.txt
txt = open(sys.argv[1], encoding="utf-8").read()
norm = lambda s: re.sub(r"\s+", " ", s.replace("–", "-").replace("•", "").strip())
lines = [norm(l) for l in txt.splitlines()]
lines = [l for l in lines if l and not re.fullmatch(r"\d+", l)]
# split into sessions
sess, cur = [], None
for l in lines:
    m = re.match(r"^SESSION (\d+\.\d+)$", l)
    if m:
        cur = [m.group(1), []]; sess.append(cur); continue
    if re.match(r"^WEEK \d+$", l) or l == "FORCE ELEMENT":
        continue
    if cur: cur[1].append(l)
print("PDF sessions:", len(sess))
# map our sessions onto the PDF ones in order, skipping rest days
ours = {s["id"]: s for s in PROGRAM}
pdf_train = [s for s in sess if not re.match(r"^(Rest|Rest Day)", s[1][0])]
pdf_rest = [s for s in sess if re.match(r"^(Rest|Rest Day)", s[1][0])]
print("PDF training sessions:", len(pdf_train), "rest:", len(pdf_rest))
ids = [s["id"] for s in PROGRAM]
problems = 0
for (pid, body), sid in zip(pdf_train, ids):
    s = ours[sid]
    want = []
    for b in s["b"]:
        if b["h"]:
            want.append(norm(b["h"]))
        for it in b["items"]:
            if it["k"] == "emom":
                want += [norm(r[0]) for r in it["reps"]]
            else:
                want.append(norm(it["p"]))
    got = []
    for x in body:  # rejoin a block heading the PDF wraps over two lines
        if got and got[-1].startswith("Cardio (Circuit") and not got[-1].endswith(")"):
            got[-1] += " " + x
        else:
            got.append(x)
    expect_id = sid.replace("b", "")
    if pid != expect_id:
        print("ID MISMATCH", pid, sid); problems += 1
    if want != got:
        problems += 1
        print("== DIFF", sid)
        for i in range(max(len(want), len(got))):
            a = want[i] if i < len(want) else "<none>"; g = got[i] if i < len(got) else "<none>"
            if a != g: print("   ours:", a, "\n   pdf: ", g)
for pid, body in pdf_rest:
    if norm(PDF_REST.get(pid, "")) != norm(" ".join(body)):
        print("REST DIFF", pid, PDF_REST.get(pid), "|", body); problems += 1
print("problems:", problems)
