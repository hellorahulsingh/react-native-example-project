import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/contexts/app-context';
import { useReward } from '@/contexts/reward-context';
import { useEffect, useRef } from 'react';

export function ChallengeCompleteModal() {
  const { showChallengeCompleteModal, dismissChallengeModal } = useApp();
  const { triggerReward } = useReward();
  const rewardedRef = useRef(false);

  useEffect(() => {
    if (showChallengeCompleteModal && !rewardedRef.current) {
      rewardedRef.current = true;
      triggerReward('challenge_complete');
    }
    if (!showChallengeCompleteModal) {
      rewardedRef.current = false;
    }
  }, [showChallengeCompleteModal, triggerReward]);

  return (
    <Modal visible={showChallengeCompleteModal} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <ThemedView style={styles.card}>
          <ThemedText style={styles.emoji}>🏆</ThemedText>
          <ThemedText type="title" style={styles.title}>
            Challenge complete!
          </ThemedText>
          <ThemedText style={styles.body}>
            You finished your 3-day starter challenge. That consistency is the foundation of
            lasting habits.
          </ThemedText>
          <Pressable
            onPress={dismissChallengeModal}
            style={({ pressed }) => [styles.btn, pressed && styles.pressed]}>
            <ThemedText style={styles.btnText}>View insights</ThemedText>
          </Pressable>
        </ThemedView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  emoji: {
    fontSize: 56,
    lineHeight: 64,
  },
  title: {
    textAlign: 'center',
  },
  body: {
    textAlign: 'center',
    opacity: 0.75,
    lineHeight: 22,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: '#0a7ea4',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  pressed: {
    opacity: 0.85,
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
