# Chapter 2: chain reactions

> Written before the levels were put into seven chapters by difficulty. Level numbers here are the old ones; the number in brackets, where
> there is one, never changes. Which level is where now: [Difficulty](14-difficulty.md).

The machine is already built, but one to three links are missing. The first levels show one new thing on one screen. From Sieve on
the board can be taller than the screen and slides with one thumb. **Status: all eleven levels (9 to 19) are built and tested by
computer. We only have a player's opinion on Top Shelf.**

## The levels now

| | Name | What it shows |
| --- | --- | --- |
| 5 | Doorbell (id 25) | A button opens a door somewhere else. It moved here from chapter 3, because the next levels use buttons |
| 6 | Deep End (54) | The gate under the ball shoots up and is a cannon. The plank above it aims the shot. The first bucket on a pump instead of a rope: a rope would run right through the ball |
| 7 | Mind the Gap (52) | The biggest domino falls across the gap and is the bridge |
| 8 | Fresh Air (51) | The wind is for the balloon, not for the ball: it blows the balloon around a corner and up a chimney |
| 9 | The Big One (24) | |

In Mind the Gap and Fresh Air the ball always takes the same way, so there every win gives three stars. Tunnel, Giant Killer, Not Quite
and Crossroads went. The others below were taken out after the first full playtest: they worked, but there was nothing to find out.

## What makes a chain reaction fun rather than annoying

The research notes behind this are linked in [Sources](sources.md), 30 to 38.

- **Ask "what could carry this push across?"** Players call ready-made machines with pieces to fill in "simply a jigsaw puzzle"
  ([reviews][r]). So never show an outline of the missing part, and let any tool that does the job count. In Top Shelf the middle
  plank and the trampoline can swap jobs.
- **Wild to look at, certain in the end.** Nobody can say where one marble goes, but a crowd of them always fills the bucket. Messy
  things only count by their total weight. No level may depend on where one marble lands.
- **The player's first link comes within 3 seconds of the drop.** Waiting through a long run to see one mistake is what people
  complain about most ([reviews][r]). Everything after the player's last link must always work.
- **The view follows one thing** and never an average of several, and after a miss it goes to the part that was never set off.
- **Winning areas are wide.** A funnel or a wall behind each gap is cheaper than asking for an exact angle. The middle link of
  Top Shelf first worked at a single angle only. One small funnel fixed it.

## What we measured in our own physics

| Finding | Use |
| --- | --- |
| A long row of dominoes ends in the same gentle nudge, however hard it was hit | It can tip or free things, not throw them |
| The length of the row is a clock. Spacing hardly matters | Longer row, later push |
| Slightly heavier makes a slow lift, much heavier a fast one | A second kind of clock |
| Small balls jam in gaps up to about 2.6 marbles wide | Never leave such a gap by accident |
| One ball dropped through pegs can land anywhere | Never use it for a link |
| A ball released by a gate always starts the same way | Best ending: a gate, not a shove from the crowd |

| Ready-to-roll parts creep a few units into place when the level starts | Save their settled spot, or the view runs to them |
| A marble that meets the ball near the basket can spoil the ending | Walls and few marbles (9 in The Big One) keep them away |
| A ball can wedge between the basket's rim and a wall | Leave no gap there, or one wider than the ball |

## The levels

Each has its own true sentence that no other level uses; it is the `idea` in `src/levels/chapter2.ts`. "Room" is how many of the spots
and turns tried on a coarse grid win, while the other tools stay in their proven spot. On tall boards only the area around that spot is tried.

| | Name | What it shows | Player gets | First try that fails | Room |
| --- | --- | --- | --- | --- | --- |
| 9 | Heave Ho | A weight going down here lifts something up over there | Bowling ball | Dropping it on the basketball | 7% |
| 10 | Tunnel | Dominoes carry a push where no ball could fit | Bowling ball, trampoline | Bowling ball on the roof | 21%, 1% |
| 11 | Ceiling | For a balloon, the ceiling is the floor | Plank, and meets the **balloon** | Plank tilted as if for a ball | 2% |
| 12 | Giant Killer | A small push can knock over a giant, one size at a time | Plank | Aiming at the giant itself | 5% |
| 13 | Last Straw | A bucket that is almost full needs only one more marble | Plank | Rolling the marble to the bowling ball | 4% |
| 14 | Sieve | Small things drop through a gap that a big ball rolls straight over | Bowling ball, plank | Leaving the marbles to fall past | 10%, 15% |
| 15 | Shut the Gate | A gate that opens the way below shuts the way above | Plank | Guiding the ball with the plank | 3% |
| 16 | Top Shelf | Nobody knows where one marble goes, but the weight of the crowd always arrives | Two planks, trampoline | | 11%, 4%, 6% |
| 17 | Pulled Away | Take away what holds a thing up, and it falls by itself | Bowling ball | Bowling ball on the roof | 7% |
| 18 | Full House | Sometimes the job is to keep things out | Plank | A flat lid: it keeps the ball out as well | 24% |
| 19 | The Big One | A heavy landing on one end throws the other end into the air | Bowling ball, plank, trampoline | | 77%, 8%, 17% |

What changed from the plan:

- Going Up was taken out on 28 December 2026. A balloon under one end of a seesaw is Heave Ho upside down, so the balloon now arrives in Ceiling.
- "Slightly heavier lifts slowly" became Last Straw. A bucket that is nearly full shows the same thing without a stopwatch.
- "A crowd jams where one ball slips through" became Sieve. A jam looks like a mistake in the game, a sieve looks like a tool.
- "Dominoes are a clock" became Shut the Gate. Players dislike puzzles that are only about timing, so the bowling ball arrives well before the basketball.
- "Leave one gap open" became Full House: eighteen marbles fill the basket to the brim, and then there is no room for the ball.
- The last level got a new idea of its own, the lever as a catapult, on top of everything that came before.

## New parts

| Part | How it behaves |
| --- | --- |
| Balloon | Rises steadily, and pushes hard enough for the basketball but not for a bowling ball. Tied to a peg until the drop |
| Lever | A board on a pivot with painted ends and a small stop on the low end. The scene's, not the player's |
| Flap | A shelf on a hinge. It drops as soon as nothing holds up its loose end |
| Growing dominoes | Each one is up to 1.35 times the size of the one before |
| Single marble | Hangs from a nail and starts a chain |
| Bucket | Now has a wire side, so its contents can be counted |

## The view on tall boards

| Moment | What happens |
| --- | --- |
| Opening a level for the first time | Shows the basket, then rises to where the action starts. A touch hurries it |
| Finger on a tool or its knob | Moves the tool. Anywhere else slides the board |
| Tool carried near the top or bottom edge | The board slides along. The bottom edge wakes up only after the tool has left it once, or every tool from the tray would set it off |
| Basket out of view | A small basket at the bottom right. A tap slides down to it |
| During a run | Follows the part set off last. A finger on the board takes over the view for that run |
| After a miss | Slides to the first part that was never set off and rings it |
| Win | Settles on the basket |

No zooming: with one thumb it is awkward, and tools become too small to place.

[r]: https://steamcommunity.com/app/351920/negativereviews/?browsefilter=toprated&filterLanguage=english
