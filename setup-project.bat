@echo off
color 0A
echo.
echo     🚀 Community Connect - Mobile Deployment Setup
echo     ===============================================
echo.

REM Check if Node.js is installed
echo 📋 Checking prerequisites...
node --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed.
    echo Please install Node.js from https://nodejs.org/
    echo Then rerun this script.
    pause
    exit /b 1
)

for /f "tokens=*" %%a in ('node --version') do set NODE_VERSION=%%a
echo ✅ Node.js found: %NODE_VERSION%

npm --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ npm is not installed.
    pause
    exit /b 1
)

for /f "tokens=*" %%a in ('npm --version') do set NPM_VERSION=%%a
echo ✅ npm found: %NPM_VERSION%
echo.

REM Install dependencies
echo 📦 Installing dependencies...
npm install
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)
echo ✅ Dependencies installed successfully
echo.

REM Check if Android folder exists
if not exist "android" (
    echo 📱 Setting up Android project structure...
    echo This will create the necessary Android and iOS files...
    echo.
    
    REM Install React Native CLI globally
    echo 🔧 Installing React Native CLI...
    npm install -g @react-native-community/cli
    
    REM Initialize React Native project with proper structure
    echo 🏗️ Creating React Native project structure...
    npx @react-native-community/cli init CommunityConnectTemp --version 0.72.6 --skip-install
    
    if not exist "CommunityConnectTemp" (
        echo ❌ Failed to create temporary project
        pause
        exit /b 1
    )
    
    REM Copy the Android and iOS folders to current directory
    echo 📁 Copying native project files...
    if exist "CommunityConnectTemp\android" (
        xcopy /E /Y "CommunityConnectTemp\android" "android\"
        echo ✅ Android files copied
    )
    
    if exist "CommunityConnectTemp\ios" (
        xcopy /E /Y "CommunityConnectTemp\ios" "ios\"
        echo ✅ iOS files copied
    )
    
    REM Copy other necessary configuration files
    if exist "CommunityConnectTemp\metro.config.js" (
        copy "CommunityConnectTemp\metro.config.js" ".\metro.config.js"
    )
    
    REM Clean up temporary project
    echo 🧹 Cleaning up temporary files...
    rmdir /S /Q "CommunityConnectTemp"
    echo ✅ Cleanup complete
) else (
    echo ✅ Android project already exists
)

echo.
REM Final dependency installation
echo 🔄 Final dependency installation...
npm install
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed final dependency installation
    pause
    exit /b 1
)

echo.
echo 🎉 Setup Complete!
echo ==================
echo.
echo Next steps:
echo 1. Install Android Studio from https://developer.android.com/studio
echo 2. Set up Android SDK and environment variables
echo 3. Enable USB debugging on your Android device
echo 4. Connect your device and run: npm run android
echo.
echo 📖 For detailed instructions, see MOBILE_DEPLOYMENT_GUIDE.md
echo.
echo Press any key to continue...
pause >nul