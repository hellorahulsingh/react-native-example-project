import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type Props = {
  progress: number;
  label: string;
};

export function ProgressRing({ progress, label }: Props) {
  return (
    <ThemedView style={styles.container}>
      <View style={styles.ring}>
        <View style={[styles.fill, { width: `${Math.min(progress, 100)}%` }]} />
      </View>
      <View style={styles.textBlock}>
        <ThemedText type="title" style={styles.percent}>
          {progress}%
        </ThemedText>
        <ThemedText style={styles.label}>{label}</ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.15)',
  },
  ring: {
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(128,128,128,0.2)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  fill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 6,
  },
  textBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  percent: {
    fontSize: 28,
    lineHeight: 32,
    marginRight: 8,
  },
  label: {
    fontSize: 15,
    opacity: 0.65,
    flex: 1,
  },
});
