import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type TextStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { HABIT_EMOJIS, type CreateHabitInput, type HabitType } from '@/types/habit';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';

const EMOJI_ROW_1 = HABIT_EMOJIS.slice(0, 4);
const EMOJI_ROW_2 = HABIT_EMOJIS.slice(4, 8);

type Props = {
  onAdd: (input: CreateHabitInput) => void;
};

const SCREEN_PADDING = 40;

/** Fixed palette — avoids theme/Pressable issues on device where the button looked invisible */
const ADD_BTN = {
  enabledBg: '#0a7ea4',
  disabledBg: '#5b6b7a',
  label: '#ffffff',
  borderEnabled: '#065f73',
  borderDisabled: '#3d4f5c',
} as const;

export function AddHabitInput({ onAdd }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const containerWidth = screenWidth - SCREEN_PADDING;

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(HABIT_EMOJIS[0]);
  const [type, setType] = useState<HabitType>('once_daily');
  const [target, setTarget] = useState(3);
  const colorScheme = useColorScheme() ?? 'light';
  const textColor = useThemeColor({}, 'text');
  const placeholderColor = Colors[colorScheme].icon;
  const colors = Colors[colorScheme];
  const canAdd = name.trim().length > 0;

  const handleAdd = () => {
    if (!canAdd) return;
    onAdd({
      name: name.trim(),
      emoji,
      type,
      targetPerDay: type === 'volume' ? target : undefined,
    });
    setName('');
    setEmoji(HABIT_EMOJIS[Math.floor(Math.random() * HABIT_EMOJIS.length)]);
  };

  const renderEmojiRow = (row: string[]) => (
    <View style={styles.emojiRow}>
      {row.map((e) => (
        <Pressable
          key={e}
          onPress={() => setEmoji(e)}
          style={[
            styles.emojiChip,
            emoji === e && [styles.emojiChipActive, { borderColor: colors.primary, backgroundColor: `${colors.primary}18` }],
            { borderColor: colors.border },
          ]}>
          <ThemedText style={styles.emojiChipText}>{e}</ThemedText>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View
      style={[
        styles.wrapper,
        { width: containerWidth, borderColor: colors.border, backgroundColor: colors.card },
        Platform.OS === 'ios' && styles.wrapperShadow,
      ]}>
      <ThemedText type="defaultSemiBold" style={styles.heading}>
        Create a new habit
      </ThemedText>

      <View style={styles.typeRow}>
        <Pressable
          onPress={() => setType('once_daily')}
          style={[
            styles.typeChip,
            type === 'once_daily' && [styles.typeChipActive, { borderColor: colors.primary, backgroundColor: `${colors.primary}15` }],
            { borderColor: colors.border },
          ]}>
          <ThemedText style={[styles.typeChipText, type === 'once_daily' && { color: colors.primary, fontWeight: '600' }]}>
            Once daily
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setType('volume')}
          style={[
            styles.typeChip,
            styles.typeChipLast,
            type === 'volume' && [styles.typeChipActive, { borderColor: colors.primary, backgroundColor: `${colors.primary}15` }],
            { borderColor: colors.border },
          ]}>
          <ThemedText style={[styles.typeChipText, type === 'volume' && { color: colors.primary, fontWeight: '600' }]}>
            Volume
          </ThemedText>
        </Pressable>
      </View>

      {type === 'volume' && (
        <View style={styles.targetRow}>
          <ThemedText style={styles.targetLabel}>Target per day</ThemedText>
          <Pressable onPress={() => setTarget((t) => Math.max(2, t - 1))} style={[styles.targetBtn, { borderColor: colors.border }]}>
            <ThemedText style={{ color: colors.primary, fontSize: 18, fontWeight: '600' }}>−</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold" style={styles.targetValue}>
            {target}
          </ThemedText>
          <Pressable onPress={() => setTarget((t) => Math.min(10, t + 1))} style={[styles.targetBtn, { borderColor: colors.border }]}>
            <ThemedText style={{ color: colors.primary, fontSize: 18, fontWeight: '600' }}>+</ThemedText>
          </Pressable>
        </View>
      )}

      {renderEmojiRow(EMOJI_ROW_1)}
      {renderEmojiRow(EMOJI_ROW_2)}

      <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
        <ThemedText style={styles.selectedEmoji}>{emoji}</ThemedText>
        <TextInput
          style={[styles.input, { color: textColor } as TextStyle]}
          placeholder="What habit do you want to build?"
          placeholderTextColor={placeholderColor}
          value={name}
          onChangeText={setName}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
      </View>

      <TouchableOpacity
        onPress={handleAdd}
        activeOpacity={canAdd ? 0.88 : 1}
        accessibilityRole="button"
        accessibilityLabel="Add habit"
        accessibilityState={{ disabled: !canAdd }}>
        <View
          style={[
            styles.addBtn,
            canAdd ? styles.addBtnEnabled : styles.addBtnDisabled,
            Platform.OS === 'ios' && styles.addBtnShadow,
          ]}>
          <MaterialIcons name="add" size={22} color={ADD_BTN.label} />
          <Text style={styles.addBtnText}>Add habit</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 8,
  },
  wrapperShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  heading: {
    fontSize: 16,
    marginBottom: 14,
    opacity: 0.85,
  },
  typeRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    marginRight: 10,
  },
  typeChipLast: {
    marginRight: 0,
  },
  typeChipActive: {},
  typeChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  targetLabel: {
    fontSize: 14,
    opacity: 0.7,
    flex: 1,
  },
  targetValue: {
    fontSize: 18,
    minWidth: 28,
    textAlign: 'center',
    marginHorizontal: 4,
  },
  targetBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  emojiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  emojiChip: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
  },
  emojiChipActive: {
    opacity: 1,
  },
  emojiChipText: {
    fontSize: 24,
    lineHeight: 28,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 14,
  },
  selectedEmoji: {
    fontSize: 26,
    lineHeight: 30,
    marginRight: 10,
    flexShrink: 0,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    paddingVertical: 12,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    minHeight: 54,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 2,
  },
  addBtnEnabled: {
    backgroundColor: ADD_BTN.enabledBg,
    borderColor: ADD_BTN.borderEnabled,
  },
  addBtnDisabled: {
    backgroundColor: ADD_BTN.disabledBg,
    borderColor: ADD_BTN.borderDisabled,
  },
  addBtnShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  addBtnText: {
    color: ADD_BTN.label,
    fontWeight: '700',
    fontSize: 17,
    marginLeft: 8,
  },
});
