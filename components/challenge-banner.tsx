import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/contexts/app-context';
import { ONBOARDING_CHALLENGE_DAYS } from '@/types/challenge';

export function ChallengeBanner() {
  const { challenge, challengeDay, challengeProgress } = useApp();

  if (!challenge || challenge.status !== 'active') return null;

  const remaining = challengeProgress.total - challengeProgress.completed;

  return (
    <ThemedView style={styles.banner}>
      <ThemedText type="defaultSemiBold" style={styles.title}>
        Day {challengeDay} of {ONBOARDING_CHALLENGE_DAYS} challenge
      </ThemedText>
      <ThemedText style={styles.subtitle}>
        {remaining > 0
          ? `${remaining} habit${remaining === 1 ? '' : 's'} left today — keep going!`
          : 'All habits done today — amazing!'}
      </ThemedText>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${challengeProgress.total > 0 ? (challengeProgress.completed / challengeProgress.total) * 100 : 0}%`,
            },
          ]}
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: 'rgba(10, 126, 164, 0.12)',
    gap: 6,
  },
  title: {
    fontSize: 16,
  },
  subtitle: {
    fontSize: 13,
    opacity: 0.75,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginTop: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 3,
  },
});
