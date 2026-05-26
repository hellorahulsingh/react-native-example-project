import { StyleSheet, Text, View } from 'react-native';

import { useApp } from '@/contexts/app-context';
import { ONBOARDING_CHALLENGE_DAYS } from '@/types/challenge';

export function ChallengeBanner() {
  const { challenge, challengeDay, challengeProgress } = useApp();

  if (!challenge || challenge.status !== 'active') return null;

  const remaining = challengeProgress.total - challengeProgress.completed;

  return (
    <View style={styles.banner}>
      <Text style={styles.title}>
        🎯 Day {challengeDay} of {ONBOARDING_CHALLENGE_DAYS} challenge
      </Text>
      <Text style={styles.subtitle}>
        {remaining > 0
          ? `${remaining} habit${remaining === 1 ? '' : 's'} left today — keep going!`
          : '✅ All habits done today — amazing!'}
      </Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 16,
    borderRadius: 16,
    marginTop: 12,
    marginBottom: 16,
    backgroundColor: '#e0f2fe',
    borderWidth: 1.5,
    borderColor: '#7dd3fc',
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0c4a6e',
  },
  subtitle: {
    fontSize: 13,
    color: '#075985',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#bae6fd',
    marginTop: 6,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 4,
  },
});
