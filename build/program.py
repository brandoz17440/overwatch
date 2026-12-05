# Overwatch Fitness Force Element Program, transcribed from "01 - Overwatch Fitness Force Element Program.pdf".
# Every item keeps the printed line in "p". "t" is the line the app shows when it differs (approved fixes or kit swaps).
# "ed" notes an approved edit; "sw" marks a kit swap (user's call 6 Dec 2026: swap leg extension, leg curl,
# back extension and ball slams using dumbbells, squat rack, cable machine, bench, dip bars and pull-up bars only).

LEGEXT = "Cable leg extension (ankle strap)"
LEGCURL = "Standing cable leg curl (ankle strap)"
BACKEXT = "Prone back extension on the floor, no hyperextension"
CHOP = "Explosive cable chop, high to low"

# 1RM groups: printed names that are the same lift share one 1RM
KEYS = {
    "Dumbbell Bench Press": "Dumbbell Bench Press", "Dumbbell Flat Bench Press": "Dumbbell Bench Press",
    "Dumbbell Flat Bench": "Dumbbell Bench Press", "Dumbell Bench Press": "Dumbbell Bench Press",
    "Dumbbell Incline Bench Press": "Dumbbell Incline Bench Press",
    "Lateral Pull Down": "Lateral Pull Down",
    "Tricep Push Down / Dips": "Tricep Push Down", "Tricep Push Down": "Tricep Push Down", "Tricep Push Down/Dips": "Tricep Push Down",
    "Tricep Rope Pull Downs": "Tricep Push Down",
    "Standing Ez curl Biceps": "Standing EZ Curl", "Standing Ez Curls": "Standing EZ Curl", "Standing Ez Curl Biceps": "Standing EZ Curl",
    "Barbell Back Squat": "Barbell Back Squat",
    "Seated Dumbbell Shoulder Press": "Seated Dumbbell Shoulder Press",
    "Seated Leg Extension": LEGEXT,
    "Deadlift": "Deadlift", "Dead Lift": "Deadlift",
    "Machine Leg Press": "Leg Press", "45 Degree Leg Press": "Leg Press",
    "Bench Press": "Bench Press",
    "Standing Barbell Shoulder Press": "Standing Barbell Shoulder Press",
    "Close Grip Bench Press": "Close Grip Bench Press",
    "Seated Dumbbell Bicep Curl": "Seated Dumbbell Curl", "Seated Dumbbell Curl": "Seated Dumbbell Curl", "Seated Dumbbel Bicep Curl": "Seated Dumbbell Curl",
    "Standing Hammer Curls": "Hammer Curls", "Hammer Curls": "Hammer Curls",
    "Standing Reverse Curls": "Standing Reverse Curls",
    "Seated Row": "Seated Row", "Seated Cable Row": "Seated Row",
    "Standing Lateral Shoulder Raises": "Standing Lateral Shoulder Raises",
    "Standing Shoulder Shrugs": "Shrugs", "Standing Dumbell Shrugs": "Shrugs",
    "Ex Curl Bar Shoulder Front Raises": "EZ Curl Bar Shoulder Front Raises",
    "Skull Crushers": "Skull Crushers",
    "Walking Lunges": "Walking Lunges",
    "Bulgarian Split Squats": "Bulgarian Split Squats",
    "Hamstring Curls": LEGCURL, "Seated Leg Curl": LEGCURL,
    "Step Ups": "Step Ups",
    "Cable Torso Twists": "Cable Torso Twists",
    "Low Cable Cross Overs": "Low Cable Cross Overs",
    "Single Arm Bent Over Row": "Single Arm Bent Over Row",
    "Overhead Tricep Extensions": "Overhead Tricep Extensions",
    "Ball Slams": CHOP,
}
SWAPS = {"Seated Leg Extension": LEGEXT, "Hamstring Curls": LEGCURL, "Seated Leg Curl": LEGCURL,
         "Back Extension": BACKEXT, "Back Extensions": BACKEXT, "Ball Slams": CHOP}
SPELL = {"Ex Curl Bar": "EZ Curl Bar", "Dumbbel ": "Dumbbell ", "Dumbell ": "Dumbbell ", "Ez curl": "EZ curl", "Ez Curl": "EZ Curl"}


def spell(s):
    for a, b in SPELL.items():
        s = s.replace(a, b)
    return s


# ---- item builders ----
def cd(p, m, d=None, mins=None, hr=None):
    return {"p": p, "k": "cd", "m": m, "d": d, "min": mins, "hr": hr}


def iv(p, n, d, m, hr=None):
    return {"p": p, "k": "iv", "n": n, "d": d, "m": m, "hr": hr}


def lift(p, name, r, bw=False, each=False, kg=None, pc=None, note=None, t=None, ed=None):
    o = {"p": p, "k": "lift", "name": name, "r": r, "bw": bw, "each": each}
    if kg is not None:
        o["kg"] = kg
    if pc is not None:
        o["pc"] = pc
    if note:
        o["note"] = note
    if not bw and kg is None:
        o["x"] = KEYS[name]
    if name in SWAPS:
        o["sw"] = name
        o["name"] = SWAPS[name]
    else:
        o["name"] = spell(name)
    if t:
        o["t"] = t
    elif spell(p) != p:
        o["t"] = spell(p)
        o["ed"] = "Spelling fixed from the PDF."
    if ed:
        o["ed"] = ed
    return o


def hold(p, n, sec):
    return {"p": p, "k": "hold", "n": n, "sec": sec}


def mx(p, name, n, lim=None, kg=None):
    o = {"p": p, "k": "max", "name": name, "n": n}
    if lim:
        o["lim"] = lim
    if kg:
        o["kg"] = kg
    return o


def tt(p, d, m, hr=None):
    return {"p": p, "k": "tt", "d": d, "m": m, "hr": hr}


def beep(p):
    return {"p": p, "k": "beep"}


def emom(p, name, reps):
    return {"p": p, "k": "emom", "name": name, "reps": reps}


def note(p, t=None):
    o = {"p": p, "k": "note"}
    if t:
        o["t"] = t
    return o


def B(h, items, pc=None, t=None, ed=None):
    o = {"h": h, "items": items}
    if pc:
        o["pc"] = pc
    if t:
        o["t"] = t
    if ed:
        o["ed"] = ed
    return o


def S(sid, wk, blocks, fam, ed=None, label=None):
    o = {"id": sid, "wk": wk, "b": blocks, "fam": fam}
    if ed:
        o["ed"] = ed
    if label:
        o["label"] = label
    return o


BIKE10 = lambda: cd("10min Stationary Bike (50% Max HR)", "bike", mins=10, hr=50)
BIKE5CD = lambda: cd("5min Stationary Bike (40% Max HR)", "bike", mins=5, hr=40)
ARJ = lambda p: cd(p, "jogwalk", hr=40)
L10 = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
PYR = [15, 10, 5, 5, 10, 15]


def test_land(sid, wk, extra_end=False):
    return S(sid, wk, [
        B("Warm Up", [BIKE10()]),
        B("Strength (Max reps)", [mx("Push Ups TEST (2mins)", "Push Ups", 1, lim=120), mx("Sit Ups TEST", "Sit Ups", 1),
                                  mx("Chin Ups TEST", "Chin Ups", 1)]),
        B("Cardio", [beep("Beep test")]),
        B("Cool Down", [cd("1Km Recovery Walk (40% Max HR)", "walk", d=1000, hr=40)]),
    ], "test", ed=(["The PDF prints an empty bullet after the cool-down; nothing is missing."] if extra_end else None))


def test_run_swim(sid, wk, wu):
    return S(sid, wk, [
        B("Warm Up", [cd(wu, "jog", d=500, hr=50)]),
        B("Cardio", [tt("2.4km run TEST (80% Max HR)", 2400, "run", 80)]),
        B("Cardio", [tt("200m Swim TEST (80% Max HR)", 200, "swim", 80)]),
        B("Cool Down", [cd("Recovery Swim (30% Max HR)", "swim", hr=30)]),
    ], "test")


def rm_upper(sid, wk, extra=None, cool=None):
    items = [lift("1 x Dumbbell Bench Press", "Dumbbell Bench Press", [1]), lift("1 x Lateral Pull Down", "Lateral Pull Down", [1]),
             lift("1 x Tricep Push Down / Dips", "Tricep Push Down / Dips", [1]), lift("1 x Standing Ez curl Biceps", "Standing Ez curl Biceps", [1])]
    bl = [B("Warm Up", [BIKE10()]), B("Strength (90 - 100% 1 RM)", items, pc=[90, 100])]
    if extra:
        bl.append(extra)
    bl.append(B("Cool Down", [cool or cd("Recovery Walk (40% Max HR)", "walk", hr=40)]))
    return S(sid, wk, bl, "str", label="1RM")


def rm_lower(sid, wk, legpress=False):
    items = [lift("1 x Barbell Back Squat", "Barbell Back Squat", [1])]
    if legpress:
        items.append(lift("1 x 45 Degree Leg Press", "45 Degree Leg Press", [1]))
    items += [lift("1 x Seated Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", [1]),
              lift("1 x Seated Leg Extension", "Seated Leg Extension", [1])]
    return S(sid, wk, [B("Warm Up", [BIKE10()]), B("Strength (90 - 100% 1 RM)", items, pc=[90, 100]),
                       B("Cool Down", [cd("5mins Stationary Bike (40% Max HR)", "bike", mins=5, hr=40)])], "str", label="1RM")


def legs80(sid, wk):
    return S(sid, wk, [
        B("Warm Up", [BIKE10()]),
        B("Strength (80% 1RM)", [
            lift("5 x 5 Barbell Back Squat", "Barbell Back Squat", [5] * 5),
            lift("4 x 8 Deadlift", "Deadlift", [8] * 4),
            lift("4 x 8 Walking Lunges", "Walking Lunges", [8] * 4),
            lift("4 x 10 (each leg) Bulgarian Split Squats (Body Weight)", "Bulgarian Split Squats", [10] * 4, bw=True, each=True),
            lift("4 x 8 Hamstring Curls", "Hamstring Curls", [8] * 4, each=True),
            lift("4 x 10 Hanging Leg Raises", "Hanging Leg Raises", [10] * 4, bw=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str")


def upper75b(sid, wk, raises_sets):
    return S(sid, wk, [
        B("Warm Up", [cd("10min Treadmill Run (50% Max HR)", "run", mins=10, hr=50)]),
        B("Strength (75% 1RM)", [
            lift("3 x 10 Dumbbell Flat Bench Press", "Dumbbell Flat Bench Press", [10] * 3),
            lift("3 x 10 Dumbbell Incline Bench Press", "Dumbbell Incline Bench Press", [10] * 3),
            lift("3 x 10 Low Cable Cross Overs", "Low Cable Cross Overs", [10] * 3),
            lift("3 x 10 Lateral Pull Down", "Lateral Pull Down", [10] * 3),
            lift("3 x 10 Single Arm Bent Over Row", "Single Arm Bent Over Row", [10] * 3),
            lift("3 x 10 Seated Row", "Seated Row", [10] * 3),
            lift("3 x 10 Tricep Push Down", "Tricep Push Down", [10] * 3),
            lift(f"{raises_sets} x 10 Ex Curl Bar Shoulder Front Raises", "Ex Curl Bar Shoulder Front Raises", [10] * raises_sets),
        ], pc=[75, 75]),
        B("Cardio", [cd("1 x 400m Swim/Recovery (50% Max HR)", "swim", d=400, hr=50)]),
        B("Cool Down", [cd("10min Recovery Swim (50% Max HR)", "swim", mins=10, hr=50)]),
    ], "str")


def emom_block():
    return B("Strength 30 min Every Minute on the Minute (EMOM)", [
        emom("5 x Chin Ups / 10 x Sit Ups / 15 x Air Squats", "Chin Ups, Sit Ups, Air Squats",
             [["5 x Chin Ups", 5], ["10 x Sit Ups", 10], ["15 x Air Squats", 15]])])


def tri_cardio(sid, wk):
    return S(sid, wk, [
        B("Warm Up", [cd("10min Cross Trainer (50% Max HR)", "cross", mins=10, hr=50)]),
        B("Cardio (75% Max HR)", [cd("15min Cross Trainer", "cross", mins=15, hr=75), cd("15min Stationary Bike", "bike", mins=15, hr=75),
                                  cd("15min Row", "row", mins=15, hr=75)]),
        B("Cool Down", [cd("1km Recovery Walk (40% Max HR)", "walk", d=1000, hr=40)]),
    ], "cond")


def long_run(sid, wk, cool):
    return S(sid, wk, [
        B("Warm Up", [cd("500m Treadmill Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("8km Slow/Long Treadmill Run (75% Max HR)", "run", d=8000, hr=75)]),
        B("Cool Down", [cool]),
    ], "run")


def two_x_24(sid, wk):
    return S(sid, wk, [
        B("Warm Up", [cd("500m Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [iv("2 x 2.4km run (75% Max HR)", 2, 2400, "run", 75)]),
        B("Cool Down", [cd("500m Active Recovery Walk (30% Max HR)", "walk", d=500, hr=30)]),
    ], "run")


PROGRAM = [
    # ---------------- WEEK 1 ----------------
    test_land("1.1", 1),
    test_run_swim("1.2", 1, "500m Jog (50% Max HR)"),
    rm_upper("1.3", 1),
    rm_lower("1.4", 1),
    S("1.5", 1, [
        B("Warm Up", [cd("2.5km Track Jog (50% Max HR)", "jog", d=2500, hr=50)]),
        B("Cardio", [iv("5 x 400m Sprints (80% Max HR)", 5, 400, "sprint", 80)]),
        B("Cool Down", [cd("1km Recovery Walk (40% Max HR)", "walk", d=1000, hr=40)]),
    ], "run"),
    # ---------------- WEEK 2 ----------------
    S("2.1", 2, [
        B("Warm Up", [BIKE10()]),
        B("Strength (65-75% 1RM)", [
            lift("3 x 10-12 Dumbbell Flat Bench Press", "Dumbbell Flat Bench Press", [12] * 3, note="10-12"),
            lift("3 x 10-12 Dumbbell Incline Bench Press", "Dumbbell Incline Bench Press", [12] * 3, note="10-12"),
            lift("3 x 10-12 Lateral Pull Down", "Lateral Pull Down", [12] * 3, note="10-12"),
            lift("3 x 10-12 Seated Row", "Seated Row", [12] * 3, note="10-12"),
            lift("3 x 10-12 Standing Hammer Curls", "Standing Hammer Curls", [12] * 3, note="10-12"),
            lift("3 x 10-12 Standing Reverse Curls", "Standing Reverse Curls", [12] * 3, note="10-12"),
            lift("3 x 25 BFA Sit Ups (Body Weight)", "BFA Sit Ups", [25] * 3, bw=True),
        ], pc=[65, 75]),
        B("Cool Down", [cd("1Km Treadmill Run (40% Max HR)", "run", d=1000, hr=40)]),
    ], "str"),
    S("2.2", 2, [
        B("Warm Up", [cd("500m Rower (50% Max HR)", "row", d=500, hr=50)]),
        B("Strength (65-75% 1 RM)", [
            lift("3 x 10 Barbell Back Squat", "Barbell Back Squat", [10] * 3),
            lift("3 x 10 Deadlift", "Deadlift", [10] * 3),
            lift("3 x 10 Seated Leg Extension", "Seated Leg Extension", [10] * 3),
            lift("3 x 10 Seated Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", [10] * 3),
            lift("3 x 10 Standing Lateral Shoulder Raises", "Standing Lateral Shoulder Raises", [10] * 3),
            lift("3 x 10 Standing Shoulder Shrugs", "Standing Shoulder Shrugs", [10] * 3),
            hold("3 x 45sec Prone Plank Hold (Body Weight)", 3, 45),
        ], pc=[65, 75]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("2.3", 2, [
        B("Warm Up", [cd("10min Treadmill (50% Max HR)", "treadmill", mins=10, hr=50)]),
        B("Strength (65-75% 1RM)", [
            lift("3 x 25 Push Ups (Body Weight)", "Push Ups", [25] * 3, bw=True),
            lift("3 x 10 Over Grasp Chin Ups (Body Weight)", "Over Grasp Chin Ups", [10] * 3, bw=True),
            lift("3 x 10 Dumbbell Flat Bench", "Dumbbell Flat Bench", [10] * 3),
            lift("3 x 10 Lateral Pull Down", "Lateral Pull Down", [10] * 3),
            lift("3 x 10 Seated Dumbbell Curl", "Seated Dumbbell Curl", [10] * 3),
            lift("3 x 10 Tricep Rope Pull Downs", "Tricep Rope Pull Downs", [10] * 3),
            lift("3 x 10 Hanging Leg Raises (Body Weight)", "Hanging Leg Raises", [10] * 3, bw=True),
        ], pc=[65, 75]),
        B("Cool Down", [cd("1Km Treadmill Run (40% Max HR)", "run", d=1000, hr=40)]),
    ], "str"),
    S("2.4", 2, [
        B("Warm Up", [cd("10min Cross Trainer (50% Max HR)", "cross", mins=10, hr=50)]),
        B("Cardio", [cd("35min or 6km Treadmill Run (75% Max HR)", "run", d=6000, mins=35, hr=75)]),
        B("Cool Down", [cd("1Km Recovery Walk (40% Max HR)", "walk", d=1000, hr=40)]),
    ], "run"),
    S("2.5", 2, [
        B("Warm Up", [cd("10min Cross Trainer (50% Max HR)", "cross", mins=10, hr=50)]),
        B("Strength (75% 1RM)", [
            lift("3 x 10 Dumbbell Flat Bench Press", "Dumbbell Flat Bench Press", [10] * 3),
            lift("3 x 10 Dumbbell Incline Bench Press", "Dumbbell Incline Bench Press", [10] * 3),
            lift("3 x 10 Lateral Pull Down", "Lateral Pull Down", [10] * 3),
            lift("3 x 10 Seated Row", "Seated Row", [10] * 3),
            lift("3 x 10 Seated Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", [10] * 3),
            lift("5 x 10 Ex Curl Bar Shoulder Front Raises", "Ex Curl Bar Shoulder Front Raises", [10] * 5),
        ], pc=[75, 75]),
        B("Cardio", [cd("1 x 400m Swim/Recovery (50% Max HR)", "swim", d=400, hr=50)]),
        B("Cool Down", [cd("10min Recovery Swim (20% Max HR)", "swim", mins=10, hr=20)]),
    ], "str"),
    # ---------------- WEEK 3 ----------------
    S("3.1", 3, [
        B("Warm Up", [cd("500m Treadmill Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("5km Treadmill Run (75% Max HR)", "run", d=5000, hr=75)]),
        B("Cool Down", [ARJ("Active Recovery Jog (2min Jog, 2 Min Fast Walk) (40% Max HR)")]),
    ], "run"),
    legs80("3.2", 3),
    S("3.3", 3, [
        B("Warm Up", [BIKE10()]),
        B("Strength (805% 1RM)", [
            lift("5 x 5 Bench Press", "Bench Press", [5] * 5),
            lift("4 x 8 Standing Barbell Shoulder Press", "Standing Barbell Shoulder Press", [8] * 4),
            lift("4 x 8 Close Grip Bench Press", "Close Grip Bench Press", [8] * 4),
            lift("4 x 10 Pull Ups (Body Weight)", "Pull Ups", [10] * 4, bw=True),
            lift("4 x 8 Seated Dumbbell Bicep Curl", "Seated Dumbbell Bicep Curl", [8] * 4),
            hold("3 x 45sec Prone Hold (Body Weight)", 3, 45),
        ], pc=[80, 80], t="Strength (80% 1RM)", ed="The PDF prints 805%. Read as 80%, as in the other Week 3 strength sessions."),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("3.5", 3, [
        B("Warm Up", [cd("10min Treadmill Run (50% Max HR)", "run", mins=10, hr=50)]),
        B("Strength (80% 1RM)", [
            lift("4 x 8 Dumbbell Flat Bench", "Dumbbell Flat Bench", [8] * 4),
            lift("4 x 10 Skull Crushers", "Skull Crushers", [10] * 4),
            lift("4 x 8 Seated Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", [8] * 4),
            lift("4 x 8 Lateral Pull Down", "Lateral Pull Down", [8] * 4),
            lift("4 x 8 Seated Cable Row", "Seated Cable Row", [8] * 4),
            lift("3 x 20 Decline Sit Ups", "Decline Sit Ups", [20] * 3, bw=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("3.6", 3, [
        B("Warm Up", [cd("10min Treadmill Walk (30% Max HR)", "walk", mins=10, hr=30)]),
        B("Strength (80% 1RM)", [
            lift("5 x 5 Machine Leg Press", "Machine Leg Press", [5] * 5),
            lift("4 x 8 Seated Leg Extension", "Seated Leg Extension", [8] * 4),
            lift("4 x 8 Dead Lift", "Dead Lift", [8] * 4),
            lift("4 x 10 (Each Leg) Step Ups (Body Weight)", "Step Ups", [10] * 4, bw=True, each=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    # ---------------- WEEK 4 ----------------
    S("4.1", 4, [
        B("Warm Up", [cd("500m Track Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("2km Track Run (75% Max HR)", "run", d=2000, hr=75), iv("5 x 400m Sprints (80% Max HR)", 5, 400, "sprint", 80),
                     iv("5 x 200m Sprints (80% Max HR)", 5, 200, "sprint", 80), iv("5 x 100m Sprints (80% Max HR)", 5, 100, "sprint", 80)]),
        B("Cool Down", [cd("1km Active Recovery Walk (30% Max HR)", "walk", d=1000, hr=30)]),
    ], "run"),
    S("4.2", 4, [
        B("Warm Up", [cd("10min Treadmill (50% Max HR)", "treadmill", mins=10, hr=50)]),
        B("Strength (75% 1RM)", [
            lift("3 x 10 Dumbbell Flat Bench Press", "Dumbbell Flat Bench Press", [10] * 3),
            lift("3 x 10 Dumbbell Incline Bench Press", "Dumbbell Incline Bench Press", [10] * 3),
            lift("3 x 10 Lateral Pull Down", "Lateral Pull Down", [10] * 3),
            lift("3 x 10 Seated Row", "Seated Row", [10] * 3),
            lift("3 x 10 Tricep Push Down", "Tricep Push Down", [10] * 3),
            lift("Ex Curl Bar Shoulder Front Raises", "Ex Curl Bar Shoulder Front Raises", [10] * 5,
                 t="5 x 10 EZ Curl Bar Shoulder Front Raises", ed="The PDF gives no sets or reps here. 5 x 10 as in Sessions 2.5 and 8.2."),
        ], pc=[75, 75]),
        B("Cardio", [cd("400m Swim / Recovery (50% Max HR)", "swim", d=400, hr=50)]),
        B("Cool Down", [cd("200m Recovery Swim (40% Max HR)", "swim", d=200, hr=40)]),
    ], "str"),
    S("4.3", 4, [
        B("Warm Up", [cd("500m Treadmill Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("6km Treadmill Run (75% Max HR)", "run", d=6000, hr=75)]),
        B("Strength", [lift("3 x 10 Cable Torso Twists (65% 1 RM)", "Cable Torso Twists", [10] * 3, pc=[65, 65]),
                       dict(lift("3 x 10 Back Extension (Body Weight)", "Back Extension", [10] * 3, bw=True))]),
        B("Cool Down", [ARJ("Active Recovery Jog (2min Jog, 2 Min Fast Walk)(40% Max HR)")]),
    ], "run"),
    S("4.4", 4, [
        B("Warm Up", [cd("10min Treadmill Walk (30% Max HR)", "walk", mins=10, hr=30)]),
        B("Strength (65% 1RM)", [
            lift("5 x 20 Machine Leg Press", "Machine Leg Press", [20] * 5),
            lift("5 x 20 Seated Leg Extension", "Seated Leg Extension", [20] * 5),
            lift("5 x 20 Dead Lift", "Dead Lift", [20] * 5),
            lift("5 x 10 (Each Leg) Bulgarian Split Squats", "Bulgarian Split Squats", [10] * 5, each=True),
        ], pc=[65, 65]),
        B("Cool Down", [cd("5min Treadmill Walk (30% Max HR)", "walk", mins=5, hr=30)]),
    ], "str"),
    S("4.5", 4, [
        B("Warm Up", [cd("5min Cross Trainer (50% Max HR)", "cross", mins=5, hr=50)]),
        B("Strength (90% 1RM)", [
            mx("2 x Max Reps – Push Ups (10kg weight)", "Push Ups (10kg)", 2, kg=10),
            mx("2 x Max Reps – Push Ups (Body Weight)", "Push Ups", 2),
            mx("2 x Max Reps – Overgrasp Chins (Body Weight)", "Overgrasp Chins", 2),
            hold("3 x 1min – Prone Hold (Body Weight)", 3, 60),
        ]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    # ---------------- WEEK 5 ----------------
    S("5.1", 5, [
        B("Warm Up", [cd("500m Treadmill Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("7km Treadmill Run (75% Max HR)", "run", d=7000, hr=75)]),
        B("Cool Down", [ARJ("Active Recovery Jog (2min Jog, 2 Min Fast Walk) (40% Max HR)")]),
    ], "run"),
    S("5.2", 5, [
        B("Warm Up", [note("Shoulder Rotations")]),
        B("Cardio (Circuit – Complete swim leg then body weight exercises in ascending order eg. 100m Swim, 1 x push up, 1 x crunch, 1 x squat, 100m Swim 2 x push up, 2 x crunches, 2 x squats etc.)", [
            iv("10 x 100m Swim Intervals", 10, 100, "swim"),
            lift("1, 2, 3, 4, 5, 6, 7, 8, 9, 10 – Push Ups/Crunches/Squats", "Push Ups/Crunches/Squats", list(range(1, 11)), bw=True),
        ]),
        B("Cool Down", [cd("200m Recovery Swim (40% Max HR)", "swim", d=200, hr=40)]),
    ], "swim"),
    S("5.3", 5, [
        B("Warm Up", [cd("10min Treadmill Walk (40% Max HR)", "walk", mins=10, hr=40)]),
        B("Strength (75 % -80% 1RM)", [
            lift("15, 10, 5, 5, 10, 15 – Machine Leg Press", "Machine Leg Press", PYR),
            lift("15, 10, 5, 5, 10, 15 – Dead Lift", "Dead Lift", PYR),
            lift("15, 10, 5, 5, 10, 15 – Seated Leg Extension", "Seated Leg Extension", PYR),
            lift("4 x 25 Sit Up / Crunches (Body Weight)", "Sit Up / Crunches", [25] * 4, bw=True),
        ], pc=[75, 80]),
        B("Cardio", [lift("5 x 10 Burpees (Body Weight)", "Burpees", [10] * 5, bw=True)]),
        B("Cool Down", [cd("10min Treadmill Walk (30% Max HR)", "walk", mins=10, hr=30)]),
    ], "str"),
    S("5.4", 5, [
        B("Warm Up", [BIKE10()]),
        B("Strength (75% - 80% 1RM)", [
            lift("15, 10, 5, 5, 10, 15 – Bench Press", "Bench Press", PYR),
            lift("15, 10, 5, 5, 10, 15 – Standing Barbell Shoulder Press", "Standing Barbell Shoulder Press", PYR),
            lift("15, 10, 5, 5, 10, 15 – Close Grip Bench Press", "Close Grip Bench Press", PYR),
            lift("4 x 10 Pull Ups (Body Weight)", "Pull Ups", [10] * 4, bw=True),
            lift("15, 10, 5, 5, 10, 15 – Seated Dumbbel Bicep Curl", "Seated Dumbbel Bicep Curl", PYR),
            hold("3 x 1min Prone Hold", 3, 60),
        ], pc=[75, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    tri_cardio("5.5", 5),
    # ---------------- WEEK 6 ----------------
    test_land("6.1", 6),
    test_run_swim("6.2", 6, "500m Jog (50% Max HR)"),
    S("6.1b", 6, [
        B("Warm Up", [cd("500m Treadmill Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio (75% Max HR)", [cd("6km Treadmill Run", "run", d=6000, hr=75)]),
        B("Cool Down", [ARJ("Active Recovery Jog (2min Jog, 2 Min Fast Walk)(40% Max HR)")]),
    ], "run", ed=["The PDF labels this session 6.1 a second time, after 6.2. Kept as its own session in printed order, shown as 6.1b."]),
    rm_upper("6.3", 6),
    rm_lower("6.4", 6, legpress=True),
    S("6.5", 6, [
        B("Warm Up", [note("Shoulder Rotations")]),
        B("Cardio", [cd("500m Swim / Recovery", "swim", d=500)]),
        B("Cool Down", [cd("10min Recovery Swim (20% Max HR)", "swim", mins=10, hr=20)]),
    ], "swim"),
    # ---------------- WEEK 7 ----------------
    S("7.1", 7, [
        B("Warm Up", [cd("500m Track Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("2km Track Run (75% Max HR)", "run", d=2000, hr=75), iv("2 x 400m Sprints (80% Max HR)", 2, 400, "sprint", 80),
                     iv("2 x 200m Sprints (80% Max HR)", 2, 200, "sprint", 80), iv("2 x 100m Sprints (80% Max HR)", 2, 100, "sprint", 80)]),
        B("Cool Down", [cd("1km Active Recovery Walk (30% Max HR)", "walk", d=1000, hr=30)]),
    ], "run"),
    legs80("7.2", 7),
    S("7.3", 7, [
        B("Warm Up", [BIKE10()]),
        B("Strength (80% 1RM)", [
            lift("5 x 5 Dumbbell Flat Bench", "Dumbbell Flat Bench", [5] * 5),
            lift("4 x 10 Skull Crushers", "Skull Crushers", [10] * 4),
            lift("4 x 8 Seated Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", [8] * 4),
            lift("4 x 8 Lateral Pull Down", "Lateral Pull Down", [8] * 4),
            lift("4 x 8 Seated Cable Row", "Seated Cable Row", [8] * 4),
            lift("3 x 20 Decline Sit Ups", "Decline Sit Ups", [20] * 3, bw=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
        B("", [iv("6 x 200m Sprints", 6, 200, "sprint")], t="Finisher",
          ed="The PDF prints 6 x 200m sprints under the cool-down, then a second cool-down. Kept in printed order as a finisher."),
        B("Cool Down", [cd("1km Active Jog Recovery", "jog", d=1000)]),
    ], "str"),
    S("7.4", 7, [
        B("Warm Up", [cd("10min Treadmill Run (50% Max HR)", "run", mins=10, hr=50)]),
        B("Strength (80% 1RM)", [
            lift("4 x 8 Dumbbell Flat Bench", "Dumbbell Flat Bench", [8] * 4),
            lift("4 x 10 Skull Crushers", "Skull Crushers", [10] * 4),
            lift("4 x 8 Seated Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", [8] * 4),
            lift("4 x 10 Standing Dumbell Shrugs", "Standing Dumbell Shrugs", [10] * 4),
            lift("4 x 8 Lateral Pull Down", "Lateral Pull Down", [8] * 4),
            lift("4 x 8 Seated Cable Row", "Seated Cable Row", [8] * 4),
            lift("3 x 20 Decline Sit Ups", "Decline Sit Ups", [20] * 3, bw=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("7.5", 7, [
        B("Warm Up", [cd("10min Treadmill Walk (30% Max HR)", "walk", mins=10, hr=30)]),
        B("Strength (80% 1RM)", [
            lift("5 x 5 Machine Leg Press", "Machine Leg Press", [5] * 5),
            lift("4 x 8 Seated Leg Extension", "Seated Leg Extension", [8] * 4),
            lift("4 x 8 Seated Leg Curl", "Seated Leg Curl", [8] * 4, each=True),
            lift("4 x 10 (each leg) Step Ups (65% 1 RM)", "Step Ups", [10] * 4, each=True, pc=[65, 65]),
            lift("3 x 10 Cable Torso Twists", "Cable Torso Twists", [10] * 3),
            lift("3 x 10 Back Extensions (Body Weight)", "Back Extensions", [10] * 3, bw=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    # ---------------- WEEK 8 ----------------
    long_run("8.1", 8, ARJ("Active Recovery Jog (2min Jog, 2 Min Fast Walk) (40% Max HR)")),
    upper75b("8.2", 8, 5),
    S("8.3", 8, [
        B("Warm Up", [cd("10min Cross Trainer (30% Max HR)", "cross", mins=10, hr=30)]),
        B("Strength (75% 1RM)", [
            lift("3 x 10 Machine Leg Press", "Machine Leg Press", [10] * 3),
            lift("4 x 8 Seated Leg Extension", "Seated Leg Extension", [8] * 4),
            lift("4 x 10 (Each Leg) Walking Lunges", "Walking Lunges", [10] * 4, each=True),
        ], pc=[75, 75]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("8.4", 8, [
        B("Warm Up", [cd("10min Row (50% Max HR)", "row", mins=10, hr=50)]),
        B("Strength (75% 1RM)", [
            lift("3 x 10 Hammer Curls", "Hammer Curls", [10] * 3),
            lift("3 x 10 Standing Ez Curls", "Standing Ez Curls", [10] * 3),
            lift("4 x 15 Tricep Dips (Body Weight)", "Tricep Dips", [15] * 4, bw=True),
            lift("3 x 10 Overhead Tricep Extensions", "Overhead Tricep Extensions", [10] * 3),
        ], pc=[75, 75]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("8.5", 8, [
        B("Warm Up", [cd("Stationary Bike (30% Max HR)", "bike", hr=30)]),
        B("Strength", [lift("3 x 10 Cable Torso Twists (65% 1 RM)", "Cable Torso Twists", [10] * 3, pc=[65, 65]),
                       lift("3 x 10 Back Extension (Body Weight)", "Back Extension", [10] * 3, bw=True),
                       hold("3 x 1min Prone Hold (Body Weight)", 3, 60)]),
        B("Cool Down", [cd("Full Body Stretch – 1hr (Body Weight)", "stretch", mins=60)]),
    ], "cond"),
    # ---------------- WEEK 9 ----------------
    two_x_24("9.1", 9),
    S("9.2", 9, [
        B("Warm Up", [cd("500m Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [cd("5km run (75% Max HR)", "run", d=5000, hr=75)]),
        emom_block(),
        B("Cool Down", [cd("500m Active Recovery Walk (30% Max HR)", "walk", d=500, hr=30)]),
    ], "run"),
    S("9.3", 9, [
        B("Warm Up", [BIKE10()]),
        B("Strength (75% - 80% 1RM)", [
            lift("15, 10, 5, 5, 10, 15 – Dumbell Bench Press", "Dumbell Bench Press", PYR),
            lift("15, 10, 5, 5, 10, 15 – Lateral Pull Down", "Lateral Pull Down", PYR),
            lift("15, 10, 5, 5, 10, 15 – Tricep Push Down/Dips", "Tricep Push Down/Dips", PYR),
            lift("15, 10, 5, 5, 10, 15 – Standing Ez Curl Biceps", "Standing Ez Curl Biceps", PYR),
        ], pc=[75, 80]),
        B("Cool Down", [cd("10min Stationary Bike (40% Max HR)", "bike", mins=10, hr=40)]),
    ], "str"),
    S("9.4", 9, [
        B("Warm Up", [cd("500m Track Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio (80% Max HR)", [iv("4 x 800m Sprints", 4, 800, "sprint", 80)]),
        B("Cool Down", [cd("1km Active Recovery Walk (30% Max HR)", "walk", d=1000, hr=30)]),
    ], "run"),
    S("9.5", 9, [
        B("Warm Up", [BIKE10()]),
        B("Strength (80% 1RM)(2RIR)", [
            lift("15, 10, 5, 5, 10, 15 – Walking Lunges", "Walking Lunges", PYR),
            lift("15, 10, 5, 5, 10, 15 – Bulgarian Split Squats (Body Weight)", "Bulgarian Split Squats", PYR, bw=True),
            lift("15, 10, 5, 5, 10, 15 – Hanging Leg Raises", "Hanging Leg Raises", PYR, bw=True),
        ], pc=[80, 80]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    # ---------------- WEEK 10 ----------------
    long_run("10.1", 10, cd("10min Active Recovery Walk", "walk", mins=10)),
    S("10.2", 10, [
        B("Warm Up", [BIKE10()]),
        B("Strength (75% 1RM)", [
            lift("10,9,8,7,6,5,4,3,2,1 Standing Barbell Shoulder Press", "Standing Barbell Shoulder Press", L10),
            lift("10,9,8,7,6,5,4,3,2,1 Dead Lift", "Dead Lift", L10),
            lift("10,9,8,7,6,5,4,3,2,1 Air Squats (20kg Plate)", "Air Squats (20kg Plate)", L10, kg=20),
            lift("10,9,8,7,6,5,4,3,2,1 Ball Slams (10kg Ball)", "Ball Slams", L10),
            lift("10,9,8,7,6,5,4,3,2,1 Over Grasp Chin Ups (Body Weight)", "Over Grasp Chin Ups", L10, bw=True),
            lift("10,9,8,7,6,5,4,3,2,1 Hanging Leg Raises (Body Weight)", "Hanging Leg Raises", L10, bw=True),
        ], pc=[75, 75]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    tri_cardio("10.3", 10),
    S("10.4", 10, [
        B("Warm Up", [BIKE10()]),
        B("Strength (75% 1 RM)", [
            lift("3 x 10 Barbell Back Squat", "Barbell Back Squat", [10] * 3),
            lift("3 x 10 Walking Lunges", "Walking Lunges", [10] * 3),
            lift("3 x 10 (each leg) Bulgarian Split Squats", "Bulgarian Split Squats", [10] * 3, each=True),
            lift("3 x 10 Hamstring Curls", "Hamstring Curls", [10] * 3, each=True),
        ], pc=[75, 75]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    upper75b("10.5", 10, 3),
    # ---------------- WEEK 11 ----------------
    two_x_24("11.1", 11),
    S("11.2", 11, [
        B("Warm Up", [cd("5min Cross Trainer (50% Max HR)", "cross", mins=5, hr=50)]),
        B("Strength (90% 1RM)", [
            mx("2 x Max Reps – Push Ups (10kg weight)", "Push Ups (10kg)", 2, kg=10),
            mx("2 x Max Reps – Push Ups (Body Weight)", "Push Ups", 2),
            mx("2 x Max Reps – Overgrasp Chins (Body Weight)", "Overgrasp Chins", 2),
            hold("3 x 1min – Prone Hold (Body Weight)", 3, 60),
        ]),
        B("Cardio Ladder Circuit eg. 10 Burpees, 10 Get Ups, 9 Burpees, 9 Get Ups, etc.", [
            lift("10,9,8,7,6,5,4,3,2,1 Burpee / Get Ups (Body Weight)", "Burpee / Get Ups", L10, bw=True)]),
        B("Cool Down", [BIKE5CD()]),
    ], "str"),
    S("11.3", 11, [
        B("Warm Up", [cd("500m Track Jog (50% Max HR)", "jog", d=500, hr=50)]),
        B("Cardio", [
            cd("2km Track Run (75% Max HR)", "run", d=2000, hr=75),
            iv("2 x 600m Sprint (80% Max HR)", 2, 600, "sprint", 80), lift("20 x Air Squats", "Air Squats", [20], bw=True),
            iv("2 x 400m Sprints (80% Max HR)", 2, 400, "sprint", 80), lift("20 x Air Squats", "Air Squats", [20], bw=True),
            iv("2 x 200m Sprints (80% Max HR)", 2, 200, "sprint", 80), lift("20 x Air Squats", "Air Squats", [20], bw=True),
            iv("2 x 100m Sprints (80% Max HR)", 2, 100, "sprint", 80), lift("20 x Air Squats", "Air Squats", [20], bw=True),
        ]),
        B("Cool Down", [cd("1km Active Recovery Walk (30% Max HR)", "walk", d=1000, hr=30)]),
    ], "run"),
    S("11.4", 11, [
        B("Warm Up", [cd("500m Jog (50% Max HR)", "jog", d=500, hr=50)]),
        emom_block(),
        B("Cardio", [cd("500m Swim / Recovery (40% Max HR)", "swim", d=500, hr=40)]),
        B("Cool Down", [cd("10min Recovery Swim (20% Max HR)", "swim", mins=10, hr=20)]),
    ], "cond"),
    # ---------------- WEEK 12 ----------------
    S("12.1", 12, [
        B("Warm Up", [cd("10min Treadmill Walk (40% Max HR)", "walk", mins=10, hr=40)]),
        B("Cardio", [cd("5km Treadmill Jog (50% Max HR)", "jog", d=5000, hr=50)]),
        B("Cool Down", [cd("10min Recovery Walk (30% Max HR)", "walk", mins=10, hr=30)]),
    ], "run"),
    test_land("12.2", 12, extra_end=True),
    test_run_swim("12.3", 12, "500m Track Jog (50% Max HR)"),
    S("12.4", 12, [
        B("Warm Up", [note("Shoulder Rotations")]),
        B("Cardio (30% Max HR)", [iv("2 x 100m Freestyle Swim / Recovery", 2, 100, "swim", 30),
                                  iv("2 x 200m Breast Stroke Swim / Recovery", 2, 200, "swim", 30),
                                  iv("2 x 200m Kick Board Swim / Recovery", 2, 200, "swim", 30)]),
        B("Cool Down", [cd("5min Recovery Swim (30% Max HR)", "swim", mins=5, hr=30)]),
    ], "swim"),
    rm_upper("12.6", 12, extra=B("Cardio", [cd("10min Treadmill Run (50% Max HR)", "run", mins=10, hr=50)]),
             cool=cd("1km Recovery Walk (40% Max HR)", "walk", d=1000, hr=40)),
    rm_lower("12.7", 12),
]

# Program rest days, as printed (the roster's rest days replace them)
PDF_REST = {
    "1.6": "Rest Day or Stretching", "1.7": "Rest Day or Stretching", "2.6": "Rest Day", "2.7": "Rest Day",
    "3.4": "Rest Day or Recovery Swim", "3.7": "Rest Day or Stretching", "4.6": "Rest Day or Stretching", "4.7": "Rest Day",
    "5.6": "Rest Day or Stretching", "5.7": "Rest Day", "6.6": "Rest Day or Stretching", "6.7": "Rest Day",
    "7.6": "Rest Day", "7.7": "Rest Day", "8.6": "Rest for Stretching", "8.7": "Rest Day", "9.6": "Rest Day or Stretching",
    "9.7": "Rest Day", "10.6": "Rest Day or Stretching", "10.7": "Rest Day", "11.5": "Rest Day", "11.6": "Rest Day",
    "11.7": "Rest Day", "12.5": "Rest Day or Stretching",
}

# swap the item names for back extension, which the builder above keyed by printed name
for s in PROGRAM:
    for b in s["b"]:
        for it in b["items"]:
            if it.get("k") == "lift" and it.get("sw"):
                it["swf"] = it["sw"]  # printed name the swap stands in for

if __name__ == "__main__":
    assert len(PROGRAM) == 61, len(PROGRAM)
    ids = [s["id"] for s in PROGRAM]
    assert len(set(ids)) == 61
    print("sessions:", len(PROGRAM))
