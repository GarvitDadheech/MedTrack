# MedTrack Mobile

Mobile application for MedTrack Lite - Personal Medication Reminder App

## Setup

### Prerequisites

- Node.js (v18 or higher)
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (for iOS development) or Android Emulator (for Android development)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   
   Create a `.env` file in the root directory:
   ```
   EXPO_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
   ```

4. **Start the development server:**
   ```bash
   npm start
   ```

   Then press:
   - `i` for iOS simulator
   - `a` for Android emulator
   - Scan QR code with Expo Go app on your physical device

## Features

- Google OAuth authentication
- Medicine management (add, edit, delete)
- Local push notifications for medication reminders
- Dose history tracking
- Missed dose detection
- Clean white and green UI theme

## Project Structure

```
app/
├── (auth)/          # Authentication screens
├── (tabs)/          # Main app screens (tabs)
├── add-medicine.tsx # Add/Edit medicine screen
└── _layout.tsx      # Root layout

components/
└── ui/              # Reusable UI components

services/
├── api.ts           # API service
├── auth.ts          # Authentication service
└── notifications.ts # Notification service

constants/
├── theme.ts         # Theme configuration
└── config.ts        # App configuration
```

## API Integration

The app connects to the backend API. Make sure the backend server is running at the configured `API_BASE_URL`.

See `server/README.md` for API documentation.

## Notifications

The app uses Expo Notifications for local push notifications. Make sure to:
- Request notification permissions on first launch
- Schedule notifications when medicines are added
- Handle notification taps to open the app