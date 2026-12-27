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

## Checklist for every level

- [ ] The idea fits in one sentence, and no earlier level showed it
- [ ] The previous level's answer does not work here
- [ ] Every object has a job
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
