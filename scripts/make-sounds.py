"""Synthesises the game's sound effects, so there are no licences to track. Run: python3 scripts/make-sounds.py"""
import math, random, struct, wave, os
R = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
random.seed(7)

def save(name, secs, f, peak):
    s = [f(i / R) for i in range(int(R * secs))]
    n = len(s); fade = int(R * 0.01)
    for i in range(fade): s[n - 1 - i] *= i / fade
    m = max(map(abs, s)) or 1
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes(b''.join(struct.pack('<h', int(x / m * peak * 32767)) for x in s))

def tone(t, f, d): return math.sin(2 * math.pi * f * t) * math.exp(-t * d)

def bounce(t):  # rubber mat: pitch dips, then springs up
    ph = 2 * math.pi * (150 * t + 420 * t * t)
    return (math.sin(ph) + .35 * math.sin(2 * ph)) * math.exp(-9 * t) + .5 * tone(t, 70, 30)
def wood(t): return tone(t, 410, 45) + .6 * tone(t, 1030, 70) + .3 * random.uniform(-1, 1) * math.exp(-t * 220)
def star(t): return sum(a * tone(t, 1318 * k, d) for k, a, d in [(1, 1, 7), (2.76, .45, 12), (5.4, .2, 22)])
def miss(t): return tone(t, 95 - 40 * t, 14) + .25 * random.uniform(-1, 1) * math.exp(-t * 60)
def clank(t):  # bowling ball on wood: a deep, heavy thud with a short hard knock on top
    return tone(t, 74, 13) + .6 * tone(t, 148, 24) + .4 * tone(t, 410, 70) + .2 * tone(t, 930, 120) + .3 * random.uniform(-1, 1) * math.exp(-t * 160)
def tick(t):  # glass marble or domino: a tiny bright click
    return tone(t, 1850, 130) + .5 * tone(t, 3300, 190) + .2 * random.uniform(-1, 1) * math.exp(-t * 500)
def click(t):  # a big push button: down, and the catch behind it
    late = t - .045
    return tone(t, 620, 70) + .5 * tone(t, 190, 45) + .25 * random.uniform(-1, 1) * math.exp(-t * 300) + (.7 * tone(late, 980, 90) if late > 0 else 0)
def whoosh(t):  # a teleport: a soft tone that slides up, with air around it
    e = math.sin(math.pi * min(1, t / .34)) ** 2
    return e * (math.sin(2 * math.pi * (240 * t + 1100 * t * t)) + .4 * math.sin(2 * math.pi * (480 * t + 2200 * t * t)) + .25 * random.uniform(-1, 1))
dice = random.Random(5)
SHARDS = [(dice.uniform(0, .36) ** 1.3, dice.uniform(2300, 6800), dice.uniform(.2, .8)) for _ in range(26)]
def smash(t):  # glass: a sharp crack, then many small pieces
    return .9 * random.uniform(-1, 1) * math.exp(-t * 55) + sum(a * tone(t - at, f, 38) for at, f, a in SHARDS if t > at)
def pop(t):  # a twin: a small bubble that goes up
    return math.sin(2 * math.pi * (420 * t + 2600 * t * t)) * math.exp(-t * 26)
def flip(t):  # gravity turns over: a deep slide up with a slow wobble
    e = math.sin(math.pi * min(1, t / .7)) ** 1.5
    return e * (math.sin(2 * math.pi * (90 * t + 260 * t * t)) * (1 + .4 * math.sin(2 * math.pi * 9 * t)) + .3 * math.sin(2 * math.pi * (180 * t + 520 * t * t)))
def corn(t):  # a grain that pops: a dry little puff
    return random.uniform(-1, 1) * math.exp(-t * 130) + .9 * math.sin(2 * math.pi * (900 * t - 3600 * t * t)) * math.exp(-t * 75)
def grow(t):  # through the funnel, bigger: a soft voice that gets deep
    e = math.sin(math.pi * min(1, t / .32)) ** 1.2
    return e * (math.sin(2 * math.pi * (620 * t - 760 * t * t)) + .35 * math.sin(2 * math.pi * (1240 * t - 1520 * t * t)))
def shrink(t):  # the other way: it gets high
    e = math.sin(math.pi * min(1, t / .26)) ** 1.2
    return e * (math.sin(2 * math.pi * (330 * t + 1500 * t * t)) + .3 * math.sin(2 * math.pi * (660 * t + 3000 * t * t)))
CRACKS = [(dice.uniform(0, .42) ** 1.2, dice.uniform(2600, 5200), dice.uniform(.15, .6)) for _ in range(22)]
def freeze(t):  # water turns to ice: a cold chord with fine cracks in it
    chord = sum(a * math.sin(2 * math.pi * f * t) for f, a in [(1175, .5), (1760, .35), (2637, .2)]) * min(1, t / .03) * math.exp(-t * 5)
    return chord + sum(a * tone(t - at, f, 90) for at, f, a in CRACKS if t > at)
DROPS = [(dice.uniform(0, 1.45), dice.uniform(420, 1100), dice.uniform(.1, .4)) for _ in range(46)]
wet = [0.0, 0.0]
def pour(t):  # running water, to be repeated: soft noise with bubbles
    wet[0] += .16 * (random.uniform(-1, 1) - wet[0]); wet[1] += .02 * (wet[0] - wet[1])
    x = 1.1 * (wet[0] - wet[1])
    for at, f, a in DROPS:
        u = t - at
        if 0 < u < .09: x += a * math.sin(2 * math.pi * (f * u + 2400 * u * u)) * math.sin(math.pi * u / .09)
    return x
low = [0.0]
def boom(t):  # dynamite: a crack, then a deep roll
    low[0] += .06 * (random.uniform(-1, 1) - low[0])
    return .5 * random.uniform(-1, 1) * math.exp(-t * 40) + 3.2 * low[0] * math.exp(-t * 5) + .9 * math.sin(2 * math.pi * (70 * t - 28 * t * t)) * math.exp(-t * 5.5)
def win(t):
    x = .8 * tone(t, 120, 22)
    for i, f in enumerate([523, 659, 784, 1047]):
        u = t - .09 - i * .095
        if u > 0: x += .55 * (tone(u, f, 5) + .3 * tone(u, f * 3, 11))
    return x

save('bounce', .45, bounce, .8); save('wood', .16, wood, .6); save('star', .7, star, .5)
save('miss', .35, miss, .7); save('win', 1.3, win, .7); save('clank', .4, clank, .75); save('tick', .07, tick, .5)
save('click', .16, click, .6); save('whoosh', .36, whoosh, .45); save('smash', .6, smash, .6)
save('pop', .12, pop, .5); save('flip', .72, flip, .6); save('boom', .9, boom, .85)
save('corn', .07, corn, .55); save('grow', .34, grow, .5); save('shrink', .28, shrink, .45); save('freeze', .75, freeze, .5); save('pour', 1.55, pour, .35)
