# Chapter 1: falling, bouncing, weight and wind

> Written before the levels were put into seven chapters by difficulty. Level numbers here are the old ones; the number in brackets, where
> there is one, never changes. Which level is where now: [Difficulty](14-difficulty.md).

Eight levels, five objects. Read this before changing a level or planning chapter 2.

## The levels now

After the first playtest of all 40 levels, 21 levels went and 5 new ones came. Later that day 9 more went and 8 came: 23 in all. Everything below this section is about the chapter as it was before.

| | Name | What it shows |
| --- | --- | --- |
| 1 | Wake-Up Call (id 46) | One bounce sets a whole machine going. Nine out of ten bounces win, but only through every link |
| 2 | China Shop (47) | The thing in your way can do a job for you: the bowling ball would smash the bridge, or can press the button |
| 3 | Crosswind (10) | Wind carries the ball away, and a plank can block it |
| 4 | Chain Reaction (12) | You can steer the helper |

## The rule

**Every level shows one thing no earlier level showed.** Write it as a true sentence the player did not know. "The same, but
further" does not count. If two levels have the same sentence, one of them goes.

A new object is only one way to be new. The others we use: a new way to use a known object, a known object that breaks an earlier
lesson, an object as a threat, an object as a helper, and one thing setting off another.

## The levels

| | Name | What it shows | Kind of new | First try that fails |
| --- | --- | --- | --- | --- |
| 1 | First Bounce | Turning the trampoline chooses where the ball goes | **Trampoline** | Leaving it flat |
| 2 | Backstop | A plank can stop the ball | **Plank** | Another slope |
| 3 | Flat Out | A moving ball keeps moving, so a *flat* trampoline throws it forward | Breaks level 1 | Turning it towards the basket |
| 4 | Mind the Gap | The bowling ball helps by lying still: it fills a hole | **Bowling ball** | |
| 5 | Lift-Off | On a seesaw, one fall becomes another throw | **Seesaw** | |
| 6 | Windbreak | Wind carries the ball away, and a plank can block it | **Fan**, as a threat; first pair of tools | Ignoring the wind |
| 7 | Updraft | Aim the wind yourself and it lifts the ball over a wall | The threat becomes a tool | Fan straight up |
| 8 | Chain Reaction | You can steer the helper: one thing sets off the next | Everything together | |

Updraft (7) is meant to be the hardest. Chain Reaction (8) looks grand but forgives a lot, so the chapter ends on a high.

### Levels that were taken out

The chapter had twelve levels until 28 December 2026. Four went, because they were too simple or too close to a neighbour:

| Name | Why it went |
| --- | --- |
| Long Drop | One trampoline again, right after First Bounce, and nearly the same picture |
| On a Roll | Turn a plank and the ball rolls down. The simplest level of all, and Backstop teaches the plank better |
| Nudge | One place in seven wins without thinking. Mind the Gap brings in the bowling ball with a better idea |
| Closer In | The same seesaw as Lift-Off with a small twist that few people would notice |

Each level keeps its own `id` for good, so stars that were won before still count. The number a player sees is only its place.

## Why these objects

- All five are in a normal home or workshop, so a player can guess what each does before touching it.
- Together they give ways to turn, carry, stop, push, throw and blow. Each one has at least two uses.
- The bowling ball and the seesaw give the first "one thing moves another", which later worlds grow from.
- The fan's air is drawn, and the lines stop where a plank stops them. Without that, players of the old games could not tell
  what the wind did.

Left for later: rope, balloon, magnet, cannon, conveyor, and anything that moves by the clock.

## What the research changed

- **Few objects, many ideas.** ZeptoLab showed its plan for a 25-level box: a new object every 2 to 4 levels, and several levels
  that teach something new with no new object ([slides][z]). *Monument Valley* only got a level when there was
  "something new to say" ([interview][m]).
- **Surprises worth building on** are ones adults get wrong. Many people do not use distance from the middle when they judge a
  balance ([Hardiman and colleagues][h], of which we could only read a summary). That was Closer In. It is gone, because a true
  surprise that hardly shows on the screen is still a dull level.
- **The obvious try must miss by a lot.** A near miss tells the player to nudge, not to think. The first Long Drop had that fault: the
  wrong idea landed beside the basket.
- **Winning spots must sit together.** Players of similar games complain about hunting for one exact pixel ([reviews][s]).
- **Stars belong on or near the way to the basket.** In a randomised test with a real game, rewards off the path made people
  stop sooner ([Andersen and colleagues][a]).
- **Hardest level second to last**, then an easier finish ([ZeptoLab talk][g]).

## How much room there is

`npm run check-level` tries every tool on a coarse grid with all turns, while the other tools stay in their proven spots.
Measured on 27 December 2026:

| Level | Tool | Spots that win | Of those, 3 stars |
| --- | --- | --- | --- |
| First Bounce | Trampoline | 85 of 3,795 | 20 |
| Backstop | Plank | 157 of 3,403 | 92 |
| Flat Out | Trampoline | 86 of 3,336 | 15 |
| Mind the Gap | Bowling ball | 33 of 313 | 33 |
| Lift-Off | Bowling ball | 26 of 361 | 13 |
| Windbreak | Plank / trampoline | 76 of 3,010 / 61 of 3,018 | 27 / 9 |
| Updraft (softened on 28 December) | Fan | 94 of 1,135, at the proven angle only | 13 |
| Chain Reaction | Plank / trampoline | 114 of 2,648 / 11 of 2,442 | 78 / 8 |

These count the whole board, including places nobody would try, so compare levels with each other rather than reading them as a
chance of winning. They say nothing about whether a person finds the idea. Only watching people play does.

## Not known yet

- Nobody outside the project has played most of these levels. The order of difficulty is our best guess.
- First Bounce, Flat Out and Windbreak have the least room. Watch those first.

[z]: https://media.gdcvault.com/gdc2012/slides/Design%20Track/Voinov_Semyon_Level_Design_Casestudies.pdf
[h]: https://www.srri.umass.edu/sites/srri/files/HardimanPollatsekWell1986/index.pdf
[m]: https://gamedeveloper.com/design/designing-the-surprise-mobile-game-hit-i-monument-valley-i-
[s]: https://steamcommunity.com/app/18420/negativereviews/?browsefilter=toprated&filterLanguage=english
[a]: https://grail.cs.washington.edu/projects/game-abtesting/fdg2011/fdg2011.pdf
[g]: https://www.gamebusiness.jp/article/2012/03/12/5643.html
