# Chapter 3: switches and teleports

> Written before the levels were put into seven chapters by difficulty. Level numbers here are the old ones; the number in brackets, where
> there is one, never changes. Which level is where now: [Difficulty](14-difficulty.md).

Chapter 1 is about one ball. Chapter 2 is about one thing setting off the next. In chapter 3 **the board itself changes while the
machine runs**: a push here opens something over there. **Status: all eleven levels (20 to 30) are built and tested by computer.
No player has tried them yet.**

The player chose four objects out of [eight drawn ideas](../design/chapter3-ideas.jpg): buttons, teleports, a moving belt and glass.

## The levels now

| | Name | What it shows |
| --- | --- | --- |
| 10 | After You (49) | The belt carries the bowling ball too. It breaks the glass and fills the hole, if it goes first. Nothing here works without the belt |
| 11 | Wrong Side (53) | A whole avalanche goes through a teleport, into a bucket on the other side of the wall |
| 12 | Tug of War (48) | One balloon under a belt presses both buttons, because the first one turns the belt around. Replaces Upside Down |
| 13 | Road Works (33) | |
| 14 | Big Jump (34, was Faster and Faster) | |
| 15 | Hot Pursuit (55) | Crash Course, but the bowling ball rolls out of the tower. In the teleport it closes the road above it, so the teleport has to stand where only the basketball lands. The answer of Crash Course misses |

Wrong Side has a small wall at the left edge. Without it one angle in the middle of the good ones threw the ball off the board.

## How the new objects behave

| Object | Rules |
| --- | --- |
| **Button** | The first thing that touches it presses it, and it stays down. It has the colour and the pattern of what it switches, and both sparkle when it goes down. (There was a cable first. The player found the line crude.) |
| Red board | Is there until its button is pressed. Striped |
| Green board | Appears when its button is pressed. Dotted, and a dashed outline before. It waits until no ball is in its way |
| **Belt** | Runs at 1.8 metres a second, one way on top and the other way underneath. Carries things up slopes of about 30 degrees. A button can turn it around |
| **Teleport** | In at one end, out at the middle of the other, straight ahead and just as fast. Works both ways. What lies in its mouth falls through as soon as there is a second one. With something fixed right in front of it, nothing comes out. Its light shows which way things come out |
| **Glass** | Carries the basketball. Breaks under the bowling ball, or under a basketball at more than 6 metres a second. What breaks it goes straight on |

Rules we keep:

- Never by colour alone: stripes for red, dots for green, a dashed outline for a board that is not there.
- A button has the colour of what it switches, and is brass when it turns a belt or does several things.
- No puzzle that is only about timing. Players of similar games dislike those ([Chapter 2](8-chapter-2.md)).
- Endless falling through two teleports ends in the same speed every time, so nobody has to count the rounds.
- No star on the way the ball takes without any tool, except the first one in Faster and Faster.

## The levels

Each has its own true sentence that no other level uses; it is the `idea` in `src/levels/chapter3.ts`. "Room" is how many of the
spots and turns tried win, while the other tools stay in their proven spot. In Doorbell, Uphill and on tall boards only the sensible area is tried.

| | Name | What it shows | Player gets | First try that fails | Room |
| --- | --- | --- | --- | --- | --- |
| 20 | Doorbell | A button opens a door somewhere else | Trampoline | Aiming low, straight at the basket | 23% |
| 21 | Long Throw | What falls into one teleport shoots out of the other, just as fast | Teleport | Catching the ball early, when it is still slow | 4% |
| 22 | Uphill | A belt carries things up a slope they could never climb | Belt | A level belt: it runs into the wall | 20% |
| 23 | Wrong Window | Glass carries the basketball and breaks under the bowling ball | Bowling ball | Breaking the window over the basket | 15% |
| 24 | Upside Down | Underneath, a belt runs the other way | Balloon | Letting the balloon rise beside the button | 14% |
| 25 | Do Not Press | Some buttons should never be pressed | Plank | Pressing the nearest button | 4% |
| 26 | U-Turn | A button can turn a belt around, and only the big ball reaches it | Bowling ball | Pushing the basketball | 12% |
| 27 | Round Trip | A teleport works in both directions | Teleport | A teleport that faces straight up | 1% |
| 28 | Road Works | A road can build itself in front of the ball | Plank, trampoline | | 5%, 6% |
| 29 | Faster and Faster | Fall through the same hole again and again, and you get fast enough to break glass | Bowling ball | Pressing the button at once, while the ball is still slow | 6% |
| 30 | Crash Course | One fall can break through floor after floor | Belt, teleport, trampoline | | 1%, 81%, 7% |

Notes from tuning:

- The player never places the teleport that ends above the basket. With it, any level becomes "put it over the basket".
- In Faster and Faster the bowling ball first rides two belts. That is the clock which lets the basketball gather speed.
- Crash Course first won without its teleport. A red board over the basket, opened by the last button, fixed it.

## Ideas that were not chosen

Cannon, candle that burns through a rope, soap bubble, wrecking ball. Also thought of: magnet, spring, see-through one-way door, water
that lifts, ice that slides, a wheel with pockets, a second basket for a second ball.
