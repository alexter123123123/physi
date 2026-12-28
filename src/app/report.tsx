import { router } from 'expo-router';

import { ReportScreen } from '../ui/ReportScreen';

export default function Report() {
  return <ReportScreen onBack={() => router.dismissTo('/settings')} />;
}
