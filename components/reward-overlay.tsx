import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { useReward } from '@/contexts/reward-context';

export function RewardOverlay() {
  const { overlayMessage } = useReward();

  if (!overlayMessage) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(300)}
      pointerEvents="none"
      className="absolute inset-0 items-center justify-center z-50"
      style={{ backgroundColor: 'rgba(0,0,0,0.25)' }}>
      <Animated.View
        entering={FadeIn.delay(50)}
        className="bg-white dark:bg-gray-800 px-8 py-5 rounded-2xl shadow-lg mx-8">
        <ThemedText type="title" style={{ textAlign: 'center', color: '#0a7ea4' }}>
          {overlayMessage}
        </ThemedText>
      </Animated.View>
    </Animated.View>
  );
}
