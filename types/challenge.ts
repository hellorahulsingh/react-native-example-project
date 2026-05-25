export type ChallengeId = 'onboarding_3day';

export type ChallengeStatus = 'active' | 'completed' | 'failed';

export type Challenge = {
  id: ChallengeId;
  startDate: string;
  durationDays: number;
  habitIds: string[];
  status: ChallengeStatus;
};

export const ONBOARDING_CHALLENGE_DAYS = 3;
