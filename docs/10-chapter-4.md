# Chapter 4: outside the box

> Written before the levels were put into seven chapters by difficulty. Level numbers here are the old ones; the number in brackets, where
> there is one, never changes. Which level is where now: [Difficulty](14-difficulty.md).

The player asked for levels that are tricky, not easy, and that each need **one creative solution outside the box**.
**Status: all ten levels (31 to 40) are built and played through by computer. No player has tried them yet.**

## The levels now

Since then Second Floor and Pass It On went as well: the player saw them and Long Way Home as the same level. The chapter now has levels 16 to 21.
The numbers below are the ones from before.

| | Name | What it shows |
| --- | --- | --- |
| 16 | No Entry (36, was Foot in the Door) | |
| 17 | Second Floor (58) | The ball lies on glass, so nothing can hit the glass from above. Through a teleport the bowling ball falls upwards and breaks it from below |
| 18 | Thin Ice (41, Easy Does It) | |
| 19 | Pass It On (56) | The first cannon fires a bowling ball. Aimed well, that ball loads the second cannon, which fires the basketball |
| 20 | Locked Lid (42, Two Birds) | |
| 21 | Master Class (45) | |
| 22 | Long Way Home (57) | Second Floor grown into a tall machine: the bowling ball jumps a wall, falls through a glass chimney, comes up through the teleport and breaks a third pane. Then the basketball comes home through the player's own door. About one sensible setup in ten wins |

The first draft of Long Way Home began with the same cannon as Pass It On. Two levels that open with the same picture feel like one.

The Well, Trapdoor and The Long Wall went: the player found them too easy, or the idea too quiet.

**23 Clockwork (50).** The machine runs three times. A teleport at the bottom sends the bowling ball back to the top, and every trip
opens a gap for the next one: first the way through the glass to the second button, then the way to the seesaw. The third star is
at the top of the last bounce, where about one winning setup in eight passes.

A name no longer hints at the answer. That is what the lamp is for.

## The rule for this chapter

**No new objects.** Everything on the board is already known from chapters 1 to 3. What is new is a property the object always had and
nobody had to think about: a trampoline has a back, a ball can be a doorstop, a screen has an outside. That makes a good "of course!":
the player had all the pieces before they saw how they fit.

So for every level we wrote down:

1. **The habit** that chapters 1 to 3 taught.
2. **The bait**: the first try that follows from the habit. A test proves that it fails.
3. **The trick**: the one true sentence that solves it. It is the `idea` in `src/levels/chapter4.ts`, and the first hint.

The names were hints too, until players said that some of them gave the answer away.

## The levels

"Room" is how many random spots and turns win. In all of them the answer still works when the tool is a grid step off in at least
three of four directions. (On a random try: chapter 1 had 2 to 38%, chapter 3 mostly 4 to 23%.)

| | Name | The trick | Player gets | Bait that fails | Room |
| --- | --- | --- | --- | --- | --- |
| 31 | Foot in the Door | A board cannot appear where something already lies | Bowling ball | Using the bowling ball to push | 11% |
| 32 | Flip Side | The back of a trampoline does not bounce | Trampoline | Bouncing | 0.5% |
| 33 | Free Lift | What falls down a well, a balloon can bring back up | Balloon | Stopping the ball before it falls in | 3% |
| 34 | Held Up | Wedge something under a trapdoor and it becomes a bridge | Plank | Laying the plank over the trapdoor | 2% |
| 35 | From Below | A bowling ball bounces too, and glass can break from underneath | Trampoline | Reaching the basketball itself | 2% |
| 36 | Easy Does It | Glass holds when you slow the ball down long before it gets there | Fan | Blowing at the glass | 2 to 3% |
| 37 | Two Birds | One tool can do two jobs in one run | Trampoline | Doing only one of the two | 0.5% |
| 38 | Heavy Weather | Wind from above makes a short fall as hard as a long one | Fan | Blowing the ball around the glass | 2% |
| 39 | Over the Top | The gap is a trap. There is no ceiling, so the way leads over the top | Fan | Aiming at the gap in the wall | 0.2% |
| 40 | Master Class | Anything that stands in the gap can pass on a push, even a ball. Then 34 and 32 again | Bowling ball, plank, trampoline | | 12%, 4%, 3% |

Notes from tuning:

- **Glass and teleports now stop the wind**, as wood always did. Without that the fan simply blew through them.
- Over the Top could first be won through the gap. The gap is lower now, and every winning try leaves through the top.
- In Flip Side about half of the winning tries use the back. The rest are odd turns that nobody finds by accident.
- In Master Class a plank turned one notch too far left the ball stuck between the bridge and the wall. The wall is lower now.
- While the ball is above the screen, a small marker at the top shows where it is.

## Getting stuck

These levels are hard, and a level that cannot be passed ends the game for that player. After **three misses** a lamp appears in the
header, in every chapter. It says the idea in one sentence, and it can show where a tool goes. How that looks: [The tip](5-ui-and-feel.md#the-tip).

**The drawing** is the tool as it is, pale, with an ink line and four brass corners, so that which way up can be seen. When a tool lies there exactly right it goes away; when it is only turned wrongly, arrows say so.
**A place that is already right is never sold:** the lamp shows the first tool that is not where it belongs. When all are, there is nothing to buy.
A lamp that is followed to the letter must always win: a test turns every tool over and checks it.
Words are free. **Where a tool goes costs one star**, once, however many tools are shown, and the star hangs in the button that shows it. The player asked for this: three stars should mean that they did it themselves.

- The price belongs to the level until it is won, also when the player leaves and comes back. Stars from before are never lost.
  The lamp is in the seat of the star from the start then, and the first place is shown again for nothing.
- "Replay" after such a win puts the tools back into the tray and takes the drawings away. Otherwise one tap would win the star back. The words stay, because they were free.
- A win always opens the next level, also with no star at all.
