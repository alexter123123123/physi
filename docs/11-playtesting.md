# Playtesting

What makes a player want one more level, and how debug mode finds out which of our levels do that.

## What the research says

| Finding | How sure | What we do with it |
| --- | --- | --- |
| **Curiosity keeps people playing.** With 1,699 players it was the strongest predictor of enjoyment, and the only one of play time. Enjoyment itself did not predict play time. ([Kao and others, 2024][k]) | Large experiment, but an action game | "More levels like this?" counts as much as "How was it?" |
| **Players who give up do so on hard levels.** In 168 Angry Birds Dream Blast levels with 95,266 players, a low pass rate went with leaving unfinished (correlation -0.59). Leaving in general hardly depended on difficulty (-0.14). ([Roohi and others, 2020][r]) | Large, real game | Note every exit without a win, and ask why |
| **Easier is often better than we think.** In a learning game people played longer the easier it was. ([Lomas and others, 2013][l]) | Large, but not a puzzle game | "Too hard" is a problem to solve, "too easy" only if it is also not fun |
| **Success feels best when it comes better than expected**: doubt that is cleared up quickly. ([Deterding and others, 2022][d]) | Theory | Count ideas and corrections separately: a new idea that works is the good kind of doubt |
| **An "aha" is sudden, sure and pleasant**, and mostly comes with a right answer. ([Danek and Wiley, 2016][a]) | Lab study | One of the words to tap |
| **A near miss makes people try again**, and annoys them too. ([Larche and others, 2017][n]) | 60 players; a cycling game did not show it | Count near misses, do not build them in on purpose |
| **One simple question about enjoyment gives steady answers**, other single questions less so. ([miniPXI study, 2024][m]) | 100 players | Few questions, and what the player did next to what was said |

Two warnings from the same reading: someone who leaves may only be taking a break ([SayGames][s]), so that is one of the
reasons to tap. And we test with very few people, so numbers point at levels to look at. They prove nothing.

We want players to come back because the next level is worth it. No tricks that work against them: no timers, no lives,
no punishments for being away.

## What debug mode notes

Settings, **Debug mode**. It also opens every level. While it is off, nothing is noted and nothing is asked.

- **Every drop:** where each tool was, how it ended, the stars, how close the ball came, how much of the machine was set off
- **Ideas:** tries are sorted into ideas (`src/playtest/ideas.ts`). Moving a tool less than 60 units or turning it less than
  30 degrees corrects the same idea. Anything more, or leaning a tool the other way, is a new one
- **The visit:** time before the first drop, time until the win without breaks, hints, tries after the win, where the
  player went next and how soon
- **After a win, on the way out:** how was it, how hard, more like this, words that fit, and room for something else
- **Leaving without a win:** one tap says why

Nothing says who the player is. The notes stay on the phone under a random name.

## Getting the notes

The game sends them to the computer it was loaded from, always complete, after every level and whenever the app goes to
the background. `metro.config.js` keeps them when a folder is given:

```bash
PLAYTEST_DIR=notes npx expo start
```

```bash
npx tsx scripts/playtest-report.ts notes/*.json
```

Without a connection, **My results** in the settings can share them as text. Never commit notes: this repository is public.

## Judging a level

The script gives a first opinion from the answers: fun and "more like this" count half each.

| Liked | Opinion |
| --- | --- |
| 0.65 and more | Keep. Trickier if it was too easy, kinder if it was too hard |
| in between | Improve |
| below 0.35, or left as boring | Remove or rebuild |

Then look at what was done, because it can say more than the answers:

- **Won at the first try, and only OK:** the idea shows itself. Hide it better, or merge it into another level.
- **Many corrections of one idea:** the player knew what to do and the level would not let them. Make it more forgiving.
- **Many ideas:** good if it was fun. If not, nothing on the screen pointed the way.
- **Another answer than ours:** keep it, unless it skips what the level wants to show.
- **Tries after the win:** the strongest sign there is, because nobody has to.
- **The last level of a sitting:** ask what the next one promised, and whether it was enough.

Changing a level keeps its `id`. Notes from before the change then need a careful look, because they belong to the old one.

[k]: https://doi.org/10.1145/3613904.3642656
[r]: https://arxiv.org/abs/2008.12937
[l]: https://doi.org/10.1145/2470654.2470668
[d]: https://doi.org/10.3389/fpsyg.2022.924953
[a]: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5247466/
[n]: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5445157/
[m]: https://arxiv.org/abs/2407.19516
[s]: https://blog.say.games/posts/how-to-work-with-difficulty-in-hybrid-puzzles-so-players-dont-leave--but-stay-and-pay

The third round, with chapter 5, is in [chapters 5 and 6](13-chapters-5-and-6.md).

## What the second playtest taught us

28 December 2026, 23 levels. **Wow:** Deep End, The Big One, After You, Tug of War, Hot Pursuit. **OK:** Wake-Up Call, Fresh Air, Wrong Side
and Road Works.

- The Wow levels are loud: one ball throws, breaks or chases something, and it happens in several stages.
- A neat trick in a quiet level is only OK, also when nothing is wrong with it.
- Many tries do no harm when something happens each time. After You took 24 and is a Wow.

Tried for chapter 4 and dropped: a giant domino that works a catapult (it slides off too softly), two balls that trade places through
teleports (they collide in the doorway), and a race against a belt (works, but quiet).
