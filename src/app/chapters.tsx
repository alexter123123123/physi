import { router } from 'expo-router';

import { ChaptersScreen } from '../ui/ChaptersScreen';
import { useProgress } from '../ui/useProgress';

export default function Chapters() {
  const { best } = useProgress();
  return <ChaptersScreen best={best} onOpen={(n) => router.navigate(`/chapter/${n}`)} onBack={() => router.dismissTo('/')} />;
}
