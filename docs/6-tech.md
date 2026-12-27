# Tech

| Part | Choice | Why |
| --- | --- | --- |
| App | Expo SDK 58 | The App Store version of Expo Go was 58.0.9 when this was set up. A newer SDK would not open in it |
| Physics | Planck 1.5 (Box2D in TypeScript) | Actively maintained, has joints for later chain reactions, stops fast balls passing through thin things |
| Drawing | React Native Skia | Runs in Expo Go and on the graphics chip. [Doodle Brawl][db], an Expo award winner, pairs it with Planck |
| Movement and touch | Reanimated, Gesture Handler | Both are in Expo Go |

Matter.js, used in [Expo's own tutorial][em], was the other candidate. Its last release was in June 2024.

## Rules

- **Fixed steps.** Physics always advances 1/240 of a second at a time (1/120 in levels with dominoes or marbles) and the picture is blended between steps
  ([Fix Your Timestep][ft]). The same setup gives the same result on a slow or a fast phone.
- **Work ahead.** With 18 marbles and 10 dominoes an iPhone's engine needs about 8 of the 16 milliseconds in a frame, 12 at worst.
  Measured with the same engine on a computer, not yet on a phone. `useRun` therefore computes ahead in quiet moments and plays from
  that store. Thirty marbles were too many.
- **Phones round a little differently**, and marbles make small differences grow. Each marble level has a test that nudges them.
- **Marble positions are settled beforehand** and saved in the level, so they lie still when it opens.
- **Gesture callbacks get copies of plain variables.** Anything they change must live in a ref.
- **One physics file.** The app, the tests and the level checker all use `src/game/sim.ts`, so the checker's answer is the game's answer.
- **One set of sizes.** Drawing and physics share `src/game/shapes.ts`. What you see is what the ball hits.
- **`src/game` never imports React.**
- **A joint's limits** are measured from where the body starts unless `referenceAngle` is set. The seesaw, the levers and the flaps need `referenceAngle: 0`.
- **100 board units = 1 metre**, with real gravity.
- Functions called inside `useDerivedValue` need `'worklet'`. A browser does not complain, an iPhone crashes.

## Where things are

| Folder | What |
| --- | --- |
| `src/game` | Physics, sizes, placement rules |
| `src/levels` | One file per chapter |
| `src/app` | The two screens, by Expo Router: the menu and a level |
| `src/ui` | What the screens show: art, sound, touch |
| `scripts` | Level checker, sound maker |

[db]: https://expo.dev/blog/doodle-brawl-drawn-in-code
[em]: https://expo.dev/blog/build-2d-game-style-physics-with-matter-js-and-react-native-skia
[ft]: https://gafferongames.com/post/fix_your_timestep/
