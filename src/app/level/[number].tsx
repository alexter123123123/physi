import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { chapterOf, LEVELS } from '../../levels';
import { isOpen, isWon } from '../../levels/progress';
import { GameScreen } from '../../ui/GameScreen';
import { useSettings } from '../../ui/settings';
import { useProgress } from '../../ui/useProgress';

export default function LevelRoute() {
  const { number } = useLocalSearchParams<{ number: string }>();
  const { best, helped, help, won } = useProgress();
  const { opened } = useSettings();
  const at = LEVELS.findIndex((l) => l.number === Number(number));
  if (at < 0 || !isOpen(best, at, opened)) return <Redirect href="/" />;
  const level = LEVELS[at];
  const next = LEVELS[at + 1];
  return (
    <GameScreen
      key={number}
      level={level}
      done={isWon(best, at)}
      had={best[level.id]}
      helped={helped.includes(level.id)}
      onHelp={help}
      onWon={won}
      onMenu={() => router.dismissTo(`/chapters?at=${chapterOf(level).number}`)}
      onNext={next && (() => router.setParams({ number: String(next.number) }))}
    />
  );
}
