# Difficulty: the plan above all levels

After 36 levels the player saw no growth in difficulty, within chapters or between them, missed really hard levels with the new objects, and asked for
boards of 2 and 3 screens, more unexpected combinations, and a system instead of random jumps.

They were right. Measured, the six chapters were 9, 10, 12, 10, 12 and 12 bits on average: flat from the third on. The level that took most tries was
number 4.
This page is the system since then. **Every new level is built to it, and `src/levels/curve.test.ts` refuses one that breaks it.**

## How hard is a level?

For each tool, with the others where the answer has them, try random places and angles all over the board. If one in 8 wins, finding that place takes
3 yes or no questions: 3 bits. A level is the sum of its tools. Fewer than 8 bits is easy, 8 to 12 takes some tries, over 15 is hard, 20 is a nut to crack.

```bash
npm run measure-levels          # the levels that changed; add "-- all" for every level
```

It writes `src/levels/curve.json`. Two measurements of one level differ by up to 1 bit. Lakes are slow, so every tool gets at least 600 tries.

**How far to trust it.** On average it is right, for one level it can be far off. In the player's notes on 35 levels they needed 0.6 minutes
up to the first win below 8 bits, 1.2 minutes from 8 to 12, and 2.0 minutes above 12. But bits and minutes level by level only go together loosely (0.3, where 1
is perfect). Hot Pursuit measures 22 and took 2 tries. The ruler counts places. It cannot see that a gap in the scene shows where the tool goes, or
that "build on the ceiling" is one hard thought and few bits. So it keeps the plan in shape, and the player's notes from debug mode decide:
**after each round, compare the two, and move the levels where they disagree.**

## Hard for the head, easy for the hands

Bits can also come from a place that must be hit exactly. That is not difficulty, it is annoyance. So a hard level gets its bits from **more thoughts that
depend on each other**, and each tool still wins on at least 3 of its 4 neighbour places, and when everything starts a hair off.

What makes a level harder, from good to bad:

1. One more thought that depends on the last: the first tool only makes sense once you see what the second one needs
2. An object doing something other than its usual job: a balloon that sinks, a tub that holds water on the ceiling
3. An obvious first try that gets far, and fails at the end
4. More links between the start and the ball
5. ~~Less room around the answer~~
6. ~~A button or a way that is hard to see~~

## The shape of a chapter

| | Job | How hard |
| --- | --- | --- |
| 1 | Show off: easy, quick, a new object makes something great happen | Well under the last chapter's peak |
| 2, 3 | Meet the other new object, and then a twist: it does something you did not expect | Climbs |
| 4 | Breathe out, or a big board that looks harder than it is | A step down |
| 5 | Mix: new objects with old ones they never met | Climbs |
| last | The nut: everything from this chapter, on a big board from chapter 5 on | The new peak |

- **A chapter starts easier than the last one ended, and ends harder.** Up, a step down, further up. A line that only climbs makes players think they are
  getting worse ([Puzzledorf][p]), and a flat one is what we had. King plans its levels in the same waves ([King][k]), and
  the same shape repeats in a level, a chapter and the whole game ([fractal curves][f]).
- **Peaks climb** from chapter to chapter: 12, 14, 17, 18, 20, 20, 24 bits now.
- **On average chapters climb too, but slower**: chapters 4 to 6 are about level, because each starts easy again with new objects. The next levels for them
  should be hard ones.
- **No jumps.** No level is more than 6 bits above the hardest one before it.
- **Chapter X** is harder on average than the hardest regular level, and no level in it is under the average of the last regular chapter.

## The life of an object

Nintendo shows an object in a safe place, develops it, turns it around, and ends with everything it can do ([Super Mario 3D World][m], [Suzy Cube][s]).
Ours do that over chapters. Before this plan frost was used in 1 level, and popcorn, the hot plate, the funnel and the magnet in 2 each, then never again.

1. **Meet**: alone, with things the player knows. At most 3 new objects in a chapter, and never in its last two levels.
2. **Twist**: the same object does something unexpected.
3. **Come back** in a later level, next to something it never met.
4. **Master**: one of the thoughts in a hard level.

So every object is in at least 3 levels. Still open: **frost (2 levels: Cold Feet and X2)**. The flap is
in 2: Going Up uses it as a door that opens one way.

**Every level from chapter 4 on brings two objects together that never met before.** The test counts the pairs. Hot Pursuit is older than this rule.

## Size

A big board is not a hard one: the first ones are there to breathe out. Every chapter from the second on has one, two screens tall. Three screens come
in the last levels of chapters 5 and 7. On a tall board the thing to do first is at the top, where the view starts, and each screen has its own link.

## Chapter X

It stands apart from the plan. The player asked for it after 43 levels: one level at a time, super difficult, 2 or 3 screens, 5 to 10 minutes, tools combined in
ways nobody expects.

- **It is always last.** It has a letter, so new chapters can go before it, and its levels are X1, X2 and so on. `mark: 'X'` in `src/levels/index.ts` does that.
- **Harder than the whole game before it**, at least two screens, at least four tools, and nothing new: everything in it was met before. The test checks this.
- **One idea carries the whole board**, and it pays off in stages, so the player sees how far they got.
- **It is not finished until the player has played it.** The next one waits for their notes.

**X1. So Close (85).** The barrel hangs right next to the ball, upside down. So the ball has to fall *up*, and the button that turns the world over is three screens
down. The player builds a way down, it works, the world turns, and the ball comes back through the same three rooms and meets every tool from its other side.
Each tool has to be right twice: the plank is a bridge and then a roof that leads to the barrel, the funnel makes the ball small for the narrow gap and big again
for the barrel, the belt carries it right on top and left below, the trampoline throws it over the wall and must not stand in the way back.
Played: 19 tries, 8 minutes, 2 stars, "Wow", "just right". What they liked was the paradox: do everything and end up where you started.

**X2. Sink or Swim (86).** The barrel stands on the floor of a lake and the ball floats right above it. A ball cannot sink, so the lake has to go. The world turns
over, the lake falls up, and if nothing else happens it falls back down and all is as before. Popcorn has to freeze it while it hangs on the ceiling. So the thought is
*later*: the grains, too, will fall up, so their roof and their hot plate belong in the empty top of the room, where there is nothing to see yet. Popped in the bottle
they are too big to get out. The bowling ball turns the world over and, falling up its own lane, turns it back: its ledges are the clock.
Played: won on the 12th try after about 5 minutes, 3 stars, no hint, "Wow", "just right". What they liked was a new use of things they knew: lift the water, then freeze it so it stays up.
Their own win holds in 113 of 120 tries when it is moved by up to 3 px (X1: 4 of 40 at 1 px).

**X3. The Other Side (87).** A fence of screws cuts the board in two, from top to bottom. All the player has is on the left, all they need is on the right, and nothing fits through
the gaps, except a times two line. Of what crosses it, the copy comes out beyond the fence. One line has to do for three things: the bowling ball and the basketball from above,
the balloon from below. So the planks lead each of them past the same spot. Wind goes through the fence as well, and brings the balloon's copy to its button.
Six halves, and every one has a job: the bowling ball on the right lets the balloon out on the left, the balloon on the right lets the basketball go on the left, and at the end the
player's own ball, which never gets across, opens the barrel for its copy.
Played: liked before it was solved, and "Wow", "just right" after: 12 tries, 9 ideas, 3 stars. The player asked to leave it as it is. So: do not change it.

**X4. Bad Timing (90).** Everything the player has works at once, and that is the trouble: each button also shuts the ball's way, so a bowling ball over its button and a balloon under its
button are both too early. The thought is *hold it back*: whatever has to wait belongs behind a door that is still closed. There is one door between two rooms, so the bowling ball starts in the
room of the balloon and the balloon in the room of the bowling ball, and when the door goes they pass each other. The last step is the same thought in disguise: a teleport pressed against
the lid cannot let anything out, so the basketball lies at the other end and waits until the lid opens.
The plank is no slide either: the ball flies past the way in, and only a board standing on end stops it there. So the obvious place is wrong for all four tools.
The first draft had three rooms and two doors, and the bowling ball and the balloon did the same trick twice. One door less made it a paradox, and the board simpler.
Played: won on the 16th try after about 7 minutes, 11 ideas, with the lamp, 3 stars, "Wow", "just right", more like this. What they liked most was the teleport pressed against the closed door.

It took the place of **Handle with Care (88)**: the bowling ball small and slow over a glass floor, the basketball fast enough to break it. Played: 3 stars, "Fun", and "weaker than the others". The popcorn
showed where the hot plate goes, and a narrow neck where the funnel goes. Both were found in half a minute and hardly moved again. It measured 24.3 bits. See the two rules below.

**Hard Water (89)** was X5, and is not used any more. The lake freezes, and the ice is a lid over the barrel; whatever stands in the water before that keeps its place free. Played: solved in the end, with the lamp,
"OK, maybe more", while X1 to X4 all got "Wow". It had a good fact about ice and four tools to line up around it, but no moment where everything turns around. So it was replaced, and the next six
were picked by one question: **can the player tell a friend in one sentence what was mad about it?**

**X5. No Parking (94).** The ball gets to its window long before the balloon has opened it, and there is no floor to wait on. The thought: *something can wait without standing still*. Between two teleports one above
the other the ball falls for ever, and leaves when the window opens. The window is a locked door at the foot of the board, so nothing can lie on it, and the balloon's button hangs at the end of a long narrow chimney,
so a balloon is never early. It measures only 17.7 bits, because the teleports may stand nearly anywhere in the shaft: one hard thought, easy hands.
Played: won on the 6th try after about 5 minutes, 3 stars, no hint, "Wow", "just right". What they liked was the wrong path first, and the name.

**X6. Ship in a Bottle (93).** The barrel stands on the floor of a full tank, and the ball floats. X2 took the water away, and here the water stays: the world turns over and *the ball floats down*. The bottle has to be
open to let the ball in and closed before the water falls out, so the balloon goes through the neck and is a cork there, once a funnel has made it big. 400 drops, the most of any level.
Played: not solved, 10 tries, 5 and a half minutes, "no idea what to do". But the last five tries were the whole answer from the lamp with the bowling ball and the balloon swapped: the lamp drew both as
the same circle. So this says something about the lamp, and not yet about the level.

**X7. Mix-Up (91).** Two balls, two roads, one switch, and each ball needs the road of the other one. They cross at the switch: yours hovers in the wind until the bowling ball has fallen past it. The bowling ball turns the
switch, and that shuts off the wind too.
Played: won after about 12 minutes in three visits, without the lamp, 3 stars, "OK", "just right". The quietest of the ten so far: the thought is there, the surprise is small.

**X8. Potholes (95).** Roads with holes that one ball can only fall into, and a last wall that no ball can climb. The thought is *lose some*: the wind throws a ball against a slanted ceiling, it falls back through the times two
line and rolls down into the wind again, so one ball goes round for ever and doubles each time, up to 36. The heap itself presses the button, the first ones out fill the holes, and the rest roll over them. The holes and the wall can be
read, the crowd is the surprise. The funnel comes last, because big balls are too heavy for the wind, and only big ones fill the last room to the top. A run takes 25 to 30 seconds, so the level has its own time limit (`seconds`).
Played: won in 11 minutes and 29 tries, with the lamp, 3 stars, "Good", "just right". It stuttered when the heap grew, and the tips were too long. Both are fixed.

**X9. Return to Sender (92).** Traps of three sizes on one road. The ball has to fall into each of them once and into none of them twice, so it goes round three times: small, itself, big. One funnel does it all, because
from the right it makes things smaller and from the left bigger. The teleport is what makes the ball come back. The middle trap is there twice, one step lower each time: a ball that hops over the first one falls into the second.
Played: won in 6 minutes and 11 tries, with the lamp, 3 stars, "Wow", "just right", more like this. What they liked was the hidden rule underneath.

**X10. Three Left Feet (96).** Three rooms, and in each somebody who can only walk when the world turns over. Nobody can do it alone: the button is always in the room of somebody else. The ball lifts the bowling ball, the bowling ball
drops the ball, and then both are stuck and everything is still, except the balloon, because it moves when they rest. The board has a piece of ceiling that slopes the wrong way, and the planks
are ceilings, never floors.

**X11. Sorry, Taken (97).** The barrel is taken, twice, and it stands in a room without a way in. A magnet gets the bowling balls out of it and then hangs there holding them, right over the barrel. The thought: *a magnet never lets go,
so its catch must not arrive*. With a teleport in between, pull and teleport are a cannon, and it shoots both balls up two screens. There they have to get over a wall, and the obvious place for the second magnet, above the wall,
pulls them up to the very edge and keeps them. It belongs *under* the teleport they fall into: pulled down, they fly out twice as high. They open the door, and your ball goes in where they came out. So what stood in the way opens the way,
and the muzzle of the cannon is the door. Without the magnet under it the climb ends 80 short of what the wall asks for, with it 80 above, so there is room for easy hands: 100 of 100 with everything 8 and 5 degrees off.

**X12. Mind Your Step (98).** Four purple buttons on the only road, and a ball that must not touch a live one. A button works once, so the accidents are had early. The bowling ball sets off the first, is thrown home, and the balloon
falls down the same road to the next. They take turns until nothing is left to go off, the bowling ball gives the all-clear, and the ball rolls over four dead buttons. The funnel makes the two thin enough to pass each other. The trampoline
throws nobody: it is a lid on the chimney.

**X13. Out of Order (99).** Ball and barrel hang side by side, and between them lies a way of two screens down and up again. The only thing that goes up is the balloon, and the balloon is always upstairs already. The thought: *it is
too weak for the bowling ball, and that is just right*. With the bowling ball on its head it sinks to the bottom, somebody takes the bowling ball off, and the ball gets on. Going Up had the same pair and the opposite thought. The bowling ball
looks as if it belonged on the button, where it opens the door to an empty shaft, or on the glass, where it breaks the one thing the ball could break itself: after the ride it falls through the funnel, and big it is heavy enough. The magnet right next to the
way out keeps what it catches, so it stands outside, behind a wall, where it pulls just enough. Not played yet.

**X14. Man Overboard (101).** Your ball has to cross a lake, and a ball that falls into it stays there. Two bowling balls go first, and the thought is that they do not both have to arrive: *one has to go under so that the other can walk*.
The frost button lies on the floor of a little pool under a roof, and frost takes all the water on the board at once. So while the left bowling ball is still in the air, the right one sinks, freezes itself in, and the other comes down on ice.
It opens the cage, and your ball goes the same way. The obvious place for the magnet, over the pool, holds the bowling ball a finger above the water for ever. It belongs *under* the pool, where it can never get its catch.
The plank is no bridge, it is too short for the lake and belongs up under the cage, and there is no room for the funnel at the last button, which a small ball rolls under, with three stars, past the barrel.
Three tools work in the first three seconds and again at the end: the trampoline throws the bowling ball and then your ball. 195 of 200 with everything 8 and 5 degrees off.

**X15. Sit, Stay (100).** The balloon has to come all the way down, so the world has to be upside down for five seconds, and everybody who flies away in that time spoils it. The thought: *hold each thing with its own glue, and turning the world over does
nothing*. Wind from above pins your ball in its nest, right under a purple button that would turn the world back at once. A magnet under the cup pins the bowling ball that set it all off. The obvious place for the magnet is the blue button upstairs, where it
does pull the two other bowling balls to where they should go. Then the balloon falls into the empty cup, and that is the end. What has to fly does: the two bowling balls in the drain shoot up to the top, a plank turns them aside, and when the world comes back they land on the button of
the nest. Bowling ball, balloon and your ball all take the same road, and the last two go over the back of the first. 99 of 100 with everything 8 and 5 degrees off.

What building these taught:

- **Nothing on the board may show where a tool goes.** A narrow neck asks for a funnel, a pile of popcorn for a hot plate. The bits do not see this. Before a level is done, look at the empty board
  and ask of each tool: which shape is pointing at its place? In Bad Timing the doors are whole floors, not gaps, and the first star moved because it marked the plank.
- **The obvious place for at least one tool is wrong**, and it fails where the player can see why.
- **A lock against a way around must not give the answer away.** The neck in Handle with Care was added late to stop one. Change the time or the distances instead: here longer rooms
  did it, and a fixed teleport that leans, so that a ball coming back flies off and cannot wait by bouncing between the two.
- **More room around the answer than X1 has.** The player's own win in X1 held in 4 of 40 tries when it was moved by 1 px; here 99 of 100 tries with every tool up to 3 px off win. A hard thought does not need a tight fit.
- **Look for the level without its middle.** The ball used to beat the lake into the barrel, so frost was not needed at all. And one tool in the shaft held the water up long
  enough. A bend above the barrel closed both. It needs a gap at the wall, or water
  stays under it and freezes in the ball's way.
- **A full wall is the best lock.** With a board cut in two there is hardly any way around: everything on the right has to be made there.
- **Let no two helpers race.** In the first draft one bowling ball opened a trap that the other had yet to cross. A door should be opened by whoever comes by last.
- **Wind stops at a closed door** and at a pane that is still whole, since X5 to X10. Before that a fan below the ball blew it out of its cage through the door, and nobody expects that.
- **Solve the first half, then hunt.** The shortcut hunt rarely gets past two tools. Fixing half the answer and trying one tool everywhere in the rest found 20 ways around it had missed.

- **Never let a tool stand low enough to do two jobs.** In Handle with Care the funnel, slanted and right above the glass, made the ball small and slow at once, and the plank was not
  needed. The long hunt found it on the second run. No floor could stop it. A neck above that place did, because only a small ball fits through. Hard Water had the same: a slanted funnel
  high up made the ball big and threw it on the first button. A narrow gap *above* the button did not help, the funnel just moved below it. *Under* the button it does: a ball that is big
  already gets stuck there. The gate belongs after the place where the second job is done.
- **Shake the water too.** Hard Water won 95 of 96 tries with the tools moved, and 33 of 60 with the lake moved by a twentieth of a pixel. A meter that leaves something out says all is well.
- **The last drops decide.** They float a ball above its button, they freeze into a lid. A drain belongs right under the thing that has to come down.
- **A gap can lock a tool out.** In Mind Your Step the bowling ball could be put straight into the chimney, and then the funnel did as the lid and the trampoline was not needed. Now the chimney is a little too narrow for a ball that is not small yet.
- **Leave out each tool, every time.** In Three Left Feet one plank did nothing at first, then the other one did nothing, and twice the balloon was not needed. The answer won 48 of 48 each time. A tool without a job gets a new job,
  or goes.
- **Put one tool everywhere and leave out another.** The random hunt found 4 ways in 211,714 tries in Return to Sender and 19 in 180,568 in Three Left Feet. Nearly all were one place each, sure every time: a teleport flat
  against a thin wall let the ball out on the other side (a fault of the engine, now fixed for every level), and an open space over a tooth let the ball skip a room. Going through the board tool by tool, with each of the others missing,
  finds such a place in minutes.
- **Leave a tool out 200 times, not once.** Ship in a Bottle lost without its funnel in the test, and won 6 of 80 times when everything moved by a hair: the ball slipped in with the last of the water. Ten more units of board made it 0 of 200.
- **The lamp must not leave a doubt.** Two tools with the same outline look the same in it. They are drawn as they are now: bowling ball, balloon and copier.
- **An open space without a job is a way around.** Close it before looking for anything cleverer.
- **What nearly works for one ball can be sure with thirty.** One ball over a wall is luck, and a room that fills up is not. But look at the last step: big balls got stuck between the barrel and the wall beside it.
- **Move every tool at once.** Each tool alone could be 10 off and still win, and the robot, 10 off with two of them, lost every time. In Potholes 21 of 100 such runs won at first, in Return to Sender 14. A wider place for the fan, a second trap and
  an answer in the middle of its own room made 79 and 58 of them. Fussy hands are no part of a hard level.
- **An engine that keeps moving beats one that keeps still.** A ball that hovers right on the times two line doubles too, but two of them come to rest side by side, and that is the end of it. Round and round never stops.
- **A crowd jams like sand.** Any gap under three balls wide holds up a heap. Give it more room than it seems to need.
- **Two round things in a tube sort themselves when the tube leans.** In a straight shaft the ball sat left or right of the balloon by luck, and at the top it fell back beside it in 12 of 20 tries. Lean the last part by 13 to 19 degrees: what is heavy lies on the lower wall, what floats on the upper
  one, and the ball gets off on the right side in 20 of 20. Two on top of each other also sink down any straight shaft, and wedge on the edge of a hopper.
- **A grid keeps tools out of a shaft without a grille.** In a shaft 50 wide with its middle on a 5, no square of the grid lets a bowling ball or a balloon in, and both pass through on their own.
- **Turn a wedge into a chute.** Wherever two round things can lean on each other they will. Fill the gap beside the barrel.
- **After every change of the board, hunt again.** Hard Water had 23,000 runs without a way around it. Then the drain moved, and the next 20,000 found 420: a plank on end beside the lake kept a corner free of water.
  What closed it was a simpler board: the basketball, the hole and the barrel on one straight line, so that every other place is no use.
  Then only the still water was put right, and the hunt after that found a funnel leaning in the opening to the lake, where the lower plank should have been. A wedge on the wall above
  throws the ball away from there: 350 of 6,400 funnels got it across before, 0 of 6,900 after.
- **Look at it in the game before you fall in love with it.** The barrel is drawn in front of what is in it. The whole opening of Sorry, Taken, a barrel that is taken, could not be seen. A second bowling ball on top says it, and comes out as a surprise.
- **A cage that fits the ball and nothing else** is the cheapest lock. In the first draft of Sorry, Taken the ball waited on a long shelf, and a teleport on that shelf took it straight to the barrel, where lying on a full one counts.
- **Give a pull some way to work on.** A magnet under a teleport gives speed only to what falls towards it. On a flat floor the bowling ball rolled up, bumped and crept in. Above a deep pit it gains 170 units of height, every time.
- **Luck must not press a button.** The last button of X5 hung so close to where the ball falls that a bounce could press it, and the magnet was not needed. Now it hangs where only the magnet
  brings the ball, and without the magnet the ball plugs the barrel, which asks the question.
- **Count wins, not signs of a win.** A quick meter that looked for "button pressed and ball big" said 0 of 17,627 while 82 places under the gap won. One look around a single lucky win found them.
- **A pool is given by its bottom.** Set too high, its water is caught in the middle of its fall, with a notch under the ball. Look at the still picture, not only at the run.
- **Watch the obvious answer, not only the right one.** With the bowling ball too small, the run used to end half a second before the lake froze. The player would never have seen the lid, and the lid is the question.
- **One more of something can be simpler than a tool that makes one.** The first draft of Man Overboard had one bowling ball and a times two line. Its two halves are 46 apart and drift, and one trampoline beside them had to throw the one and spare the other: 55 of 100
  at best. With two bowling balls, 82 apart, and a plank in the tray instead, it was 97.
- **Let things that have to stay be stepped on.** In the first draft of Sit, Stay a plank was as good as the magnet: a lid over the pit, and the bowling ball fell back in by the time your ball came. Now the balloon walks over it while the world is still upside down, so it has
  to be in its place the whole time.
- **A lid on a button says "later".** The button of the nest was free at first, a bowling ball on it let your ball out at once, and your ball did the work of the bowling ball. Under a board that goes when the blue button is pressed it can only be reached in the right order, and it gives nothing away.
- **Hunt the first step dry.** Water is most of the work of a run. Whether anything gets to the first button without a tool can be asked without water and stopped after five seconds, ten times as many places in the same time. What gets there is then run in full.

## The seven chapters

<!-- curve -->
Measured. "Meets" is what the player sees for the first time.

**1. First machines**: 3 at the start, 12.6 at the peak, 6.9 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 1 | Wake-Up Call (46) | 3 | 1 | 1 | bowling ball, steel balls, bucket, trampoline |
| 2 | Doorbell (25) | 7.1 | 1 | 1 | button |
| 3 | Deep End (54) | 7.3 | 1 | 2 | plank |
| 4 | No Entry (36) | 3.2 | 1 | 1 |  |
| 5 | China Shop (47) | 8.2 | 1 | 1 | glass |
| 6 | Crosswind (10) | 12.6 | 1 | 2 | fan |

**2. Chain reactions**: 6.6 at the start, 14.3 at the peak, 10.9 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 7 | Locked Lid (42) | 6.6 | 1 | 1 |  |
| 8 | Mind the Gap (52) | 8.5 | 1 | 1 | dominoes |
| 9 | Fresh Air (51) | 10.3 | 1 | 2 | balloon |
| 10 | Road Works (33) | 13.6 | 1.6 | 2 |  |
| 11 | Chain Reaction (12) | 12.2 | 1 | 2 | seesaw |
| 12 | The Big One (24) | 14.3 | 2.1 | 3 |  |

**3. Belts and teleports**: 3.9 at the start, 16.6 at the peak, 10.9 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 13 | Big Jump (34) | 3.9 | 1 | 1 | teleport, belt |
| 14 | Thin Ice (41) | 6 | 1 | 1 |  |
| 15 | Tug of War (48) | 10.8 | 1 | 2 |  |
| 16 | Long Way Home (57) | 14.8 | 1.9 | 2 |  |
| 17 | After You (49) | 13.5 | 1 | 2 |  |
| 18 | Master Class (45) | 16.6 | 2 | 3 | flap |

**4. Magnets and doubles**: 10.7 at the start, 18.3 at the peak, 14.3 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 19 | Too Light (61) | 10.7 | 1 | 2 | times two |
| 20 | Big Brother (59) | 13.1 | 1 | 2 | magnet |
| 21 | Last Straw (77) | 16.7 | 1 | 3 |  |
| 22 | Clockwork (50) | 12.6 | 2 | 2 |  |
| 23 | Double Shift (60) | 18.3 | 1 | 3 |  |

**5. Upside down**: 9.3 at the start, 19.8 at the peak, 13.3 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 24 | New Rules (62) | 9.3 | 1 | 2 | gravity |
| 25 | Short Fuse (64) | 10.6 | 1 | 2 | crates, dynamite |
| 26 | There and Back (63) | 11.5 | 1 | 2 |  |
| 27 | Hang On (65) | 13.5 | 1 | 2 |  |
| 28 | Round Trip (75) | 19.8 | 1 | 3 |  |
| 29 | Better Half (66) | 9.5 | 1.8 | 2 |  |
| 30 | Upstairs (76) | 19.2 | 2.9 | 3 |  |

**6. Water and frost**: 6.2 at the start, 19.3 at the peak, 12.6 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 31 | Cold Feet (71) | 6.2 | 1 | 1 | frost, water |
| 32 | Half Full (67) | 10.8 | 1 | 2 |  |
| 33 | Fair Share (70) | 10.8 | 1 | 2 |  |
| 34 | Bath Time (80) | 14.1 | 1.5 | 2 |  |
| 35 | Leaky Ceiling (81) | 14.5 | 1.6 | 3 |  |
| 36 | Moving Day (82) | 19.3 | 2 | 4 |  |

**7. Heat and size**: 9.1 at the start, 23.6 at the peak, 17.0 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| 37 | Second Helping (72) | 9.1 | 1 | 2 | popcorn, hot plate |
| 38 | Fitting Room (68) | 11.9 | 1 | 2 | funnel |
| 39 | Movie Night (69) | 14.8 | 1 | 2 |  |
| 40 | Small Beginnings (74) | 19.4 | 1.8 | 3 |  |
| 41 | Going Up (83) | 18.3 | 2 | 3 |  |
| 42 | Hot Pursuit (55) | 22.1 | 2 | 3 |  |
| 43 | The Works (84) | 23.6 | 2.9 | 4 |  |

**X. The impossible ones**: 31.6 at the start, 35.6 at the peak, 28.0 on average

| | Name | Bits | Screens | Tools | Meets |
| --- | --- | --- | --- | --- | --- |
| X1 | So Close (85) | 31.6 | 3 | 4 |  |
| X2 | Sink or Swim (86) | 24.3 | 2 | 4 |  |
| X3 | The Other Side (87) | 33.1 | 2.1 | 4 |  |
| X4 | Bad Timing (90) | 23.9 | 2.3 | 4 |  |
| X5 | No Parking (94) | 17.7 | 2.3 | 4 |  |
| X6 | Ship in a Bottle (93) | 19.5 | 2.2 | 4 |  |
| X7 | Mix-Up (91) | 32.4 | 2.6 | 4 |  |
| X8 | Potholes (95) | 31.4 | 2.5 | 4 |  |
| X9 | Return to Sender (92) | 32.6 | 2 | 4 |  |
| X10 | Three Left Feet (96) | 26.1 | 2 | 4 |  |
| X11 | Sorry, Taken (97) | 33.1 | 2.1 | 4 |  |
| X12 | Mind Your Step (98) | 29.1 | 2 | 4 |  |
| X13 | Out of Order (99) | 23.8 | 2 | 4 |  |
| X14 | Man Overboard (101) | 35.6 | 2 | 4 |  |
| X15 | Sit, Stay (100) | 25.5 | 2 | 4 |  |
<!-- /curve -->

Where the ruler and the player do not agree: Small Beginnings measures 19, and the player had it in 4 tries, so it stands where a breather belongs.
Hot Pursuit measures 22, and took 2 tries: watch it in the next round.
Chain Reaction measures 12, and took them 39, because it was fussy (see below).

Not used any more: Wrong Side (53), a second level about belts, and Handle with Care (88) and Hard Water (89) from chapter X.

## The new levels

| | Name | The thought |
| --- | --- | --- |
| 21 | Last Straw (77) | A magnet *under* the bucket. The first real use of "it pulls through wood" |
| 28 | Round Trip (75) | A balloon sinks when the world is upside down, so one balloon presses both buttons |
| 30 | Upstairs (76) | A bowling ball falls down three screens to turn the world over. Then crates fall *up* three screens |
| 34 | Bath Time (80) | Steel thrown in the tub raises the water: the ball floats out |
| 35 | Leaky Ceiling (81) | A tub upside down holds water, and a ball floats *below* it |
| 36 | Moving Day (82) | A lake falls up through a teleport and rains into a bucket. The first with 4 tools |
| 41 | Going Up (83) | A balloon that went through the funnel is strong enough for a bowling ball |
| 43 | The Works (84) | Popcorn, steel, a marble that grows, glass, dominoes, gravity, a lake on the ceiling |

## Before a new level goes in

- [ ] Its row in the table exists first: chapter, place, bits, objects, pair (in chapter X the thought is what is new, so there no other level may have the same set of objects)
- [ ] The checklist in [level design](4-level-design.md)
- [ ] `npm run find-shortcuts -- <id>` finds no win without all tools, again after **every** change to the level
- [ ] The answer wins 40 of 40 when everything starts a hair off
- [ ] `npm run measure-levels`, then `npm test`: the curve still climbs
- [ ] The player's notes come back, and the table is corrected: what they found hard counts more than bits

## What building these taught

- **Nothing may start on a slope.** A heap of steel that waits on a slanted board looks wrong, and it is. It needs a gate, and something has to open it.
- **Let things settle first, and write down where they lie.** Then nothing twitches when the drop starts.
- **A ball coming to rest on calm water is luck.** Let the water fall into a bucket, or carry the ball over an edge.
- **Water finds each way out.** The ball in Leaky Ceiling only floats because the tub around it is closed on one side.
- **Random places do not find what a player finds.** Four of the eight new levels could be won without the tools that mattered: a plank under the tub,
  a teleport for the bowling ball in place of the water, a plank across the shaft. The old search left out one tool and tried random places. A player
  looks at what moves and puts something in its way, so `find-shortcuts` does the same, with any number of tools left out. It found all of them within 30 seconds.
- **Old levels leak too.** Crosswind, Road Works, Tug of War, Long Way Home and Double Shift were passed by every test and still had 86 to 387 ways around in ten seconds. A hole that is only just closed opens
  again when something moves by 5: close it with wood that stands in the way, then try the level with the parts moved a little.
- **The heavy thing must not come near the end.** In those levels the bowling ball could skip the middle. Give it its own lane, and let only the result of the machine leave it.
- **A few small pegs close a hole without a wall.** Water and balls pass, a plank or a bowling ball does not.
- **Many tries can mean a level is fussy, not hard.** Chain Reaction took the player 39 tries, and its answer won on none of its neighbour places.
  A board behind the barrel now gives it about four times the room, with the same thought.

- **A tool can do another tool's job if both only push the ball aside.** In the first draft of So Close the funnel also did what the plank was for, and a plank did what
  the belt was for. Moving things around did not help. What helped was giving every room a job that only one tool can do: a bridge over a gap, a throw over a wall, a change of size.
- **A slow ball makes a gap safe.** A fast one jumps it. Slow, it falls so far on the way over that only a bridge helps, and the bridge has room to be a little off.
- **Two walls that overlap let only a throw through.** A wall from above that ends lower than the one from below begins: a ball that falls or rolls cannot get by, whatever deflects it.
- **A cheat often arrives in another state.** With the funnel in the plank's place the ball came to the neck small and moving left. In the real answer it is still big there. A small
  pocket in the wall catches the one and never touches the other.
- **Search longer than feels needed.** One minute found nothing in this level, four minutes found six holes. Big levels get 240 seconds, after every change.
- **Close the dominoes in.** Any tool that fits next to a row can push it over before the drop.

[p]: https://www.gamedeveloper.com/game-platforms/reflections-on-difficulty-pacing-in-i-puzzledorf-i-
[k]: https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/
[f]: https://www.gamedeveloper.com/design/doing-difficulty-right-fractal-curves
[m]: https://www.engadget.com/2015/03/17/super-mario-3d-world-design/
[s]: https://www.gamedeveloper.com/design/lessons-from-suzy-cube-level-design-breakdown
