import { router } from 'expo-router';

import { waterTrial } from '../levels/trials';
import { GameScreen } from '../ui/GameScreen';

export default function WaterRoute() {
  return <GameScreen level={waterTrial} done={false} onWon={() => {}} onMenu={() => router.dismissTo('/chapters')} />;
}
