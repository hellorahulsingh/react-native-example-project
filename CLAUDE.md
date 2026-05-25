# Habit Tracker

Expo SDK 54 habit tracker demo built around a product framework: **Core Function → Core Loop → Accessory → Surface Area → Retention**.

## Architecture

- **Routing:** Expo Router (`app/`)
- **State:** `contexts/habits-context.tsx` (habits), `contexts/app-context.tsx` (onboarding, challenge, settings), `contexts/reward-context.tsx` (feedback UI)
- **Persistence:** AsyncStorage (`@habit-tracker/v2/habits`, `@habit-tracker/v2/app`)
- **Styling:** NativeWind v4 + `constants/theme.ts` tokens

## Screen map (6 surfaces)

| Route | Purpose |
|-------|---------|
| `app/onboarding.tsx` | First launch, pick habits, start 3-day challenge |
| `app/(tabs)/index.tsx` | Today — track habits |
| `app/(tabs)/insights.tsx` | Stats, chart, history |
| `app/settings.tsx` | Notifications + feedback toggles |
| `components/challenge-complete-modal.tsx` | Challenge celebration |
| `components/reward-overlay.tsx` | Transient log rewards |

## Data model

- **Habit:** `once_daily` (checkbox) or `volume` (target per day, increment/decrement)
- **Challenge:** `onboarding_3day` — 3 days, linked habit IDs
- **Settings:** notification times, sound/haptics toggles

## Reward API

Call `triggerReward(type, message?)` from `useReward()`:

- `log` — habit completion / volume increment
- `create` — new habit
- `challenge_complete` — 3-day challenge done

Uses `lib/reward-feedback.ts` (haptics + `assets/sounds/complete.wav`).

## Commands

```bash
npm start
npm run ios
npm run lint
```

Read Expo SDK 54 docs: https://docs.expo.dev/versions/v54.0.0/
