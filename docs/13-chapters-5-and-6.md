# Chapters 5 and 6: wild forces

> Written before the levels were put into seven chapters by difficulty. Level numbers here are the old ones; the number in brackets, where
> there is one, never changes. Which level is where now: [Difficulty](14-difficulty.md).

The player loved all eight objects from [the ideas](12-chapter-5-ideas.md) and asked for three things:

1. **Introduce them gradually**, over two chapters.
2. **Mix.** A new chapter is not a box with its own set of parts. Each level brings objects of all chapters together, in one neat machine.
3. **Think about the giant ring**: it may not be needed, or it needs a partner that makes things smaller.

They also saw three levels in chapter 4 as one and the same. So Second Floor (58) and Pass It On (56) went, and Long Way Home stayed.
**Never build a bigger version of a trick the player has already met.**

## Chapter 5, levels 22 to 29

| | Name | First time for | Mixed with | The thought |
| --- | --- | --- | --- | --- |
| 22 | Big Brother (59) | Magnet | belt, glass, trampoline | Take the bowling ball away and leave your own ball alone |
| 23 | Double Shift (60) | Times two line | bucket and gate, button, plank, trampoline | One bowling ball does two jobs |
| 24 | Too Light (61) | A loop | teleports, steel balls, bucket, trampoline | A teleport feeds the line with what it has just made |
| 25 | New Rules (62) | Upside-down switch | dominoes, plank, trampoline | Build on the ceiling |
| 26 | There and Back (63) | Turning over twice | crates, plank, trampoline | For a moment without weight, a ball jumps a wall |
| 27 | Short Fuse (64) | Dynamite | glass, crate, button, plank | Dynamite sets off dynamite, also through a wall |
| 28 | Hang On (65) | Blast against magnet | balloon, bucket and gate, trampoline | A push from the side tears a ball off a magnet |
| 29 | Better Half (66) | Two halves of one ball | dynamite, times two, switch, balloon, button | One half turns the world over for the other |

Each level has a test that its own trick happens, on top of the checks that every level gets. New in `src/levels/check.ts`: every tool is
needed, and in levels with crates or copies the answer still wins when the bowling ball starts a hair off.

## How the new things work

- **Magnet**: pulls steel in front of its poles, also through wood, and never the basketball. It holds on until something throws the ball off.
- **Times two line**: what crosses it comes out as two, side by side, up to 36 extra things in one run. Every basketball counts: one in the barrel is
  a win, and the run is lost only when all are.
- **Times two line through a wall**: the line fits through a gap that is too narrow for what crosses it. Then the copy comes out on the other side of the wall, and what
  crossed it stays on its own side. Both posts have to be clear of the wall.
- **Upside-down switch**: a purple button. All that is loose falls the other way. Pressed twice in one level needs two buttons.
- **Dynamite**: goes off when something hits it. Throws what it can see, breaks glass, and sets off other dynamite, also through walls.

## What the player said

**Wow:** Double Shift ("best level so far") and Too Light ("duping like crazy, infinity, so cool"). Both are about the times two line: one thing becomes
many, and it does not stop. Fun: 22, 26, 27, 28, 29. Only OK: New Rules. Water test: Fun, and at full speed on the iPhone (10.2 s for a run of 10.2 s).

- Better Half could be won without the times two line: a falling crate pressed the button that only the ball should reach. The crates are gone.
  **Checking that the answer needs every tool is not enough.** Search the whole board with each tool left out, and look at every win.
- The barrel is smaller (`BARREL` in `src/game/shapes.ts`): about two balls wide. A ball that comes to rest on a full barrel counts.
- Nothing pulses red any more as a hint.

## Chapter 6, levels 30 to 36

Water, frost, popcorn and **one funnel that works in two directions**: what goes in at the wide end comes out small, at the narrow end big. So
the ring that makes things bigger needs no partner. Turning it is the puzzle, as with the belt that runs both ways.

| | Name | First time for | Mixed with | The thought |
| --- | --- | --- | --- | --- |
| 30 | Half Full (67) | Water | times two, plank | The line makes more of anything, water too |
| 31 | Fitting Room (68) | The funnel | glass, bowling ball, button | The same tool twice, once each way round |
| 32 | Movie Night (69) | Popcorn | bowling ball, button, plank | Tilted, or from the side, one hot plate reaches both pots |
| 33 | Fair Share (70) | Water as a weight | bucket and gate, planks | A board under the tap splits the stream in two |
| 34 | Cold Feet (71) | Frost | button, plank | A stream that freezes in mid-air is a slide |
| 35 | Second Helping (72) | Popcorn that presses | teleports, times two, button, plank | Do not send the grains to the pot, send them back up |
| 36 | Small Beginnings (74) | A chain of all of it | funnel, times two, marble, glass, dynamite, water, plank | A small thing breaks the way for a big one |

## How they work

- **Water.** `src/game/water.ts` looks at each pair of drops once and keeps everything in flat rows of numbers. Only dense, slow water carries a
  ball: with lift in spray and in falling water, the ball hung in the stream. The barrel leaks; a full one lets nothing in. Only a barrel that stands on the
  floor of a lake stays full: it cannot drain a lake it stands in. All drops are one
  picture of soft stamps, made sharp by one colour filter (`src/ui/Flood.tsx`): one extra layer and no blur.
- **Standing water.** `pools` in a level: a lake that is there from the start and has settled before the first picture. Steel sinks in water and raises
  it, copies too, and a lake falls up when the world turns over.
- **Frost button.** Stops every drop where it is, in the air too, and makes one solid outline around them. Whatever round thing stands in the water keeps a
  little room, and one that has grown keeps more: the film of water that runs over it is no lid.
- **Hot plate.** Grains (`corn`) above it pop, grow and push each other up. At most 46 grains and popcorn together, whatever the times two line does.
- **Funnel.** Three sizes for a ball, one step at a time. A basketball or a marble that has grown breaks glass.

All seven are worked out in 0.1 to 5.1 seconds in the iPhone's engine on a computer, for 3 to 10 seconds of play. The two with popcorn are the slowest,
and even they never fall behind when nothing was worked out ahead.

- **Buttons.** A grain is too light to press one, popcorn is not.
- **The end of a lost run.** Water never lies quite still, and grains can go round for ever. So a run with either is over 5 seconds after the last
  thing that was new: a ball in a place where it had not been, a pop, a copy, a button. As long as the last trickle runs, a run is not over: it can still
  let a ball down on a button.

## What building it taught

- **A stream pulls floating things towards itself.** The surface flows back to where the water falls in. An eighth level, Lake View (73), was a ball
  crossing a lake against that. Every version hung on luck, so it is gone. The number 73 stays unused.
- **One win proves nothing with water.** The first Second Helping won here and lost in the browser: with starts a hair apart it won 62 times in 100.
  Start the answer 60 times or more, each a hair different, and rebuild below 95.
- **Each change needs the shortcut search again.** Ten more drops in Half Full, and the splash threw the ball across without the plank. A board above
  the gap stops balls that fly and lets balls that roll pass.
- **Time it in the iPhone's engine, not only in the browser.** A function that the browser has can be missing there.

## What the player said about chapter 6

**Wow:** Half Full ("Aha!", "Surprising") and Cold Feet ("so cool"). Fun: the other five, nothing lower, no hint used. Every run they watched to
the end came out the same here as on the iPhone, at full speed.

What changed after that:

- **Movie Night** was too easy ("but idea is amazing"): the gap between the pots gave the place of the plate away. Now the pots stand on a post, so a
  plate that lies flat reaches one of them only. Turning it is the thought.
- **Second Helping** was too easy: one hole, one ring to put under it. Now the fixed teleport is below and leans, and the tempting place, over the
  hot pot, gives ten grains and no more. The pot is split in two, or a teleport inside it does the work of a full pot.
- **Half Full and Cold Feet**: the player won with setups that won only 16 and 30 times out of 60 when all started a hair off. A good idea has to win
  clearly. Half Full went from 18 to 60 winning setups in 100 around the answer, Cold Feet from 19 to 37.
- **Lost runs** could go on for 25 seconds. The player stopped 12 of 32 runs by hand.
  Later a run ended too soon: see *When a run is over* in [Tech](6-tech.md).

What that taught:

- **Film the good ideas that lose.** In Half Full the board that was there against a shortcut wedged the ball in a quarter of all good setups.
- **No gap between a wall and the edge of the barrel.** The ball gets stuck on both. Put the wall right above the edge.
- **Try each tool flat, all over the board.** In one version of Second Helping a teleport that lay flat won in 57 of 81 places.
