import { Redirect, router } from 'expo-router';

import { LEVELS } from '../levels';
import { MenuScreen } from '../ui/MenuScreen';
import { useProgress } from '../ui/useProgress';

export default function Menu() {
  const { best, fresh } = useProgress();
  // A new player drops straight into level 1.
  if (fresh) return <Redirect href="/level/1" />;
  return <MenuScreen best={best} onOpen={(at) => router.navigate(`/level/${LEVELS[at].number}`)} />;
}
