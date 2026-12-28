import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { CHAPTERS } from '../../levels';
import { tally } from '../../levels/progress';
import { ChapterScreen } from '../../ui/ChapterScreen';
import { useProgress } from '../../ui/useProgress';

export default function ChapterRoute() {
  const { number } = useLocalSearchParams<{ number: string }>();
  const { best } = useProgress();
  const chapter = CHAPTERS[Number(number) - 1];
  if (!chapter || !tally(best, chapter).open) return <Redirect href="/chapters" />;
  return <ChapterScreen chapter={chapter} best={best} onOpen={(n) => router.navigate(`/level/${n}`)} onBack={() => router.dismissTo('/chapters')} />;
}
