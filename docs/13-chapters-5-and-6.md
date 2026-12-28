# Chapters 5 and 6: wild forces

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
- **Upside-down switch**: a purple button. All that is loose falls the other way. Pressed twice in one level needs two buttons.
- **Dynamite**: goes off when something hits it. Throws what it can see, breaks glass, and sets off other dynamite, also through walls.

## What the player said

**Wow:** Double Shift ("best level so far") and Too Light ("duping like crazy, infinity, so cool"). Both are about the times two line: one thing becomes
many, and it does not stop. Fun: 22, 26, 27, 28, 29. Only OK: New Rules. Water test: Fun, and at full speed on the iPhone (10.2 s for a run of 10.2 s).

- Better Half could be won without the times two line: a falling crate pressed the button that only the ball should reach. The crates are gone.
  **Checking that the answer needs every tool is not enough.** Search the whole board with each tool left out, and look at every win.
- The barrel is smaller (`BARREL` in `src/game/shapes.ts`): about two balls wide. A ball that comes to rest on a full barrel counts.
- Nothing pulses red any more as a hint.

## Chapter 6, the plan

Water, frost, popcorn and **one ring that works in two directions**: what goes in at one side comes out big, at the other side small. So the
ring needs no partner. Turning it is the puzzle, as with the belt that runs both ways.

**Water is ready.** `src/game/water.ts` looks at each pair of drops once and keeps everything in flat rows of numbers. 8 seconds with 960 drops
take 1.3 seconds in the iPhone's engine on a computer. The first draft took 6.5 seconds with 760. What the tuning showed:

- Only dense, slow water carries a ball. With lift in spray and in falling water, the ball hung in the stream.
- The barrel leaks. A full one lets nothing in, and the ball floats off again.
- All drops are one picture of soft stamps, made sharp by one colour filter (`src/ui/Flood.tsx`). That costs one extra layer and no blur.

The page `/water`, at the end of the chapter list, is a **test on the phone** and not a level of the game. It goes when chapter 6 comes.
