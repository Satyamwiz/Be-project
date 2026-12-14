# RoomScan AI — Expo React Native Android App

RoomScan AI is a mobile architectural capture prototype built with **React Native**, **Expo (SDK 58)**, **TypeScript**, **Expo Router**, **Expo Camera**, **React Native SVG**, **Three.js + Expo GL**, **React Native Reanimated**, and **AsyncStorage**.

## Simulated Prototype Pipeline Notice

Ordinary mobile RGB camera feeds do not automatically produce metric 3D room measurements without calibrated depth sensors (e.g., ARCore Depth API / LiDAR) or validated SLAM reconstruction. In this prototype:
- The **Camera Scanning** screen opens a real live Android camera feed via `expo-camera` (`CameraView`) with permission handling and Start / Pause / Stop controls.
- The 6-stage scanning pipeline simulates frame capture and geometry estimation, outputting a default sample room (**5.2m × 4.0m × 3.0m = 20.8 m²**, 1 door, 2 windows) that you can immediately customize on the **Configure Room** screen.
- All dimension edits update the **2D SVG Blueprint**, **3D Three.js Room Model**, **AsyncStorage History**, and **PNG / SVG / CSV Exports** in real time.

## Expo Go vs. Development Build Compatibility

This project is configured for **Expo Go compatibility (SDK 58)** on Android:
- `expo-camera`, `expo-file-system`, `expo-media-library`, `expo-sharing`, `expo-gl`, `react-native-svg`, `react-native-reanimated`, `react-native-worklets`, `react-native-view-shot`, and `@react-native-async-storage/async-storage` are all supported in Expo Go (SDK 58).
- If you later integrate native ARCore / Depth SLAM libraries (`@react-three/fiber` with custom JSI bridges or native AR modules), switch to an **Expo Development Build** (`npx expo prebuild` / `eas build --profile development --platform android`).

## Project Structure

```
RoomScanAI/
├── app/
│   ├── _layout.tsx          # Bottom tab navigation & RoomProvider state
│   ├── index.tsx            # Dashboard (KPIs, last scan, recent rooms)
│   ├── scan.tsx             # Live camera scanner + 6-stage progress
│   ├── configure-room.tsx   # Editable room dimensions & openings
│   ├── blueprint.tsx        # 2D SVG blueprint & PNG/SVG/CSV exports
│   ├── model-3d.tsx         # Interactive 3D room model (Expo GL + Three.js)
│   ├── history.tsx          # Persistent AsyncStorage scan history
│   └── settings.tsx         # Theme, units, camera permissions, clear data
├── components/
│   ├── CameraScanner.tsx
│   ├── DashboardCard.tsx
│   ├── Room3D.tsx
│   ├── RoomBlueprint.tsx
│   └── ScanProgress.tsx
├── context/
│   └── RoomContext.tsx
├── constants/
│   └── theme.ts
├── services/
│   ├── export.ts
│   └── storage.ts
├── types/
│   └── room.ts
├── utils/
│   └── layout.ts
├── app.json
├── babel.config.js
├── package.json
└── tsconfig.json
```

## Setup & Launch Commands

```bash
cd RoomScanAI
npm install
npx tsc --noEmit
npx expo start
```

### Run on an Android Emulator

1. Start an Android AVD from Android Studio (`Device Manager`).
2. Run:
   ```bash
   npx expo start --android
   ```

### Run on a Physical Android Phone

1. Install **Expo Go** from the Google Play Store on your Android device.
2. Connect your phone and computer to the same Wi-Fi network (or connect via USB with **USB Debugging** enabled and run `adb reverse tcp:8081 tcp:8081`).
3. Start the server:
   ```bash
   npx expo start
   ```
4. Scan the terminal QR code inside the **Expo Go** app (or press `a` in the terminal when connected via USB).
5. Grant **Camera** and **Media / Storage** permissions when prompted so live preview and PNG/SVG/CSV exports work on-device.
