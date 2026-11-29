# DailyDiary

**DailyDiary** is an offline-first personal life archive, narrative daily journal, habit tracker, and media shelf built with **React Native**, **Expo**, **Expo Router**, **TypeScript**, and **SQLite**.

Designed with a **Cozy Retro Pixel-Art & Forest RPG** aesthetic (`#3D5A3C` forest moss green, `#1E2B1E` deep pine charcoal surfaces & dock, `#E8ECE8` crisp pixel banners with `2–3px` `#111611` borders, monospace pixel headers, and custom SVG pixel-art cat & forest accents), DailyDiary brings daily reflection, shared ISO-week notes, practical task lists, recurring rituals, and favorite books & films into one private mobile space.

---

## Key Features

### 1. Journal & Calendar (`Journal` Tab)
- **Interactive Monthly Calendar:** Browse any date with multi-dot indicators highlighting logged diary entries, completed habits, and daily tasks, plus a collapse/expand toggle and `"Today"` shortcut.
- **Weekly Notes (`weekly_notes`):** Automatically keyed by the ISO week of the selected calendar date (e.g., `2026-W48`) so selecting any day within the same week loads and edits that week's shared note.
- **Quick Habit Check-in Strip:** Horizontally scrollable pixel toggles synced directly with your active habits.
- **Daily To-Do Checklist ("Daily Tasks"):** Add, check/uncheck, and delete tasks tied to any calendar date with a live completion badge.
- **Pixel Forest Daily Journal:** Features a pixel-art cat resting on top of a crisp `#E8ECE8` `"Entry Title"` banner, mood selector (`1–5`), photo memory attachment via `expo-image-picker`, dark `#1E2B1E` `"Write something..."` area, and retro `"Submit"` button.

### 2. Habit Tracker (`Habits` Tab)
- **Custom Habit Creation & Editing:** Pick from a curated set of `lucide-react-native` icons and warm editorial accent colors.
- **Live Streak Analytics:** Real-time calculation of **Current Streak** and **Best Streak** alongside a 14-day consistency percentage.
- **Interactive 14-Day Consistency Grid:** Tap any day square to log or backfill habits directly; changes sync immediately with Tab 1's Quick Habit bar.

### 3. Media Shelf (`Shelf` Tab)
- **Books Read & Movies/Series Archive:** Top segmented control with dynamic year filter pills (`All`, `2026`, `2025`, and any logged years).
- **Editorial 2-Column Covers:** Upload custom cover art via `expo-image-picker` or let DailyDiary generate a refined typographic book/poster cover automatically.
- **Ratings & Favorite Quotes:** Log completion dates, 1–5 star ratings, personal notes, and a **Favorite Quote / Line** that automatically populates both the Home screen's Daily Quote banner and Insights' Quotes Jar.

### 4. Year in Review, Quotes Jar & Security (`Insights` Tab)
- **Year in Review Bento Dashboard:** Live SQLite aggregations filtered by year — Journal Entries & average mood, Tasks Completed, Books & Movies count, Top Habit & Best Streak, and annual check-in totals.
- **Quotes Jar:** Searchable, scrollable archive of every saved quote across your media shelf with native Share/Copy support.
- **App Lock Security (PIN + Biometrics):**
  - 4-digit PIN lock stored securely via `expo-secure-store` with optional **Face ID / Touch ID / Fingerprint** unlock via `expo-local-authentication`.
  - First-launch PIN setup flow (with `"Skip for now"`), automatic re-locking when returning from the background, PIN management (Enable / Change / Disable), and a **"Lock App Now"** button for instant testing.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native (`0.88`), Expo SDK (`~58.1`), TypeScript (`strict`) |
| Navigation | Expo Router (`app/(tabs)`) with typed routes |
| Local Database | `expo-sqlite` (offline-first, WAL mode, foreign keys, indexed queries) |
| Security & Auth | `expo-secure-store`, `expo-local-authentication` |
| Calendar & Media | `react-native-calendars`, `expo-image-picker` |
| Icons & UI | `lucide-react-native`, `react-native-svg`, `react-native-safe-area-context` |

### SQLite Schema (`dailydiary.db`)
- `weekly_notes` — `week_key` (PRIMARY KEY, ISO week e.g. `2026-W48`), `content`, `updated_at`
- `journal_entries` — `id`, `date` (UNIQUE), `title`, `content`, `mood` (1–5), `photo_uri`, `created_at`
- `todos` — `id`, `date`, `text`, `is_completed`, `created_at`
- `habits` — `id`, `name`, `icon`, `color`, `archived`, `created_at`
- `habit_logs` — `id`, `habit_id` (FK -> `habits`), `date`, `completed`, `created_at`, `UNIQUE(habit_id, date)`
- `media_items` — `id`, `type` (`book` | `movie` | `series`), `title`, `creator`, `cover_uri`, `completed_date`, `rating` (1–5), `favorite_quote`, `notes`, `created_at`

---

## Project Structure

```text
.
├── app/
│   ├── _layout.tsx                 # Root stack, SQLite initialization & AppLockProvider
│   └── (tabs)/
│       ├── _layout.tsx             # 4-tab bottom navigation with editorial theme
│       ├── index.tsx               # Tab 1: Calendar, Daily Quote, Quick Habits, Tasks & Diary
│       ├── habits.tsx              # Tab 2: Habit Tracker, Streaks & 14-day Consistency Grid
│       ├── shelf.tsx               # Tab 3: Books & Movies/Series Media Shelf
│       └── insights.tsx            # Tab 4: Year in Review, Quotes Jar & Security Settings
├── src/
│   ├── components/
│   │   ├── HabitEditorModal.tsx    # Create/edit habit modal (icon & accent color picker)
│   │   ├── HabitIcon.tsx           # Curated Lucide icon renderer
│   │   ├── JournalEditorModal.tsx  # Editorial diary editor (mood 1-5 & photo attachment)
│   │   ├── LockScreen.tsx          # 4-digit PIN + Biometric overlay & AppLockProvider
│   │   ├── MediaCover.tsx          # Photo cover or generated typographic book/film cover
│   │   ├── MediaDetailModal.tsx    # Full media item detail & favorite quote view
│   │   ├── MediaEditorModal.tsx    # Add/edit media modal (stars, cover picker, quote)
│   │   └── PinSetupModal.tsx       # Enable / change / disable PIN keypad modal
│   ├── db/
│   │   └── database.ts             # SQLite initialization, CRUD helpers & analytics queries
│   ├── theme/
│   │   └── index.ts                # Light/Dark editorial color palette, typography & spacing
│   ├── types/
│   │   └── index.ts                # Shared TypeScript interfaces & domain models
│   └── utils/
│       └── security.ts             # SecureStore PIN & LocalAuthentication helpers
├── app.json
├── package.json
└── tsconfig.json
```

---

## Getting Started

### Prerequisites
- **Node.js** (v20+ recommended) & **npm**
- **Expo Go** on iOS/Android, or an Android Emulator / iOS Simulator

### Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the Expo development server:**
   ```bash
   npx expo start
   ```

3. **Launch on a device or emulator:**
   - Scan the QR code with **Expo Go** (Android) or the Camera app (iOS), or
   - Press `a` for Android Emulator / `i` for iOS Simulator.

   > **Note on native modules:** `expo-sqlite`, `expo-image-picker`, `expo-secure-store`, and `expo-local-authentication` work on mobile devices. For full Face ID / biometric testing in production-like environments, build a development build with `npx expo run:ios` or `npx expo run:android`.

### Type Checking & Linting

```bash
npx tsc --noEmit
npx expo lint
```
