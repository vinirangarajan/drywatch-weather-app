# DryWatch

A Google Play Store–ready Android mobile app built with **React Native** and **Expo (SDK 58)** that monitors local weather, estimates outdoor laundry drying time, and sends alerts or loud alarms when rain, storms, snowfall, strong wind, or high humidity threaten drying clothes.

## Features

- **Live Weather & Forecast**: Automatically detects GPS location (or searches by city) and fetches current conditions and 3-hour forecasts from OpenWeatherMap.
- **Laundry Drying Time Estimator**: Calculates realistic drying times (minimum **3 hours**) based on temperature, humidity, wind speed, cloud cover/daylight, fabric type (`Everyday`, `Delicates`, `Whites & Brights`, `Heavy / Denim`), and placement (`Direct Sun` vs `Covered / Shade`).
- **Weather Damage Alerts & Loud Alarm Mode**:
  - Detects active or incoming **rain, thunderstorms/storms, snowfall, dust/squalls, strong wind, high humidity, and freezing temperatures**.
  - Choose between **Send Alert** (standard notification) and **Trigger Alarm** (`MAX`-priority sticky notification with heavy vibration).
- **Background Sky Watch**: Uses Android `WorkManager` (`expo-background-task`) to check weather every ~15 minutes while a drying session is active, plus a scheduled reminder when drying time finishes.
- **Dark / Light / System Themes**: Supports automatic system theme, light mode, and dark mode.

## Tech Stack & OOP Architecture

- **Language**: TypeScript (strict mode)
- **Framework**: React Native `0.88.2`, Expo `~58.1.4`
- **Services (OOP)**:
  - `BaseWeatherProvider` (abstract) → `OpenWeatherProvider` → `WeatherService` (`src/services/weatherApi.ts`)
  - `DryingAnalyzer` (`src/services/dryingEngine.ts`)
  - `DryingSessionManager` (`src/services/dryingManager.ts`)
- **Native Modules**: `expo-location`, `expo-notifications`, `expo-background-task`, `expo-task-manager`, `@react-native-async-storage/async-storage`, `expo-build-properties`

## Project Structure

```text
├── App.tsx                                  # Root component, GPS init, theme & 3-tab shell
├── app.json                                 # Expo config, permissions, icon, R8 & arm64-v8a
├── eas.json                                 # EAS preview (.apk) & production (.aab) profiles
├── assets/                                  # Custom DryWatch icons & splash assets
└── src/
    ├── theme.ts                             # Light & Dark color palettes
    ├── types/weather.ts                     # Data models & default thresholds
    ├── screens/
    │   ├── HomeScreen.tsx                   # Drying monitor, estimator, score & forecast
    │   ├── AlertsScreen.tsx                 # Live status, filter chips & alert history
    │   └── SettingsScreen.tsx               # Theme, location, Alert/Alarm & thresholds
    └── services/
        ├── weatherApi.ts                    # OOP OpenWeatherMap provider & facade
        ├── dryingEngine.ts                  # Drying time & damage risk analyzer
        ├── dryingManager.ts                 # Session lifecycle coordinator
        ├── notifications.ts                 # Android channels, alerts, alarms & timers
        ├── backgroundMonitor.ts             # 15-min background WorkManager task
        ├── storage.ts                       # AsyncStorage persistence
        └── __tests__/dryingEngine.test.ts   # Unit tests
```

## Development & Testing

```bash
# Install dependencies
npm install

# Typecheck
npx tsc --noEmit

# Run unit tests
npx tsx --test src/services/__tests__/dryingEngine.test.ts

# Run Expo diagnostics
npx expo-doctor
```

## Building for Android & Google Play Store

```bash
# Preview APK for direct phone testing
npx eas-cli@latest build --platform android --profile preview

# Production AAB for Google Play Store
npx eas-cli@latest build --platform android --profile production
```
