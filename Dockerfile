FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV HOME=/root
ENV DISPLAY=:1
ENV NODE_ENV=production

# ============================================
# System Dependencies
# ============================================
RUN apt-get update && apt-get install -y \
    # Desktop Environment (lightweight)
    xfce4 \
    xfce4-terminal \
    dbus-x11 \
    # VNC Server
    tigervnc-standalone-server \
    tigervnc-common \
    # Web Browser
    firefox-esr \
    # File Manager & Tools
    thunar \
    mousepad \
    ristretto \
    # System utilities
    htop \
    neofetch \
    wget \
    curl \
    git \
    nano \
    vim \
    unzip \
    zip \
    # Build tools
    build-essential \
    python3 \
    python3-pip \
    # Process manager
    supervisor \
    # Reverse proxy
    nginx \
    # Fonts
    fonts-noto-color-emoji \
    fonts-dejavu \
    fonts-liberation \
    # Locales
    locales \
    # X11 utilities
    x11-utils \
    x11-xserver-utils \
    xdg-utils \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Set locale
RUN locale-gen en_US.UTF-8
ENV LANG=en_US.UTF-8
ENV LC_ALL=en_US.UTF-8

# ============================================
# Install websockify
# ============================================
RUN pip3 install --no-cache-dir websockify numpy

# ============================================
# Install Node.js 20
# ============================================
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && npm install -g npm@latest

# ============================================
# Setup VNC
# ============================================
RUN mkdir -p /root/.vnc /root/Desktop /root/Documents /root/Downloads

# VNC startup script
RUN echo '#!/bin/bash\n\
    unset SESSION_MANAGER\n\
    unset DBUS_SESSION_BUS_ADDRESS\n\
    export XKL_XMODMAP_DISABLE=1\n\
    exec startxfce4\n' > /root/.vnc/xstartup \
    && chmod +x /root/.vnc/xstartup

# ============================================
# Create app directories
# ============================================
WORKDIR /app
RUN mkdir -p frontend backend

# ============================================
# Install Frontend Dependencies & Build
# ============================================
COPY frontend/package*.json ./frontend/
WORKDIR /app/frontend
RUN npm ci --only=production=false

COPY frontend/ ./
RUN npm run build

# ============================================
# Install Backend Dependencies
# ============================================
WORKDIR /app/backend
COPY backend/package*.json ./

# Install with build tools for native modules (node-pty)
RUN npm ci

COPY backend/ ./

# Create cache directory
RUN mkdir -p cache && chmod 777 cache

# ============================================
# Copy Configuration Files
# ============================================
WORKDIR /app
COPY nginx.conf /etc/nginx/nginx.conf
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY start.sh /start.sh
RUN chmod +x /start.sh

# ============================================
# Desktop Customization (optional)
# ============================================
COPY desktop/ /root/Desktop/ 2>/dev/null || true

# Create some default desktop items
RUN echo '[Desktop Entry]\n\
    Version=1.0\n\
    Type=Application\n\
    Name=Terminal\n\
    Exec=xfce4-terminal\n\
    Icon=utilities-terminal\n\
    Categories=System;\n' > /root/Desktop/Terminal.desktop \
    && chmod +x /root/Desktop/Terminal.desktop

RUN echo '[Desktop Entry]\n\
    Version=1.0\n\
    Type=Application\n\
    Name=File Manager\n\
    Exec=thunar\n\
    Icon=system-file-manager\n\
    Categories=System;\n' > /root/Desktop/Files.desktop \
    && chmod +x /root/Desktop/Files.desktop

RUN echo '[Desktop Entry]\n\
    Version=1.0\n\
    Type=Application\n\
    Name=Firefox\n\
    Exec=firefox-esr\n\
    Icon=firefox-esr\n\
    Categories=Network;\n' > /root/Desktop/Firefox.desktop \
    && chmod +x /root/Desktop/Firefox.desktop

# ============================================
# Expose port & Start
# ============================================
EXPOSE 7860

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:7860/api/auth/verify || exit 1

CMD ["/start.sh"]