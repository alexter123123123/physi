# Decisions

From the interview on 27 December 2026.

| Question | Decision |
| --- | --- |
| Inspiration | The Incredible Machine (1993) |
| Heart of the game | Start with "get the ball in the basket" puzzles. Later worlds grow into chain reactions |
| Player | Casual adults: one hand, 1-3 minutes a level, relaxed |
| Holding the phone | Portrait, tools at the bottom |
| Placing tools | Forgiving snap to a grid. Solving is about the idea, not nudging pixels |
| Turning tools | The player turns every tool, and the turn decides where the ball goes. Tools come out of the tray flat |
| Help | A ghost trail of the last try, which the player can switch off |
| Rewards | 3 stars on the path, plus a badge for using the fewest tools |
| Look | A "Workshop": wood, brass and rubber on drafting paper ([options](../design/art-options/style-options.png)) |
| Characters | None |
| Testing | Expo Go on an iPhone |
| Money, number of levels | Decide after level 1 is played |

After playing level 1 on an iPhone, the same day: the bounce, the difficulty and the dragging are right. Tools must not arrive
already turned the right way, and the drop-height ruler goes.

After level 2, the same day: stop adding levels without a plan. Research first, then every level must show something new. The
result is [Chapter 1](7-chapter-1.md).

After chapter 1, the same day: chapter 1 is right. The next one should be more complex, with longer chain reactions and more chaos.
Out of three drawn options (one busy screen, a tall workshop, a big board with pinch zoom) the tall workshop was chosen. See
[Chapter 2](8-chapter-2.md).

After the first big machine: go ahead with the rest of chapter 2. That machine moved from level 13
to level 21, because easier levels now lead up to it.

After chapter 2, the same day: a menu with the levels grouped by chapter and their stars, the next level opens only after a win,
a party window after every win, and no arrows between levels in the header. See [Screens, touch and feel](5-ui-and-feel.md).

The looks were chosen from pictures the same day: a [basketball](../design/art-options/balls.png), the
[dark old workshop](../design/art-options/parts.png) with walnut boards, iron fittings, a leather trampoline and a barrel, and none of the
[metal balls](../design/art-options/metal-balls.png). That became a bowling ball. The code still calls it `iron`.

On 28 December 2026: a real home screen (continue, new game, levels, settings), and a page with only the chapters before the page
with levels, because one long wall of levels looks bad and gets worse with every chapter. Everything must run smoothly, the party
first of all. Levels that are too simple or too like another go: five did. Buttons that switch things on and off and teleports were
asked for in [chapter 3](9-chapter-3.md).

Later that day, out of eight drawn objects for chapter 3: buttons, teleports, the moving belt and glass.

On 28 December 2026 the player kept the theme and turned down all three new looks. Only the coloured marbles had to go: they are small
steel balls now. (The code still says `marble`.) They also asked for [chapter 4](10-chapter-4.md) with tricky levels, and for a "wow" on the
home screen and in the game. What came of that is in [Screens, touch and feel](5-ui-and-feel.md).

The effects made the game lag on the player's phone. Smooth comes first: slow motion, freezing, shaking, zooming and the spotlight are gone,
and the rest was rebuilt to cost next to nothing ([Tech](6-tech.md)).

## House rule: nothing without a purpose

The first drawing showed a plank in the tray that level 1 never needed. It was rightly questioned. So:

- A tool is in the tray only if the level can use it.
- A shelf is on the board only if it holds something up, blocks something or guides the ball.
- A button is visible only when it does something. The ghost switch appears after the first try, because
  before that there is no trail to show.
- The fewest-tools badge appears only in levels where a tool can be left over. Every level in chapter 1 needs all its tools, so the badge is not built yet.

## Our own name and art

"The Incredible Machine" and its artwork belong to others. We borrow the idea of the genre, never the name,
graphics, sounds or puzzles. "Physi" is a working title.
