import { router } from 'expo-router';

import { SettingsScreen } from '../ui/SettingsScreen';

export default function Settings() {
  return <SettingsScreen onBack={() => router.dismissTo('/')} onReport={() => router.push('/report')} />;
}
