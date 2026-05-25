import { Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Habit } from '@/types/habit';
import { getChartData } from '@/lib/history-utils';

type Props = {
  habits: Habit[];
};

const CHART_HEIGHT = 140;
const BAR_WIDTH = 32;
const GAP = 10;

export function ConsistencyChart({ habits }: Props) {
  const data = getChartData(habits, 7);
  const screenWidth = Dimensions.get('window').width;
  const contentWidth = screenWidth - 40;
  const barsWidth = data.length * BAR_WIDTH + (data.length - 1) * GAP;

  return (
    <ThemedView style={styles.wrapper}>
      <ThemedText type="defaultSemiBold" style={styles.title}>
        7-day consistency
      </ThemedText>
      <View style={[styles.chartOuter, { width: contentWidth }]}>
        <View style={{ width: barsWidth }}>
          <Svg width={barsWidth} height={CHART_HEIGHT}>
            {data.map((d, i) => {
              const barHeight = (d.rate / 100) * (CHART_HEIGHT - 28);
              const x = i * (BAR_WIDTH + GAP);
              const y = CHART_HEIGHT - barHeight - 24;
              return (
                <Rect
                  key={d.date}
                  x={x}
                  y={y}
                  width={BAR_WIDTH}
                  height={Math.max(barHeight, 6)}
                  rx={8}
                  fill={d.rate >= 100 ? '#22c55e' : '#0a7ea4'}
                  opacity={d.rate > 0 ? 1 : 0.3}
                />
              );
            })}
          </Svg>
          <View style={styles.labels}>
            {data.map((d) => (
              <View key={d.date} style={styles.labelCell}>
                <ThemedText style={styles.label}>{d.label}</ThemedText>
                <ThemedText style={styles.rateLabel}>{d.rate}%</ThemedText>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 24,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.2)',
    alignItems: 'center',
  },
  title: {
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  chartOuter: {
    alignItems: 'center',
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    width: '100%',
  },
  labelCell: {
    width: BAR_WIDTH,
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    opacity: 0.65,
    fontWeight: '600',
  },
  rateLabel: {
    fontSize: 10,
    opacity: 0.45,
    marginTop: 2,
  },
});
