# Level design

## Principles

1. **One new idea per level.** Write it as a sentence first, in the level's `idea`. No two levels may share one.
2. **Find an interaction, then force it.** Play with two tools until something interesting happens, then build the level where
   that is the way through. ([Traynor][t])
3. **As easy as possible while still showing the idea.** Remove steps, tools and empty space until it breaks. ([Traynor][t])
4. **Take away what is not needed yet.** Early levels hide controls the player has not met. ([Cornell][c])
   Never take away the thinking: a tool that arrives already turned the right way solves the puzzle for the player.
5. **Teach by doing.** ZeptoLab saw that most people skip tutorial text, however short. ([Voinov][v])
6. **Vary the difficulty.** If every level is harder than the last, players think they are getting worse. After a hard one, give an
   easier one that lets them show off. ([Puzzledorf][p])
7. **A twist breaks an assumption** that earlier levels built up. ([Cornell][c])

## What the first full playtest taught us

Forty levels with forty different ideas still felt like filler: 31 of them gave one tool, and the only question left was where exactly
to put it. New is not the same as surprising. So a level now also needs:

1. **A wrong picture in the player's head.** It looks impossible, or it has an obvious answer that fails where everyone can see it.
2. **One thought that turns it around.** "The enemy can work for me", "it has to go first", "the machine can run again". If the thought
   is "a bit more to the left", there is no level.
3. **Easy hands once the head is there.** With the right thought, about a quarter of the sensible places should win. Hard to see, easy to do.
4. **A pay-off bigger than the move.** One small act, and a lot happens.
5. **Usually two tools,** which need each other.
6. **A third star worth another go:** on a way that only one winning setup in five to ten takes.
7. **A name that gives nothing away,** and a `clue`: the first thing the lamp says. It points at the question, not at the answer.
   Each thing the lamp says is one sentence on one line, 45 letters at most. A test checks it. How a level works in full goes in a comment or in these notes.

Look for shortcuts with random setups anywhere on the board, and see which links of the machine each win went through. In the first
draft of Wake-Up Call every single win skipped half of the machine, and it still looked right.

How hard a level should be, and where it goes, comes first: [Difficulty](14-difficulty.md).

## Checklist for every level

- [ ] The idea fits in one sentence, and no earlier level showed it
- [ ] The previous level's answer does not work here
- [ ] Every object has a job
- [ ] Every win goes through the whole machine: `npm run find-shortcuts -- <id>` finds nothing
- [ ] Doing nothing misses
- [ ] The checker finds a winning area, not a single lucky spot
- [ ] The stars are on or near the way to the basket
- [ ] The first obvious try misses by a lot, in a way that points towards the answer
- [ ] Someone new solved it while we watched in silence

Measure every level, or one level with a map of its winning spots:

```bash
npm run check-level
npm run check-level -- 2
```

## Watching people play

- Watch from behind and say nothing. ([Voinov][v])
- Use new people each time, not puzzle experts, one or two at a time. Record the screen and ask them to think aloud. ([Traynor][t])
- A small stumble early becomes a wall later. Note every one. ([Traynor][t])

## Teaching order

See [Chapter 1](7-chapter-1.md).

[t]: https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Traynor_Patrick_SystemCentricPuzzle.pdf
[c]: https://www.cs.cornell.edu/courses/cs3152/2013sp/lectures/24-LevelDesign.pdf
[v]: https://www.pocketgamer.biz/interview/24279/zeptolab-cto-efim-voinov-on-how-its-million-selling-cut-the-rope-was-inspired-by-a-yo-yo-ninja/
[p]: https://www.moddb.com/tutorials/reflections-on-difficulty-pacing-in-puzzledorf
