# Firebase Setup Guide

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project"
3. Enter project name (e.g., "ai-chatboot")
4. Click "Create project"

## Step 2: Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click **Get started**
3. Enable **Email/Password** provider
4. Click **Save**

## Step 3: Create Firestore Database

1. Go to **Firestore Database**
2. Click **Create database**
3. Select **Start in test mode** (for development)
4. Choose location (closest to you)
5. Click **Create**

## Step 4: Get Firebase Config

1. Go to **Project Settings** (gear icon)
2. Scroll to **Your apps** section
3. Click **Web** icon (or create new web app)
4. Copy the config object

## Step 5: Update Config File

Replace the values in `src/app/config/firebase.config.ts`:

```typescript
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};
```

## Step 6: Test the App

1. Run `npm start` in `ai-chatboot` folder
2. Go to `http://localhost:4200`
3. Sign up with your email
4. Check your email for verification link
5. Click verification link
6. Login with your credentials

## Features

✅ Real email verification
✅ Firebase Authentication
✅ Firestore Database
✅ User data storage
✅ Email notifications
✅ Secure password handling

## Security Rules (Firestore)

For production, update your Firestore rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

Go to **Firestore > Rules** and paste the above rules.
