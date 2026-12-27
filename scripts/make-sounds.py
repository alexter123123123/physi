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
def clank(t):  # heavy iron on wood: a dull thud with a short metal ring
    return tone(t, 120, 26) + sum(a * tone(t, f, d) for f, a, d in [(523, .5, 16), (1247, .35, 20), (2130, .18, 28)]) + .25 * random.uniform(-1, 1) * math.exp(-t * 180)
def tick(t):  # glass marble or domino: a tiny bright click
    return tone(t, 1850, 130) + .5 * tone(t, 3300, 190) + .2 * random.uniform(-1, 1) * math.exp(-t * 500)
def win(t):
    x = .8 * tone(t, 120, 22)
    for i, f in enumerate([523, 659, 784, 1047]):
        u = t - .09 - i * .095
        if u > 0: x += .55 * (tone(u, f, 5) + .3 * tone(u, f * 3, 11))
    return x

save('bounce', .45, bounce, .8); save('wood', .16, wood, .6); save('star', .7, star, .5)
save('miss', .35, miss, .7); save('win', 1.3, win, .7); save('clank', .4, clank, .75); save('tick', .07, tick, .5)
