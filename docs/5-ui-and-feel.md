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
9. **Honour Reduce Motion.** The opening demo, the machine on the home screen and the pulsing button hold still when it is on. No shaking, no slow motion, no opening circle. ([Accessibility][a])
10. **Offer another way to drag.** Apple asks for an alternative to drag and drop ([Drag and drop][d]).
    *Not built yet.* The idea: tap a tool, then tap the board.

## Tall boards

How the view slides and follows is in [Chapter 2](8-chapter-2.md).
*Not built yet:* a still view of the whole machine for Reduce Motion. For now only the opening slide is left out.

## The menu

| Page | What is on it |
| --- | --- |
| Home | The name in wooden blocks that fall into place, a small real machine that plays by itself (see below), and under the thumb: **Continue** with the next level's name, New game, Levels, Settings |
| Chapters | One wide card for each chapter: picture, name, levels won, stars. Tap one to see its levels |
| A chapter | Only that chapter's levels, each a small picture with its stars. The one to play next has a red frame |
| Settings | Sound, vibration, ghost trail, and a switch that opens all levels for looking around (decide before release if it stays) |

- A new player sees one big "Play" and no "New game", because there is nothing to start over.
- New game asks first, and the big red button is the safe answer.
- A locked chapter says what opens it. Locked levels show a padlock and a number, so there is always something ahead.
- The button inside a level leads back to its chapter.
- Any win opens the next level, with any number of stars. The challenge is in the stars, never in getting through:
  Cut the Rope found that people who got stuck left ([Game design](3-game-design.md)).
- *Known risk:* there is no way past a level that a player cannot solve. An earlier version opened the next one after 5 misses.
  Now a [hint lamp](10-chapter-4.md) comes after three misses and can show the whole answer.
- The pictures come from the real game: run `scripts/level-pictures.mjs` after changing a level. A test complains when they are old.

### The home screen is a toy

- Touch an empty spot: a basketball appears under the finger. Let go to drop it, flick to throw it.
- Touch a letter block and it can be picked up and thrown. It hops upright again, or comes back from above.
- A ball thrown into the barrel gets the same light and bell as a win.
- On an iPhone everything rolls to the side to which the phone is tilted.
- The machine itself makes no sound; only what the player does is heard.

## Inside a level

The header holds the way back to the levels, the name and the stars. There are no arrows to other levels.
Going back by a swipe from the edge is off, because players drag tools there.

## The party after a win

- The last moment runs in slow motion (about a quarter of real speed), the view moves in on the barrel and the lights go down around it.
  A near miss gets the same treatment, so slow motion never gives away how it ends.
- The ball lands first. The window comes 0.7 seconds later, so nobody misses the catch.
- The stars slam in one by one, each with its bell, and confetti flies. More stars, more confetti. With all three, light rays turn behind the window.
- "Next level" is the biggest button. "Replay" and "Levels" sit below it.
- With a star missing, one short line says how many are left. With all three it is a cheer.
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
| Any hard landing | Ball flattens, dust from wood, sparks from iron, a small shake for heavy ones | | |
| Glass breaks | Everything stops for a blink, chips fly, the board shakes | Crack and tinkle | Heavy tap |
| Bounce | Mat bends and springs back | Rubber boing | Heavy tap |
| Bowling ball lands | | Deep, heavy thud | Heavy tap |
| Domino or marble knocks | | Tiny click, never more than about 20 a second | |
| Star | Grows, spins and flies to its place at the top | Brass bell | Sharp tap |
| Catch | Barrel dips, light rays, a ring and brass sparks | Rising chime | Success |
| Party | Stars pop in one by one, confetti | A bell for each star | Sharp taps |
| Miss | Ball returns, ghost trail stays | Soft thud | Soft tap |

Sound follows the iPhone's silent switch and does not stop the player's own music.

[g]: https://developer.apple.com/design/human-interface-guidelines/designing-for-games
[gc]: https://developer.apple.com/design/human-interface-guidelines/game-controls
[a]: https://developer.apple.com/design/human-interface-guidelines/accessibility
[d]: https://developer.apple.com/design/human-interface-guidelines/drag-and-drop
