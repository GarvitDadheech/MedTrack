# MedTrack Lite - Personal Medication Reminder App

A full-stack mobile application that helps users take medicines on time and maintain a clear dosage history with simple reminders and backend-backed tracking.

## Problem Statement

Many people miss medication doses due to:
- Busy schedules and forgetfulness
- Lack of structured reminders
- No simple way to track what was taken and when
- Existing solutions are often too complex or cluttered

**MedTrack Lite** solves these problems by:
- Sending local notification reminders
- Allowing users to explicitly confirm doses
- Storing all dose logs on the backend
- Clearly highlighting missed doses

## Tech Stack

### Frontend (Mobile App)
- **Framework**: React Native with Expo
- **Navigation**: Expo Router
- **State Management**: Redux Toolkit
- **UI Components**: Custom components with white/green theme
- **Fonts**: Poppins (via expo-google-fonts)
- **Notifications**: Expo Notifications (local push notifications)
- **Authentication**: Google OAuth via @react-native-google-signin/google-signin
- **Storage**: AsyncStorage (for JWT tokens)

### Backend (Server)
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Architecture**: MVC (Model-View-Controller)
- **Database**: PostgreSQL (running in Docker)
- **Authentication**: Google OAuth 2.0 + JWT
- **Validation**: Zod (for API and environment validation)
- **Logging**: Winston
- **Scheduled Jobs**: node-cron (for missed dose detection)

### Database
- **Type**: PostgreSQL
- **Containerization**: Docker & Docker Compose
- **Timezone**: IST (Asia/Kolkata)

## Features Implemented

### Core Features (MVP)
1. **Google Authentication**
   - Secure Google OAuth sign-in
   - JWT-based session management
   - Token verification on app launch

2. **Medicine Management**
   - Add medicine with name, dosage, frequency, start date, and duration
   - Edit medicine details
   - Delete medicine schedules
   - Support for once daily, twice daily, and custom time schedules

3. **Local Push Notifications**
   - Scheduled reminders on device
   - Works when app is closed
   - No internet required for delivery
   - Notification tap opens app to confirmation screen

4. **Dose Confirmation & Logging**
   - Mark doses as taken
   - Backend records user ID, medicine ID, and timestamp
   - Real-time sync with backend

5. **Dose History**
   - View taken doses with timestamps
   - Filter by date or medicine
   - Clean, organized history view

6. **Missed Dose Detection**
   - Backend cron job detects missed doses
   - Compares scheduled time vs. logged confirmation
   - Highlights missed doses in dedicated screen

### UI/UX Features
- Clean white and green theme
- Consistent layout and spacing
- Loading states for async operations
- Toast notifications for success/error feedback
- Haptic feedback for user interactions
- Responsive design
- Custom date and time pickers (12-hour format with AM/PM)
- Pull-to-refresh functionality

## Project Structure

```
MedTrack/
├── MedTrack-mobile/          # React Native mobile app
│   ├── app/                  # Expo Router screens
│   │   ├── (auth)/          # Authentication screens
│   │   ├── (tabs)/          # Main app screens (tabs)
│   │   ├── add-medicine.tsx
│   │   ├── medicine-details.tsx
│   │   └── dose-confirmation.tsx
│   ├── components/          # Reusable UI components
│   ├── services/           # API, Auth, Notifications
│   ├── store/              # Redux store and slices
│   ├── constants/          # Theme and config
│   └── hooks/              # Custom React hooks
│
└── server/                  # Node.js backend
    ├── src/
    │   ├── api/
    │   │   ├── controllers/    # Request handlers
    │   │   ├── routes/          # API route definitions
    │   │   └── services/       # Business logic (class-based)
    │   ├── config/              # Database, environment
    │   ├── middleware/          # Auth, error handling
    │   ├── jobs/                # Scheduled cron jobs
    │   ├── models/              # TypeScript interfaces
    │   └── utils/               # JWT, logger utilities
    ├── schema.sql              # Database schema
    └── docker-compose.yml       # PostgreSQL container
```

## How to Run the Project Locally

### Prerequisites
- Node.js (v18 or higher)
- Docker and Docker Compose
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (for iOS) or Android Emulator (for Android)
- Google OAuth credentials (Client ID)

### Step 1: Clone the Repository
```bash
git clone <your-repo-url>
cd MedTrack
```

### Step 2: Set Up Backend

1. **Navigate to server directory:**
   ```bash
   cd server
   ```

2. **Start PostgreSQL in Docker:**
   ```bash
   docker-compose up -d
   ```
   This will:
   - Start PostgreSQL container on port 5432
   - Automatically initialize database schema

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file:
   ```env
   NODE_ENV=development
   PORT=3000
   
   # Database (PostgreSQL running in Docker)
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=medtrack
   DB_USER=postgres
   DB_PASSWORD=postgres
   
   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRES_IN=7d
   
   # Google OAuth Client ID
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   
   # CORS
   CORS_ORIGIN=*
   ```

5. **Start the backend server:**
   ```bash
   npm run dev
   ```
   
   Server will start on `http://localhost:3000`

### Step 3: Set Up Mobile App

1. **Navigate to mobile app directory:**
   ```bash
   cd ../MedTrack-mobile
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   
   Create a `.env` file in the root directory:
   ```env
   EXPO_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
   EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api (use ngrok)
   ```
   
   **Note**: For Android, you'll need to configure SHA-1 fingerprint in Google Cloud Console.

4. **Start the development server:**
   ```bash
   npm start
   ```
   
   Then press:
   - `i` for iOS simulator
   - `a` for Android emulator
   - Scan QR code with Expo Go app on physical device

   **Note**: This app requires a development build (not Expo Go) due to native modules like Google Sign-In.

### Step 4: Build for Android/iOS (Development Build)

For Android:
```bash
npx expo run:android
```

For iOS:
```bash
npx expo run:ios
```

## API Documentation

For complete API documentation, see [server/README.md](./server/README.md).

## Database Schema

See [server/schema.sql](./server/schema.sql) for complete database schema.

## Development Commands

### Backend
```bash
cd server
npm run dev      # Start development server with hot-reload
npm run build    # Build TypeScript to JavaScript
npm start        # Run production build
npm run lint     # Run ESLint
```

### Mobile App
```bash
cd MedTrack-mobile
npm start        # Start Expo development server
npm run android  # Build and run on Android
npm run ios      # Build and run on iOS
```

### Database
```bash
# Start PostgreSQL
docker-compose up -d

# Stop PostgreSQL
docker-compose down

# Reset database (removes all data)
docker-compose down -v
docker-compose up -d

# Connect to PostgreSQL
docker exec -it medtrack-postgres psql -U postgres -d medtrack
```

## Notes

- All times in the application are in IST (Asia/Kolkata)
- Backend runs locally (not in Docker) for better log visibility
- PostgreSQL runs in Docker container
- Notifications are scheduled locally on device
- JWT tokens are stored in AsyncStorage
- All API calls are authenticated with Bearer tokens

---

For detailed setup instructions:
- Mobile App: See [MedTrack-mobile/README.md](./MedTrack-mobile/README.md)
- Backend: See [server/README.md](./server/README.md)
