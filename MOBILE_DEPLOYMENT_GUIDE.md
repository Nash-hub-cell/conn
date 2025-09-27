# Mobile Deployment Guide - Community Connect

This guide will help you deploy the Community Connect app to your mobile device for testing.

## Prerequisites

### 1. System Requirements
- Windows 10/11 (you're on Windows 24H2 ✓)
- At least 8GB RAM
- 20GB free disk space

### 2. Required Software

#### Install Node.js
1. Download Node.js LTS from https://nodejs.org/
2. Run the installer with default settings
3. Restart your terminal/command prompt
4. Verify installation:
   ```bash
   node --version
   npm --version
   ```

#### Install React Native CLI
```bash
npm install -g @react-native-community/cli
```

## Android Setup (Recommended for Windows)

### 1. Install Android Studio
1. Download from https://developer.android.com/studio
2. During installation, ensure these components are selected:
   - Android SDK
   - Android SDK Platform-Tools
   - Android SDK Build-Tools
   - Android Virtual Device (AVD)
   - Intel HAXM (for emulator acceleration)

### 2. Configure Android SDK
1. Open Android Studio
2. Go to Settings → Appearance & Behavior → System Settings → Android SDK
3. Install these SDK versions:
   - Android 13 (API Level 33)
   - Android 12 (API Level 32)
   - Android 11 (API Level 30)

### 3. Set Environment Variables
Add to your system PATH:
1. `ANDROID_HOME`: `C:\Users\%USERNAME%\AppData\Local\Android\Sdk`
2. Add to PATH:
   - `%ANDROID_HOME%\platform-tools`
   - `%ANDROID_HOME%\tools`
   - `%ANDROID_HOME%\tools\bin`

### 4. Enable Developer Options on Your Phone
1. Go to Settings → About Phone
2. Tap "Build Number" 7 times
3. Go back to Settings → Developer Options
4. Enable "USB Debugging"
5. Enable "Install via USB"

### 5. Initialize React Native Project
Since you're missing the native Android files:

1. Run the setup script:
   ```bash
   setup-project.bat
   ```

   Or manually:
   ```bash
   npm install
   npx react-native init CommunityConnectTemp --version 0.72.6 --skip-install
   xcopy /E /Y CommunityConnectTemp\android android\
   rmdir /S /Q CommunityConnectTemp
   npm install
   ```

### 6. Configure Firebase
1. Go to Firebase Console (https://console.firebase.google.com/)
2. Create a new project or select existing "Community Connect" project
3. Add Android app:
   - Package name: `com.communityconnect.app`
   - Download `google-services.json`
   - Place it in `android/app/` directory

### 7. Update Android Configuration
Edit `android/app/build.gradle`:
```gradle
android {
    compileSdkVersion 34
    buildToolsVersion "34.0.0"
    
    defaultConfig {
        applicationId "com.communityconnect.app"
        minSdkVersion 23
        targetSdkVersion 34
        versionCode 1
        versionName "1.0"
    }
}
```

## Deployment Methods

### Method 1: USB Debug (Physical Device)

1. **Connect Your Phone**
   - Connect phone via USB
   - Allow USB debugging when prompted
   - Verify connection: `adb devices`

2. **Install and Run**
   ```bash
   npm run android
   ```

3. **If Build Fails**
   ```bash
   npx react-native clean
   cd android
   .\gradlew clean
   cd ..
   npm run android
   ```

### Method 2: Android Emulator

1. **Create Virtual Device**
   - Open Android Studio → AVD Manager
   - Create new virtual device (Pixel 6 recommended)
   - Choose Android 13 system image
   - Start the emulator

2. **Run App**
   ```bash
   npm run android
   ```

### Method 3: Build APK for Distribution

1. **Generate Signed APK**
   ```bash
   cd android
   .\gradlew assembleRelease
   ```

2. **Install APK on Device**
   ```bash
   adb install app/build/outputs/apk/release/app-release.apk
   ```

## iOS Setup (Optional - Requires Mac)

### 1. Install Xcode
- Download from Mac App Store
- Install Xcode Command Line Tools

### 2. Install CocoaPods
```bash
sudo gem install cocoapods
```

### 3. Configure Firebase for iOS
1. Add iOS app in Firebase Console
2. Download `GoogleService-Info.plist`
3. Add to `ios/CommunityConnect/` directory

### 4. Install iOS Dependencies
```bash
cd ios
pod install
cd ..
```

### 5. Run on iOS
```bash
npm run ios
```

## Troubleshooting

### Common Android Issues

1. **"SDK location not found"**
   - Set ANDROID_HOME environment variable
   - Restart terminal

2. **"adb not found"**
   - Add Android SDK platform-tools to PATH
   - Restart terminal

3. **"Build failed"**
   ```bash
   npx react-native clean
   cd android
   .\gradlew clean
   cd ..
   npm install
   npm run android
   ```

4. **"Unable to load script"**
   ```bash
   npm start -- --reset-cache
   ```

### Firebase Configuration Issues

1. **"Default Firebase app not initialized"**
   - Ensure `google-services.json` is in `android/app/`
   - Check Firebase configuration in code

2. **"API key not found"**
   - Verify Firebase project setup
   - Check app package name matches Firebase configuration

### Performance Issues

1. **App running slowly**
   - Use release build: `npm run android -- --variant=release`
   - Enable Hermes engine in `android/app/build.gradle`

2. **Memory issues**
   - Increase Android emulator RAM
   - Close other applications

## Development Workflow

1. **Start Metro Bundler**
   ```bash
   npm start
   ```

2. **Run on Device**
   ```bash
   npm run android  # For Android
   npm run ios      # For iOS (Mac only)
   ```

3. **Hot Reload**
   - Shake device or press R+R to reload
   - Enable Fast Refresh in dev menu

4. **Debug**
   - Shake device → Debug
   - Use Flipper for advanced debugging
   - Chrome DevTools for JS debugging

## Production Deployment

### Android Play Store
1. Generate signed APK/AAB
2. Create Play Store developer account
3. Upload and publish

### iOS App Store (Mac Required)
1. Build archive in Xcode
2. Upload to App Store Connect
3. Submit for review

## Quick Reference Commands

```bash
# Start development
npm start

# Run on Android
npm run android

# Run on iOS (Mac only)
npm run ios

# Clean and rebuild
npx react-native clean
npm run android

# Check device connection
adb devices

# View device logs
adb logcat *:S ReactNative:V ReactNativeJS:V

# Install APK manually
adb install path/to/app.apk
```

## Support

If you encounter issues:
1. Check React Native documentation: https://reactnative.dev/
2. Search Stack Overflow for specific error messages
3. Check Firebase documentation for Firebase-related issues
4. Use React Native community forums

Remember to test thoroughly on different devices and Android versions before distributing your app!