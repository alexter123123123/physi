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
6. **Show and hide with context.** ([Game controls][gc]) This is Apple's version of our "nothing without a purpose".
7. **Buttons react visibly, audibly and by touch.** ([Game controls][gc])
8. **Never by colour, sound or vibration alone.** ([Accessibility][a])
9. **Honour Reduce Motion.** The opening demo and the pulsing button hold still when it is on. ([Accessibility][a])
10. **Offer another way to drag.** Apple asks for an alternative to drag and drop ([Drag and drop][d]).
    *Not built yet.* The idea: tap a tool, then tap the board.

## Tall boards

How the view slides and follows is in [Chapter 2](8-chapter-2.md).
*Not built yet:* a still view of the whole machine for Reduce Motion. For now only the opening slide is left out.

## Moving between levels

- After a win the big button goes to the next level, and "Try again" sits beside it for anyone chasing stars.
- Any win opens the next level. Stars never lock anything.
- Small arrows beside the title lead to levels already reached. They are hidden when there is nowhere to go.
- After 5 misses the arrow to the next level appears, so nobody is stuck for good.
- The game opens on the level you left. Hints stop once a level has been won.

## How it feels

| Moment | See | Hear | Touch |
| --- | --- | --- | --- |
| Pick up | Tool grows and lifts | | Light tap |
| Move one grid step | Tool clicks into place | | Tick |
| Turn one step (5 degrees) | Tool turns with the finger, knob grows | | Tick |
| Let go | Settles | Wood knock | Medium tap |
| Bounce | Mat bends and springs back | Rubber boing | Heavy tap |
| Iron ball lands | | Thud with a metal ring | Heavy tap |
| Domino or marble knocks | | Tiny glass click, never more than about 20 a second | |
| Star | Pops and fills in at the top | Brass bell | Sharp tap |
| Catch | Basket dips, brass sparks | Rising chime | Success |
| Miss | Ball returns, ghost trail stays | Soft thud | Soft tap |

Sound follows the iPhone's silent switch and does not stop the player's own music.

[g]: https://developer.apple.com/design/human-interface-guidelines/designing-for-games
[gc]: https://developer.apple.com/design/human-interface-guidelines/game-controls
[a]: https://developer.apple.com/design/human-interface-guidelines/accessibility
[d]: https://developer.apple.com/design/human-interface-guidelines/drag-and-drop
