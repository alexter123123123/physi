import { router } from 'expo-router';

import { LEVELS } from '../levels';
import { upNext } from '../levels/progress';
import { ShelvesAhead } from '../ui/ChaptersScreen';
import { HomeScreen } from '../ui/HomeScreen';
import { useProgress } from '../ui/useProgress';

export default function Home() {
  const { best, clear } = useProgress();
  const next = LEVELS[upNext(best)];
  return (
    <>
      <HomeScreen
        next={next}
        fresh={!LEVELS.some((l) => best[l.id] !== undefined)}
        onPlay={() => router.navigate(`/level/${next.number}`)}
        onLevels={() => router.navigate('/chapters')}
        onSettings={() => router.navigate('/settings')}
        onNewGame={() => { clear(); router.navigate('/level/1'); }}
      />
      <ShelvesAhead best={best} />
    </>
  );
}
