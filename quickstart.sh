#!/bin/bash
# ContainerGuard Quick Start Script
# This script helps set up and run the ContainerGuard backend

set -e

echo "=========================================="
echo "  ContainerGuard - Quick Start"
echo "=========================================="
echo ""

# Check Node version
echo "✓ Checking Node.js version..."
node --version

# Check npm
echo "✓ Checking npm..."
npm --version

# Check if Trivy is installed
echo "✓ Checking Trivy installation..."
if command -v trivy &> /dev/null; then
    trivy version
else
    echo "⚠ Warning: Trivy is not installed!"
    echo "  Install Trivy to enable scanning: https://github.com/aquasecurity/trivy"
fi

echo ""
echo "=========================================="
echo "  Installation Steps"
echo "=========================================="
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "1. Installing dependencies..."
    npm install
    echo "✓ Dependencies installed"
else
    echo "✓ Dependencies already installed"
fi

echo ""
echo "2. Environment Configuration"
if [ ! -f ".env" ]; then
    echo "   Creating .env from template..."
    cp .env.example .env
    echo "   ⚠ Please edit .env with your configuration"
else
    echo "   ✓ .env already exists"
fi

echo ""
echo "=========================================="
echo "  Configuration Checklist"
echo "=========================================="
echo ""
echo "Before starting, ensure:"
echo "  ☐ MongoDB is running"
echo "  ☐ .env file is configured"
echo "  ☐ Trivy is installed"
echo "  ☐ Port 5000 is available"
echo ""

echo "=========================================="
echo "  Starting Server"
echo "=========================================="
echo ""
echo "To start the server:"
echo ""
echo "  Development (with auto-reload):"
echo "    npm run dev"
echo ""
echo "  Production:"
echo "    npm start"
echo ""
echo "Server will run at: http://localhost:5000"
echo ""

echo "=========================================="
echo "  Testing the API"
echo "=========================================="
echo ""
echo "1. Register a user:"
echo '   curl -X POST http://localhost:5000/api/auth/register \'
echo '     -H "Content-Type: application/json" \'
echo '     -d '"'"'{
echo '       "email": "developer@example.com",
echo '       "password": "SecurePassword123",
echo '       "role": "developer"
echo '     }'"'"''
echo ""
echo "2. View full API documentation in:"
echo "   - README.md (complete guide)"
echo "   - API_TESTING_GUIDE.js (endpoint examples)"
echo ""

echo "=========================================="
echo "  Setup Complete!"
echo "=========================================="
echo ""
