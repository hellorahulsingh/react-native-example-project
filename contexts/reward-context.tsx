import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { triggerRewardFeedback, type RewardType } from '@/lib/reward-feedback';
import { useApp } from '@/contexts/app-context';

type RewardContextValue = {
  overlayMessage: string | null;
  triggerReward: (type: RewardType, message?: string) => void;
  clearOverlay: () => void;
};

const RewardContext = createContext<RewardContextValue | null>(null);

export function RewardProvider({ children }: { children: ReactNode }) {
  const { rewards } = useApp();
  const [overlayMessage, setOverlayMessage] = useState<string | null>(null);

  const clearOverlay = useCallback(() => setOverlayMessage(null), []);

  const triggerReward = useCallback(
    (type: RewardType, message?: string) => {
      triggerRewardFeedback(type, rewards);
      if (message) {
        setOverlayMessage(message);
        setTimeout(() => setOverlayMessage(null), 1600);
      }
    },
    [rewards],
  );

  const value = useMemo(
    () => ({ overlayMessage, triggerReward, clearOverlay }),
    [overlayMessage, triggerReward, clearOverlay],
  );

  return <RewardContext.Provider value={value}>{children}</RewardContext.Provider>;
}

export function useReward() {
  const ctx = useContext(RewardContext);
  if (!ctx) throw new Error('useReward must be used within RewardProvider');
  return ctx;
}
