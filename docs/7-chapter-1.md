# Chapter 1: falling, bouncing, weight and wind

Twelve levels, five objects. Read this before changing a level or planning chapter 2.

## The rule

**Every level shows one thing no earlier level showed.** Write it as a true sentence the player did not know. "The same, but
further" does not count. If two levels have the same sentence, one of them goes.

A new object is only one way to be new. The others we use: a new way to use a known object, a known object that breaks an earlier
lesson, an object as a threat, an object as a helper, and one thing setting off another.

## The levels

| | Name | What it shows | Kind of new | First try that fails |
| --- | --- | --- | --- | --- |
| 1 | First Bounce | Turning the trampoline chooses where the ball goes | **Trampoline** | Leaving it flat |
| 2 | Long Drop | To bounce further up, place it further down | Surprise | Placing it high, near the basket's height |
| 3 | On a Roll | A slope turns a fall into a roll, a flat plank kills it | **Plank** | Leaving it flat |
| 4 | Backstop | A plank can stop the ball instead of carrying it | Other use | Another slope |
| 5 | Flat Out | A moving ball keeps moving, so a *flat* trampoline throws it forward | Breaks level 1 | Turning it towards the basket |
| 6 | Nudge | A ball that sits still can be knocked by something heavier | **Bowling ball** | |
| 7 | Mind the Gap | The bowling ball helps by lying still: it fills a hole | Other use | |
| 8 | Lift-Off | On a seesaw, one fall becomes another throw | **Seesaw** | |
| 9 | Closer In | Landing nearer the middle throws higher than landing on the end | Surprise | The end of the arm |
| 10 | Windbreak | Wind carries the ball away, and a plank can block it | **Fan**, as a threat; first pair of tools | Ignoring the wind |
| 11 | Updraft | Aim the wind yourself and it lifts the ball over a wall | The threat becomes a tool | Fan too low |
| 12 | Chain Reaction | You can steer the helper: one thing sets off the next | Everything together | |

Level 11 is meant to be the hardest. Level 12 looks grand but forgives a lot, so the chapter ends on a high.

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
  balance ([Hardiman and colleagues][h], of which we could only read a summary). That is level 9.
- **The obvious try must miss by a lot.** A near miss tells the player to nudge, not to think. The old level 2 had that fault: the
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
| 1 | Trampoline | 85 of 3,795 | 20 |
| 2 | Trampoline | 31 of 3,739 | 12 |
| 3 | Plank | 60 of 3,866 | 22 |
| 4 | Plank | 157 of 3,403 | 92 |
| 5 | Trampoline | 86 of 3,336 | 15 |
| 6 | Bowling ball | 59 of 363 | 48 |
| 7 | Bowling ball | 33 of 313 | 33 |
| 8 | Bowling ball | 26 of 361 | 13 |
| 9 | Bowling ball | 10 of 350 | 3 |
| 10 | Plank / trampoline | 76 of 3,010 / 61 of 3,018 | 27 / 9 |
| 11 | Fan | 18 of 3,198 | 8 |
| 12 | Plank / trampoline | 114 of 2,648 / 11 of 2,442 | 78 / 8 |

These count the whole board, including places nobody would try, so compare levels with each other rather than reading them as a
chance of winning. They say nothing about whether a person finds the idea. Only watching people play does.

## Not known yet

- Nobody outside the project has played levels 3 to 12. The order of difficulty is our best guess.
- Levels 2, 9 and 11 have the least room. Watch those first.

[z]: https://media.gdcvault.com/gdc2012/slides/Design%20Track/Voinov_Semyon_Level_Design_Casestudies.pdf
[h]: https://www.srri.umass.edu/sites/srri/files/HardimanPollatsekWell1986/index.pdf
[m]: https://gamedeveloper.com/design/designing-the-surprise-mobile-game-hit-i-monument-valley-i-
[s]: https://steamcommunity.com/app/18420/negativereviews/?browsefilter=toprated&filterLanguage=english
[a]: https://grail.cs.washington.edu/projects/game-abtesting/fdg2011/fdg2011.pdf
[g]: https://www.gamebusiness.jp/article/2012/03/12/5643.html
