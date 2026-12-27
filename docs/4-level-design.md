# Level design

## Principles

1. **One idea per level.** Write it as a sentence first. Level 1: "turn the trampoline to send the ball sideways."
2. **Find an interaction, then force it.** Play with two tools until something interesting happens, then build the level where
   that is the way through. ([Traynor][t])
3. **As easy as possible while still showing the idea.** Remove steps, tools and empty space until it breaks. ([Traynor][t])
4. **Take away what is not needed yet.** Early levels hide controls the player has not met. ([Cornell][c])
   Never take away the thinking: a tool that arrives already turned the right way solves the puzzle for the player.
5. **Teach by doing.** ZeptoLab saw that most people skip tutorial text, however short. ([Voinov][v])
6. **Vary the difficulty.** If every level is harder than the last, players think they are getting worse. After a hard one, give an
   easier one that lets them show off. ([Puzzledorf][p])
7. **A twist breaks an assumption** that earlier levels built up. ([Cornell][c])

## Checklist for every level

- [ ] The idea fits in one sentence
- [ ] Every object has a job
- [ ] Doing nothing misses
- [ ] The checker finds a winning area, not a single lucky spot
- [ ] 3 stars needs more care than winning, but not luck
- [ ] The first obvious try fails in a way that points towards the answer
- [ ] Someone new solved it while we watched in silence

Level 1 in the checker, with the trampoline straight under the ball: 108 of 1,005 height and turn combinations win, and 9 give
3 stars. Flat, or turned the wrong way, never wins. At 10 degrees there are 13 winning heights in a row.
Steep turns from 50 to 60 degrees also win at many heights, with fewer stars, because the ball rolls off the mat. That is a fair
second solution.

Level 2, the same way: 42 of 1,005 win and 6 give 3 stars. Nothing higher than 250 wins, because a short drop cannot throw the
ball that far. From 250 down to 390, a 20 degree turn wins every time. The basket hangs high to tempt players into placing the
trampoline high as well, and the ghost trail then shows the ball falling short.

```bash
npm run check-level -- 2
```

## Watching people play

- Watch from behind and say nothing. ([Voinov][v])
- Use new people each time, not puzzle experts, one or two at a time. Record the screen and ask them to think aloud. ([Traynor][t])
- A small stumble early becomes a wall later. Note every one. ([Traynor][t])

## Proposed teaching order

Levels 1 and 2 are built. The rest is a draft to discuss.

| Level | Idea | New |
| --- | --- | --- |
| 1 | The turn sets the direction | Trampoline, dragging, turning |
| 2 | A longer drop makes a bigger bounce | Nothing: same tool, new idea |
| 3 | A slope carries the ball | Plank |
| 4 | Show off: easy, roomy, satisfying | Nothing |
| 5 | Bounce onto a slope | First pair |
| 6 | Two bounces | Two trampolines |
| 7 | You do not need every tool | Fewest-tools badge |
| 8 | Breather | Nothing |
| 9 | Moving air | Fan |
| 10 | Everything so far | Nothing |

[t]: https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Traynor_Patrick_SystemCentricPuzzle.pdf
[c]: https://www.cs.cornell.edu/courses/cs3152/2013sp/lectures/24-LevelDesign.pdf
[v]: https://www.pocketgamer.biz/interview/24279/zeptolab-cto-efim-voinov-on-how-its-million-selling-cut-the-rope-was-inspired-by-a-yo-yo-ninja/
[p]: https://www.moddb.com/tutorials/reflections-on-difficulty-pacing-in-puzzledorf
