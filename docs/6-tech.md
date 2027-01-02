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
- **Work ahead, then only play.** `Recorder` works out the whole run in short slices, starting while the player is still thinking, and
  writes it down as rows of numbers. `usePlayer` reads those rows on the thread that draws. A slow moment in the physics or in React
  can no longer make the ball stutter. (In busy moments the physics alone took up to 19 of the 16 milliseconds there are, measured
  with the iPhone's engine on a computer.)
- **Ask the engine only what is not plain.** A crowd of thirty balls took so long to work out that the run fell behind its own picture (X8, Potholes). Half of it was Planck asking, for each two
  things that are close, when one would go through the other. `src/game/faster.ts` writes down the plain answers first. `faster.test.ts` proves that no number changes. It hangs on the inside of Planck, so look at it when Planck is updated.
- **A crowd is heard as one.** Landings have a gap of 80 milliseconds, like marbles and popcorn, unless one is clearly harder. Before that a heap started seventy sounds a second.
- **Never blend across a teleport.** `usePlayer` blends two rows, and halfway through a teleport there is no ball. When something moves
  more than 30 units from one row to the next, the new place is shown at once.
- **Draw still things once.** `Backdrop` turns paper, shelves and hooks into one picture. Only `Machine` is drawn again in each frame.
- **Stamp, do not draw.** Everything that comes in numbers or changes shape in every frame (dominoes, marbles, belts, air, fire, dust,
  everything loose at home) is drawn once, at the start, onto one sheet: `src/ui/sheet.tsx`. `Sprites` then only places copies.
  New paths in every frame made an iPhone stutter.
- **Things at rest cost nothing.** `usePlayer` tells a drawing only about parts that moved. Every shared value that changes runs all the
  functions that depend on it, on the thread that draws.
- **A steady 60 pictures a second.** Newer iPhones ask for 120. Missing one now and then looks worse than an even 60, so `usePlayer`
  leaves out every other one.
- **Time never slows down or stops.** Slow motion, a freeze when glass breaks, a shaking board and a zoom were all tried for a day. On a
  phone they looked like lag.
- **Heavy work happens in the dark.** A level opens behind a dark cover. The backdrop and the party are made first, and the circle opens
  when the phone has been quiet for a few frames.
- **Sound stays switched on.** `keepAudioSessionActive` in `src/ui/feedback.ts`: without it the iPhone's audio goes off after every sound
  and on again for the next. Vibration is limited, because it is started on the thread that draws.
- **Settings has "Show speed"**: pictures a second, the longest wait for one, and how long the game's logic was busy, on a real phone.
- **No blur in anything that moves.** A blurred shadow is the most expensive thing here. Moving parts use `RoundShade` and `BarShade`.
- **Build the party before it is needed.** It is made while a level is still dark and kept hidden. All confetti is one `Atlas`.
- **Effects follow the clock of the run.** They live in `src/ui/effects.tsx`. `usePlayer` fills in where the ball was and how hot it is.
- **The home screen has a physics engine of its own**, `src/game/toy.ts`, because nobody knows what the player will throw. It works like the
  one of the levels (contacts, friction, piles, hinges, ropes) but is written for these few kinds of things only. It runs on the thread that
  draws. A picture takes 0.3 to 1.5 milliseconds in the iPhone's engine on a computer, about 2 at worst (the hourglass while it is turned over),
  and nothing when all lies still. Only pairs that are close are looked at, and the list is made again when something has moved 12 units.
- **The tilt** is in `src/game/tilt.ts`. The sensor is read as it comes, without rounding, and smoothed over 30 milliseconds. Small angles count
  up to 1.6 times as much. Up to 6 degrees of a crooked hand at the start count as straight. In a browser, which has no sensor,
  `/?scene=3&tilt=12&mirror=1&hour=21&set=1` opens one scene and `physi.tilt(25)` in the console tilts it (`src/ui/homeTest.ts`).
- **A new scene for the home screen** is one more entry in `SCENES`, built from the floor up, so that it fits rooms from 440 to 610 units high.
  `src/game/toy.test.ts` runs each in four rooms, both ways round, tilts it, turns it over and throws things about. Say there what its show is.
- **In code that runs in every picture**, no `const [a, b] = [x, y]` and no `for (const x of list)`. The iPhone's engine is seven times faster without.
- **The tip has its star, lamp and slip as plain views above the board**, because the star has to fly over both. They only move, turn and fade. Reanimated drops even a fade when Reduce Motion is on,
  so `ease` in `Tip.tsx` asks it not to, and everything that moves asks for Reduce Motion itself.
- **Star and phase changes must not redraw the screen** through React. They are shared values.
- **Menus use plain images.** Each `Canvas` costs memory, so a page has one at most. The pages with levels have none, and their shadows are in the
  pictures. Once the home page has come to rest it unpacks the pictures of the shelves (`ShelvesAhead`), so they do not pop up.
- **Phones round a little differently**, and marbles make small differences grow. Each marble level has a test that nudges them.
- **Marble positions are settled beforehand** and saved in the level, so they lie still when it opens.
- **Gesture callbacks get copies of plain variables.** Anything they change must live in a ref.
- **One physics file.** The app, the tests and the level checker all use `src/game/sim.ts`, so the checker's answer is the game's answer.
- **One set of sizes.** Drawing and physics share `src/game/shapes.ts`. What you see is what the ball hits.
- **`src/game` never imports React.**
- **Nothing may be removed during a physics step.** Buttons and glass note what happened, and `follow()` changes the board before the next one.
- **A joint's limits** are measured from where the body starts unless `referenceAngle` is set. The seesaw, the levers and the flaps need `referenceAngle: 0`.
- **100 board units = 1 metre**, with real gravity.
- Functions called inside `useDerivedValue` need `'worklet'`. A browser does not complain, an iPhone crashes.

## Where things are

| Folder | What |
| --- | --- |
| `src/game` | Physics, sizes, placement rules |
| `src/levels` | One file per chapter |
| `src/app` | The screens, by Expo Router: home, settings, chapters, one chapter, one level |
| `src/ui` | What the screens show: art, sound, touch. `gadgets.tsx` draws the objects of chapters 3, 5 and 6, `Flood.tsx` the water and ice, `crowds.tsx` everything there is many of. The home screen is `HomeScreen.tsx` (the buttons), `HomeToy.tsx` (what moves), `HomeWall.tsx` (what does not) and `homeStamps.tsx` (the stamps) |
| `scripts` | Level checker, sound maker, pictures for the menu. `browser.mjs` serves the web version to those that take pictures |

[db]: https://expo.dev/blog/doodle-brawl-drawn-in-code
[em]: https://expo.dev/blog/build-2d-game-style-physics-with-matter-js-and-react-native-skia
[ft]: https://gafferongames.com/post/fix_your_timestep/

## When a run is over

A run ends as a win once a ball has been in the barrel for 0.3 seconds. It ends as a miss when no ball is left, when everything lies still for half a second, or when things only move to and fro
or round and round. With water, grains or belts that means: nothing got anywhere for 1.2 seconds, or nothing new happened for 5.

There is also a time: 12 seconds, 25 in a machine, or the level's own `seconds`. **It never cuts off something that is still on its way.** After it the run goes on for as long as anything loose gets to a place where it
has not been (squares of 25 units), and stops 2.5 seconds after the last one, or after 60 seconds. Copies share their places, or a heap that jostles would go on for ever. The same goes for a ball that has gone through a teleport 24 times.
Before that the clock alone decided. In Ship in a Bottle a player sent a balloon down five shelves, and the run ended above the last one.
