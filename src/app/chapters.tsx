import { router, useLocalSearchParams } from 'expo-router';

import { ChaptersScreen } from '../ui/ChaptersScreen';
import { useProgress } from '../ui/useProgress';

export default function Chapters() {
  const { best } = useProgress();
  const { at } = useLocalSearchParams<{ at?: string }>();
  return <ChaptersScreen best={best} at={Number(at)} onOpen={(n) => router.navigate(`/chapter/${n}`)} onPlay={(n) => router.navigate(`/level/${n}`)} onWater={() => router.navigate('/water')} onBack={() => router.dismissTo('/')} />;
}
