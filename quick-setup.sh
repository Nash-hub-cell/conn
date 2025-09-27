#!/bin/bash
# Quick Mobile Deployment Setup Script

echo "🚀 Community Connect - Quick Mobile Setup"
echo "========================================"

# Check if Node.js is installed
echo "📋 Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed."
    echo "Please install Node.js from https://nodejs.org/"
    echo "Then rerun this script."
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed."
    exit 1
fi

echo "✅ npm found: $(npm --version)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Check if Android folder exists
if [ ! -d "android" ]; then
    echo "📱 Setting up Android project..."
    echo "This will create the necessary Android files..."
    
    # Create a temporary RN project to get the Android structure
    npx @react-native-community/cli init TempProject --version 0.72.6 --skip-install
    
    # Copy Android folder
    cp -r TempProject/android ./
    cp -r TempProject/ios ./
    
    # Copy other necessary files
    cp TempProject/metro.config.js ./
    cp TempProject/babel.config.js ./
    
    # Clean up
    rm -rf TempProject
    
    echo "✅ Android project structure created"
else
    echo "✅ Android project already exists"
fi

# Install React Native CLI if not installed
echo "🔧 Setting up React Native CLI..."
npm install -g @react-native-community/cli

echo ""
echo "🎉 Setup Complete!"
echo ""
echo "Next steps:"
echo "1. Install Android Studio from https://developer.android.com/studio"
echo "2. Set up your Android device for USB debugging"
echo "3. Run: npm run android"
echo ""
echo "For detailed instructions, see MOBILE_DEPLOYMENT_GUIDE.md"