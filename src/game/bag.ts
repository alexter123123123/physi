/** Which scene comes next. Pure chance repeats itself; a shuffled bag does not. */
export type Bag = { /** What is still in it, in the order it comes out. */ left: number[]; /** The last ones that were seen, the newest first. */ last: number[] };

const AGAIN = 3; // a scene stays away for at least this many others

function shuffled(list: number[], random: () => number) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}

/** Takes one of `count` scenes out of the bag and fills it again when it has to. Without a bag it is the very first start, which always has scene 0. */
export function takeScene(bag: Bag | null, count: number, random: () => number = Math.random): { scene: number; bag: Bag } {
  const all = Array.from({ length: count }, (_, i) => i);
  if (!bag) return { scene: 0, bag: { left: shuffled(all.slice(1), random), last: [0] } };
  const last = bag.last.filter((s) => all.includes(s)).slice(0, AGAIN);
  let left = bag.left.filter((s) => all.includes(s));
  if (!left.some((s) => !last.includes(s))) left = [...left, ...shuffled(all.filter((s) => !left.includes(s)), random)];
  const at = left.findIndex((s) => !last.includes(s));
  const [scene] = left.splice(at, 1);
  return { scene, bag: { left, last: [scene, ...last].slice(0, AGAIN) } };
}
