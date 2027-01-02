# Screens, touch and feel

## Numbers from Apple

- Controls used often: at least **44 x 44 pt**. Less important ones: at least 28 x 28 pt. ([Game controls][gc])
- Text: 17 pt by default, never under **11 pt**. ([Games][g])
- Keep clear of the Dynamic Island and the Home indicator. ([Game controls][gc])

## Rules

1. **Touch the thing itself.** Drag tools directly. Add a button only when a gesture cannot do it. ([Game controls][gc])
2. **The finger must never hide the tool.** From the tray, a tool floats above the finger.
3. **Easy to grab.** The touch area is larger than the drawing.
   The turning knob sits clear of the tool, on the side with room, so the finger does not cover what it turns.
4. **Say no gently.** A spot that is not allowed turns the tool red while dragging. Letting go returns it to where it was.
5. **Start playing at once.** No menus, sign-ups or permission questions before the first drop. ([Games][g])
   One tap on "Play" and a new player is in level 1.
6. **Show and hide with context.** ([Game controls][gc]) This is Apple's version of our "nothing without a purpose".
7. **Buttons react visibly, audibly and by touch.** ([Game controls][gc])
8. **Never by colour, sound or vibration alone.** ([Accessibility][a])
9. **Honour Reduce Motion.** The opening demo, the machine on the home screen and the pulsing button hold still when it is on. No opening circle, and the home screen does not tilt. ([Accessibility][a])
10. **Offer another way to drag.** Apple asks for an alternative to drag and drop ([Drag and drop][d]).
    *Not built yet.* The idea: tap a tool, then tap the board.

## Tall boards

How the view slides and follows is in [Chapter 2](8-chapter-2.md).
*Not built yet:* a still view of the whole machine for Reduce Motion. For now only the opening slide is left out.

## The menu

| Page | What is on it |
| --- | --- |
| Home | The name in wooden blocks, today's small machine (see below), and on a bench under it, where the thumb is: **Continue** with the next level's name, then Levels, Settings and New game |
| Chapters | One wide card for each chapter: picture, name, levels won, stars. Tap one to see its levels |
| A chapter | Only that chapter's levels, each a small picture with its stars. The one to play next has a red frame |
| Settings | Sound, vibration, ghost trail, a switch that opens all levels for looking around, and one that shows the speed (decide before release if the last two stay) |

- A new player sees one big "Play" and no "New game", because there is nothing to start over.
- New game asks first, and the big red button is the safe answer.
- A locked chapter says what opens it. Locked levels show a padlock and a number, so there is always something ahead.
- The button inside a level leads back to its chapter.
- Any win opens the next level, with any number of stars. The challenge is in the stars, never in getting through:
  Cut the Rope found that people who got stuck left ([Game design](3-game-design.md)).
- *Known risk:* there is no way past a level that a player cannot solve. An earlier version opened the next one after 5 misses.
  Now a [hint lamp](10-chapter-4.md) comes after three misses. Each tap says a little more: the question (`clue`), the idea, then one
  tool at a time. The card closes with "Got it" or by touching a tool. The red mark where a run stopped waits for the third miss too.
- A tool that turns may stick out half over the sides and the top. Balls may not, and nothing sticks out below.
- The first landing of a bowling ball on a trampoline always gives a clear bounce, also after a short fall: it looked dead before.
- The pictures come from the real game: run `scripts/level-pictures.mjs` after changing a level. A test complains when they are old.

### The home screen is a toy

It is a workshop wall with a small machine on it, and the machine is another one each time. Ten scenes are in `src/levels/home.ts`:

| Scene | What it shows by itself | What the tilt does |
| --- | --- | --- |
| Top Shelf | A bowling ball drops on a seesaw and throws a basketball into the barrel | The letters march off the shelf, one after the other |
| Tower | A bowling ball rolls down and knocks at the foot of the name. It holds, just | The tower falls over |
| Domino Street | Two rows of dominoes, one starts the other, and a ball in the barrel | Everything slides to one end |
| Ball Pit | A crate opens and pours 17 balls over the name | The heap rolls from wall to wall |
| Hourglass | The sand runs when you come in | Turn the phone over, and it runs back |
| Stairs | A ball hops down the letters into the barrel | All five letters leave their steps |
| Scales | Two balls come down, and the name tips right, then left | The name slides off the end |
| Bridge | A bowling ball takes one leg of the bridge away | Balls and crates run to the other end, and a steep tilt takes the name off it |
| Balloons | Five balloons go up on their strings | They all lean the other way |
| Strings | The first letter swings and knocks the last one out | Everything hangs the way the phone is turned |

- **Which scene comes next** is drawn from a shuffled bag (`src/game/bag.ts`), so none comes back within three others and all ten are seen
  soon. The very first start has Top Shelf. Each can also be the other way round, and there are three sets of balls.
- **The light goes with the clock**: a window's light until 11, plain daylight, and a lamp from 6 in the evening until 5.
- It changes at each start of the app and after a visit to a level, always while another page covers it. After a look at Settings or the
  list of levels, everything lies where the player left it.
- The name can be read from left to right, or down, at each start. Nothing moves and nothing tilts for a second and a half (only the sand runs).
- **Tilt is the main toy.** Things begin to move within a quarter of a second at 10 degrees. A ball crosses the screen in 2.1 seconds at
  10 degrees, 1.6 at 15 and 1.1 at 30. Upside down, all of it falls to the ceiling. How far the phone leans back does not matter.
  The first version needed 12 degrees and pulled softly. The player saw things move, "but so slow and so not obvious".
- A plumb bob hangs from the ceiling and shows each degree at once, and the shadows move with it. So the player learns about the tilt without a word.
- Whatever is loose can be picked up and thrown. A block swings from the place where the finger holds it. A bowling ball can be hung on its
  nail again, and a tap lets it go.
- **Nothing happens that could not happen on a table.** Nothing appears, vanishes, floats without a balloon or goes back by itself. An
  earlier version had balls out of thin air, letters that flew home and a machine that was only a film. It looked dumb.
- A ball in the barrel gets the same sparks and bell as a win. It stays there until it is taken or tipped out.
- The one exception: a thing in the hand passes in front of the shelves. Without that, no letter could be pulled down.
- With Reduce Motion nothing tilts or starts by itself, but the sand. A tap on what hangs there lets it go.

## Inside a level

The header holds the way back to the levels, the name and the stars. There are no arrows to other levels.
Going back by a swipe from the edge is off, because players drag tools there.

## The party after a win

- The ball lands first. The window comes 0.7 seconds later, so nobody misses the catch.
- The stars slam in one by one, each with its bell, and confetti flies. More stars, more confetti. With all three, light rays open behind the window.
- "Next level" is the biggest button. "Replay" and "Levels" sit below it.
- With a star missing, one short line says how many are left. With all three it is a cheer. When the [lamp](10-chapter-4.md) took one, it says so.
- The last level of a chapter says so and names the next chapter.
- With Reduce Motion on there is no confetti and the stars are simply there.

## How it feels

| Moment | See | Hear | Touch |
| --- | --- | --- | --- |
| Pick up | Tool grows and lifts | | Light tap |
| Move one grid step | Tool clicks into place | | Tick |
| Turn one step (5 degrees) | Tool turns with the finger, knob grows | | Tick |
| Let go | Settles | Wood knock | Medium tap |
| A level opens | A dark screen opens in a circle around the ball | | |
| Fast ball | A streak behind it. **Fire** from about 6 metres a second: from then on it breaks glass | | |
| Any hard landing | Ball flattens, dust from wood, sparks from iron | | |
| Glass breaks | Chips fly | Crack and tinkle | Heavy tap |
| Bounce | Mat bends and springs back | Rubber boing | Heavy tap |
| Bowling ball lands | | Deep, heavy thud | Heavy tap |
| Domino or marble knocks | | Tiny click, never more than about 11 a second | |
| Star | Grows, spins and flies to its place at the top | Brass bell | Sharp tap |
| Catch | Barrel dips, a ring and brass sparks | Rising chime | Success |
| Party | Stars pop in one by one, confetti | A bell for each star | Sharp taps |
| Miss | Ball returns, ghost trail stays | Soft thud | Soft tap |

Sound follows the iPhone's silent switch and does not stop the player's own music.

[g]: https://developer.apple.com/design/human-interface-guidelines/designing-for-games
[gc]: https://developer.apple.com/design/human-interface-guidelines/game-controls
[a]: https://developer.apple.com/design/human-interface-guidelines/accessibility
[d]: https://developer.apple.com/design/human-interface-guidelines/drag-and-drop
