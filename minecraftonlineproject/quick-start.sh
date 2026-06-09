#!/bin/bash
# Quick Start Script for Minecraft Online

echo "🎮 Minecraft Online - Quick Start Setup"
echo "========================================"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 20+ from nodejs.org"
    exit 1
fi

echo "✅ Node.js $(node --version) found"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

echo ""
echo "✅ Installation complete!"
echo ""

# Build WASM
echo "🔨 Building WASM files..."
npm run wasm:compile

echo ""
echo "✅ WASM build complete!"
echo ""

# Validate mods
echo "🎯 Validating mods..."
npm run mods:validate

echo ""
echo "✅ Mod validation complete!"
echo ""

# Instructions
echo "🚀 Ready to start development!"
echo ""
echo "To start the development server:"
echo "  npm run dev"
echo ""
echo "Then open your browser to:"
echo "  http://localhost:3000"
echo ""
echo "To build for production:"
echo "  npm run build"
echo "  npm run start"
echo ""
echo "To deploy to Vercel:"
echo "  npm install -g vercel"
echo "  vercel login"
echo "  vercel --prod"
echo ""
echo "For more information, see README.md"
echo ""
