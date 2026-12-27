#!/usr/bin/env bash
# Saves a private copy of the source material into docs/sources (ignored by git).
cd "$(dirname "$0")" && mkdir -p sources && cd sources || exit 1
while read -r name url; do
  if curl -fsSL -m 60 -A "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140 Safari/537.36" -o "$name" "$url"; then echo "saved   $name"; else echo "FAILED  $url"; fi
done <<'LIST'
incredible-machine-history.html https://www.filfre.net/2018/06/the-incredible-machine/
system-centric-puzzle-design-gdc2024.pdf https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Traynor_Patrick_SystemCentricPuzzle.pdf
mda-framework.pdf https://users.cs.northwestern.edu/~hunicke/MDA.pdf
cornell-level-design.pdf https://www.cs.cornell.edu/courses/cs3152/2013sp/lectures/24-LevelDesign.pdf
cornell-touch-controls.pdf https://cs.cornell.edu/courses/cs5152/2024sp/lectures/lecture3/slides-3.pdf
blow-puzzle-process.html https://www.gamedeveloper.com/design/indiecade-inside-jonathan-blow-s-puzzle-design-process
cut-the-rope-experiments-interview.html https://www.gamedeveloper.com/business/interview-i-cut-the-rope-i-gets-a-not-sequel-with-i-experiments-i-
cut-the-rope-voinov-interview.html https://www.pocketgamer.biz/interview/24279/zeptolab-cto-efim-voinov-on-how-its-million-selling-cut-the-rope-was-inspired-by-a-yo-yo-ninja/
puzzledorf-difficulty-pacing.html https://www.moddb.com/tutorials/reflections-on-difficulty-pacing-in-puzzledorf
contraption-maker-review.html https://www.jannekeparrish.com/game/contraption-maker/
game-accessibility-guidelines.html https://gameaccessibilityguidelines.com/full-list/
finger-friendly-targets.html https://www.smashingmagazine.com/2012/02/finger-friendly-design-ideal-mobile-touchscreen-target-sizes/
fix-your-timestep.html https://gafferongames.com/post/fix_your_timestep/
expo-matter-skia.md https://expo.dev/blog/build-2d-game-style-physics-with-matter-js-and-react-native-skia.md
expo-doodle-brawl.md https://expo.dev/blog/doodle-brawl-drawn-in-code.md
apple-designing-for-games.json https://developer.apple.com/tutorials/data/design/human-interface-guidelines/designing-for-games.json
apple-game-controls.json https://developer.apple.com/tutorials/data/design/human-interface-guidelines/game-controls.json
apple-accessibility.json https://developer.apple.com/tutorials/data/design/human-interface-guidelines/accessibility.json
apple-playing-haptics.json https://developer.apple.com/tutorials/data/design/human-interface-guidelines/playing-haptics.json
apple-drag-and-drop.json https://developer.apple.com/tutorials/data/design/human-interface-guidelines/drag-and-drop.json
LIST
