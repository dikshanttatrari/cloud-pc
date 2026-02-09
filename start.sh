#!/bin/bash
set -e

echo "=========================================="
echo "☁️  Cloud PC - Starting..."
echo "=========================================="

# Create log directory
mkdir -p /var/log/supervisor

# Clean up any stale VNC locks
rm -rf /tmp/.X1-lock /tmp/.X11-unix/X1 2>/dev/null || true

# Set VNC password (no password for internal use)
mkdir -p /root/.vnc
echo "" | vncpasswd -f > /root/.vnc/passwd 2>/dev/null || true
chmod 600 /root/.vnc/passwd 2>/dev/null || true

# Fix permissions
chmod -R 755 /root/Desktop 2>/dev/null || true

# Display environment info (without secrets)
echo ""
echo "📋 Environment:"
echo "   NODE_ENV: ${NODE_ENV:-development}"
echo "   Telegram: ${TELEGRAM_API_ID:+Configured ✅}"
echo "   Password: ${CLOUD_PC_PASSWORD:+Set ✅}"
echo ""

# Verify backend can start
echo "🔍 Checking backend..."
cd /app/backend
if node -e "require('./server.js')" 2>/dev/null; then
    echo "   Backend OK ✅"
else
    echo "   Backend check skipped (will start via supervisor)"
fi

# Start all services via supervisor
echo ""
echo "🚀 Starting services..."
echo "=========================================="

exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf