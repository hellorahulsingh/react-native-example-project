export type NotificationSettings = {
  enabled: boolean;
  morningHour: number;
  morningMinute: number;
  eveningHour: number;
  eveningMinute: number;
};

export type RewardSettings = {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  morningHour: 8,
  morningMinute: 0,
  eveningHour: 20,
  eveningMinute: 0,
};

export const DEFAULT_REWARD_SETTINGS: RewardSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
};
