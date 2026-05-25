---
name: Habit Tracker Upgrade
overview: Evolve the existing Expo habit tracker demo into a product-shaped app using the Core Function / Core Loop / Accessory / Surface Area / Retention framework—adding habit types, reward feedback, onboarding challenge, insights/history, and local push notifications while staying within 6 navigable surfaces.
todos:
  - id: phase-1-types
    content: "Phase 1: Extend habit model (once_daily + volume), context migration, HabitCard/AddHabit UI"
    status: completed
  - id: phase-2-design
    content: "Phase 2: NativeWind setup, design tokens, refactor Today/Insights screens"
    status: completed
  - id: phase-3-reward-loop
    content: "Phase 3: reward-feedback service (haptic + expo-audio + Reanimated overlays)"
    status: completed
  - id: phase-4-challenge
    content: "Phase 4: Onboarding flow + 3-day challenge + completion modal"
    status: completed
  - id: phase-5-insights
    content: "Phase 5: Insights tab — chart (SVG) + history log + accountability copy"
    status: completed
  - id: phase-6-retention
    content: "Phase 6: expo-notifications local reminders + Settings screen"
    status: completed
  - id: phase-7-polish
    content: "Phase 7: CLAUDE.md docs, surface-area audit, QA pass"
    status: completed
isProject: false
---

# Habit Tracker Product Upgrade (Phased Plan)

## Product framework mapping

Your methodology maps cleanly onto concrete app capabilities:

| Pillar | What it means here | Current state |
|--------|-------------------|---------------|
| **Core function** | Create habits + track progress | Partially done in [`contexts/habits-context.tsx`](contexts/habits-context.tsx), [`app/(tabs)/index.tsx`](app/(tabs)/index.tsx) |
| **Core loop** | Reward on create + on each log | Haptics only; no sound, no celebration UI |
| **Accessory** | History, accountability, charts | Basic stats in [`app/(tabs)/explore.tsx`](app/(tabs)/explore.tsx); no history log or chart |
| **Surface area** | 5–7 screens, minimal nav | 2 tabs today; room to grow |
| **Retention** | Challenges + daily nudges | None |

```mermaid
flowchart TB
  subgraph core [Core Function]
    Create[Create habit]
    Track[Log progress]
  end
  subgraph loop [Core Loop]
    Action[User completes action]
    Reward[Haptic + sound + animation]
  end
  subgraph retain [Retention]
    Challenge[3-day onboarding challenge]
    Push[Local push reminders]
  end
  Create --> Track
  Track --> Action --> Reward
  Challenge --> Push
  Track --> Insights[Insights tab]
```

---

## Target screen map (6 surfaces)

Stay under your 5–7 screen budget by **merging accessory UI** and using **modals for celebrations** (not full routes):

| # | Route | Purpose |
|---|--------|---------|
| 1 | `app/onboarding.tsx` | First launch: welcome, pick 1–2 habits, start 3-day challenge |
| 2 | `app/(tabs)/index.tsx` | **Today** — primary tracking + active challenge banner |
| 3 | `app/(tabs)/insights.tsx` | **Insights** — stats, consistency chart, history log (segmented sections) |
| 4 | `app/settings.tsx` | Notification toggles + reminder times (stack modal) |
| 5 | `components/challenge-complete-modal.tsx` | Full-screen celebration when 3-day challenge finishes |
| 6 | `components/reward-overlay.tsx` | Transient overlay on habit log (not a route) |

Rename [`app/(tabs)/explore.tsx`](app/(tabs)/explore.tsx) → `insights.tsx` and update [`app/(tabs)/_layout.tsx`](app/(tabs)/_layout.tsx). Remove default demo habits for new users (onboarding seeds habits instead).

---

## Recommended UI stack

**NativeWind v4** (already referenced in [`constants/theme.ts`](constants/theme.ts)) + existing **Reanimated** for motion. Rationale: fast token-based styling, works well with Expo Router, and pairs with celebration animations without a heavy component library.

**New Expo packages** (install via `npx expo install` per [Expo SDK 54 docs](https://docs.expo.dev/versions/v54.0.0/)):
- `expo-audio` — completion chime
- `expo-notifications` — local scheduled reminders (works in Expo Go; no EAS required for v1)
- `react-native-svg` — lightweight bar/line chart for consistency

Centralize feedback in a new [`lib/reward-feedback.ts`](lib/reward-feedback.ts) so every “win moment” calls one API: `triggerReward({ type: 'log' | 'create' | 'challenge_complete' })`.

---

## Data model changes

Extend [`types/habit.ts`](types/habit.ts):

```ts
type HabitType = 'once_daily' | 'volume';

type Habit = {
  id: string;
  name: string;
  emoji: string;
  type: HabitType;
  targetPerDay?: number;        // volume only, e.g. 3
  dailyCounts: Record<string, number>;  // YYYY-MM-DD -> count
  completedDates: string[];     // keep for once_daily + derived “day complete” for volume
  createdAt: string;
};
```

Add [`types/challenge.ts`](types/challenge.ts) + user profile flags in AsyncStorage:

```ts
type Challenge = {
  id: 'onboarding_3day';
  startDate: string;   // YYYY-MM-DD
  durationDays: 3;
  habitIds: string[];
  status: 'active' | 'completed' | 'failed';
};
```

Update [`lib/habit-utils.ts`](lib/habit-utils.ts): `isDayComplete(habit, date)`, volume increment helpers, streak logic that respects partial volume days.

Migrate existing storage in [`contexts/habits-context.tsx`](contexts/habits-context.tsx) with a versioned key (`@habit-tracker/v2`) so current users don’t lose data.

---

## Phase 1 — Foundation and habit types

**Goal:** Solid core function before polish.

- Extend types, utils, and context for `once_daily` vs `volume` habits
- Update [`components/habit-card.tsx`](components/habit-card.tsx): checkbox for daily; `+` / progress pill (`2/3`) for volume
- Update [`components/add-habit-input.tsx`](components/add-habit-input.tsx): type picker + target stepper when volume
- Add [`contexts/app-context.tsx`](contexts/app-context.tsx) for `hasOnboarded`, active challenge, settings
- Wire root [`app/_layout.tsx`](app/_layout.tsx): redirect to onboarding if `!hasOnboarded`
- Storage migration + persistence for challenge state

**Exit criteria:** User can create both habit types, log progress, see correct Today completion %, data survives restart.

---

## Phase 2 — Design system (NativeWind + tokens)

**Goal:** Consistent visual language before heavy animation work.

- Install and configure NativeWind (tailwind.config, babel, global CSS per Expo 54 guide)
- Define tokens in [`constants/theme.ts`](constants/theme.ts): primary, success, surface, radius, spacing
- Refactor shared UI: `HabitCard`, `ProgressRing`, tab bar, screen headers
- Establish layout primitives: `Screen`, `Section`, `Card` in `components/ui/`

**Exit criteria:** Today and Insights screens share one cohesive look; dark mode still works.

---

## Phase 3 — Core loop (reward feedback)

**Goal:** Every create + log feels rewarding.

- Add short chime asset under `assets/sounds/complete.mp3`; preload via `expo-audio`
- Implement [`lib/reward-feedback.ts`](lib/reward-feedback.ts):
  - `log` → medium haptic + chime + card scale pulse (Reanimated)
  - `create` → success haptic + subtle confetti burst
  - `challenge_complete` → heavy haptic + longer chime + full modal
- [`components/reward-overlay.tsx`](components/reward-overlay.tsx) — brief “Nice!” / streak callout on log
- Hook into `addHabit`, `toggleHabit` / volume increment in context

**Exit criteria:** Logging a habit always produces haptic + sound + visible animation; no silent completions.

---

## Phase 4 — Onboarding and 3-day challenge

**Goal:** Structured first-run experience with a clear win at day 3.

- [`app/onboarding.tsx`](app/onboarding.tsx) — 3 steps in one screen (pager or step indicator):
  1. Welcome + product promise
  2. Pick emoji + name + type for 1–2 starter habits
  3. “Start your 3-day challenge” CTA
- On complete: set `hasOnboarded`, create `Challenge`, schedule first notification
- Today screen: challenge banner (“Day 2 of 3 — 1 habit left today”)
- End-of-challenge detection in context (run on app foreground + after each log)
- [`components/challenge-complete-modal.tsx`](components/challenge-complete-modal.tsx) — trophy state, stats summary, CTA to Insights

**Exit criteria:** Fresh install flows onboarding → 3-day challenge → celebration on day 3 if habits met.

---

## Phase 5 — Accessory features (Insights tab)

**Goal:** Accountability and consistency without new routes.

Consolidate into **one Insights tab** with 3 sections (tabs or scroll anchors):

1. **Overview** — existing summary cards + best streak (from current explore screen)
2. **Chart** — 7-day consistency bar chart per habit (`react-native-svg`, no heavy chart lib)
3. **History** — reverse-chronological log: “Mon — Drink water (3/3)”, “Sun — Exercise (done)”

Add [`lib/history-utils.ts`](lib/history-utils.ts) to flatten `dailyCounts` + `completedDates` into display events.

**Exit criteria:** User can answer “how consistent was I?” and “what did I do last week?” without leaving the app.

---

## Phase 6 — Retention (notifications + ongoing challenges)

**Goal:** Daily reasons to return.

- [`lib/notifications.ts`](lib/notifications.ts) — permission request (during onboarding step 3 or settings)
- **Local notifications** (v1, Expo Go–friendly):
  - Morning: intention reminder (“Ready for {habit}?”)
  - Evening: nudge if habit incomplete (“Don’t forget {habit}”)
- [`app/settings.tsx`](app/settings.tsx) — master toggle, per-habit enable, default times
- Reschedule on habit add/remove and on day rollover (`AppState` listener)
- **Future hook** (document only, not v1): remote push via EAS for re-engagement campaigns

Optional v1.5: second challenge template (“7-day streak”) unlockable after onboarding — same `Challenge` type, new `id`.

**Exit criteria:** User grants permission; receives at least 1 relevant local notification per day when habits are incomplete.

---

## Phase 7 — Polish, docs, and surface-area audit

- Update [`CLAUDE.md`](CLAUDE.md) / [`AGENTS.md`](AGENTS.md) with architecture, screen map, data model, reward API
- Remove unused starter components if any remain from Expo template
- Lint + manual test matrix: onboarding, volume habit, challenge completion, notification tap opens Today
- Document screen count in README: **6 navigable surfaces** (within budget)

---

## Architecture after upgrade

```mermaid
flowchart LR
  subgraph ui [UI Layer]
    Today[Today tab]
    Insights[Insights tab]
    Onboard[Onboarding]
    Settings[Settings]
  end
  subgraph state [State]
    HabitsCtx[habits-context]
    AppCtx[app-context]
  end
  subgraph services [Services]
    Reward[reward-feedback]
    Notify[notifications]
    Storage[AsyncStorage]
  end
  Today --> HabitsCtx
  Insights --> HabitsCtx
  Onboard --> AppCtx
  HabitsCtx --> Reward
  AppCtx --> Notify
  HabitsCtx --> Storage
  AppCtx --> Storage
```

---

## Risk notes

- **Push notifications:** v1 uses **local** scheduled notifications only (no backend). Remote push needs EAS + device tokens later.
- **Audio:** respect silent mode; use short, low-volume chime; allow disable in Settings alongside haptics.
- **Volume habits:** define “day complete” as `count >= targetPerDay` to keep streak logic simple.
- **Scope control:** defer social/sharing, habit categories, and cloud sync to post-v1.

---

## Suggested implementation order

Phases are sequential; each builds on the last. Phases 3 and 5 can overlap slightly once Phase 1 types are stable, but **do not** add notifications before onboarding (Phase 6 depends on Phase 4).

Estimated effort: **Phases 1–3** = core usable upgrade; **Phases 4–6** = full product vision; **Phase 7** = ship-ready demo.
