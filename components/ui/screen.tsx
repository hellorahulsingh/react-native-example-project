import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';

type ScreenProps = ViewProps & {
  scroll?: boolean;
  scrollProps?: ScrollViewProps;
};

export function Screen({ children, scroll, scrollProps, style, ...rest }: ScreenProps) {
  if (scroll) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          {...scrollProps}>
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ThemedView style={[{ flex: 1, padding: 20 }, style]} {...rest}>
        {children}
      </ThemedView>
    </SafeAreaView>
  );
}

export function Section({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={`mb-6 ${className ?? ''}`}>{children}</View>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-card border border-gray-200 dark:border-gray-700 bg-surface-light dark:bg-surface-dark p-4 mb-3 ${className ?? ''}`}>
      {children}
    </View>
  );
}
