import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { LEVELS } from '../../levels';
import { isOpen, isWon } from '../../levels/progress';
import { GameScreen } from '../../ui/GameScreen';
import { useProgress } from '../../ui/useProgress';

export default function LevelRoute() {
  const { number } = useLocalSearchParams<{ number: string }>();
  const { best, begin, won } = useProgress();
  useEffect(begin, [begin]);
  const at = LEVELS.findIndex((l) => l.number === Number(number));
  if (at < 0 || !isOpen(best, at)) return <Redirect href="/" />;
  const next = LEVELS[at + 1];
  return (
    <GameScreen
      key={number}
      level={LEVELS[at]}
      done={isWon(best, at)}
      onWon={won}
      onMenu={() => router.dismissTo('/')}
      onNext={next && (() => router.setParams({ number: String(next.number) }))}
    />
  );
}
