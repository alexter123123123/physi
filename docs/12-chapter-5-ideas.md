# Ideas for chapter 5

**The player picked all eight.** What became of them is in [chapters 5 and 6](13-chapters-5-and-6.md).

The third playtest: Second Floor, Pass It On and Long Way Home came back as Fun, not Wow. They reuse tricks the player had already met. The
levels called Wow show something for the first time. So the next chapter needs new objects, not bigger machines.

Eight objects were drawn as small moving tests with real physics. The player picks.

| | Object | What it does | First surprise |
|---|---|---|---|
| 1 | Water | Pours, fills, spills over. The basketball floats, the bowling ball sinks | To lift the ball, flood the room |
| 2 | Upside-down switch | Everything falls up | The ceiling is the floor |
| 3 | Times two line | Whatever crosses it comes out twice | One marble moves something heavy |
| 4 | Dynamite | A fuse, then a blast | The blast is a lift |
| 5 | Frost button | Turns water into ice. Needs water | A lake becomes a road |
| 6 | Giant ring | Small things get big, and the other way round | Glass that held it breaks |
| 7 | Magnet | Pulls the bowling ball, not the basketball | Steer one ball and not the other |
| 8 | Popcorn | Swells when heated | A handful fills the pot |

The tests are in [design/new-objects](../design/new-objects): `npx tsx design/new-objects/out.ts "" scenes.json` runs with a list of scene names (all by default) and
writes the frames, `draw.js` draws them, and `index.src.html` is the page (`draw.js` goes in at the marked line).

## What the tests showed

- **Water** is 760 drops that push each other apart (Clavet, 2005), not circles in Planck: those pile up like marbles. The lift on a ball is
  calculated from how much of it is under water. Without that, the stream drags the ball around.
- 8 seconds of water take about 6.5 seconds in the iPhone's engine on a computer. That is too close. Before any water level is built: fewer
  drops, faster code, and a test on a real phone.
- **Popcorn** is slow too: 70 kernels that grow into each other.
- The times two line took 2.3 seconds for 6 seconds of play in the same engine. The other five were not timed there. Frost needs water, so it has the
  same problem.
