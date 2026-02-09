---
title: Cloud PC
emoji: 🖥️
colorFrom: purple
colorTo: blue
sdk: docker
app_port: 7860
pinned: true
---

# ☁️ Cloud PC

A full Linux desktop accessible from your browser with:

- 🖥️ Full Linux Desktop (XFCE)
- ⌨️ Web Terminal
- 📁 File Manager (Telegram-backed, 2GB uploads)
- 📊 System Monitor
- 🔒 Password Protected

## Environment Variables (Set in Space Secrets)

- `CLOUD_PC_PASSWORD` - Login password
- `JWT_SECRET` - Random string for JWT tokens
- `TELEGRAM_API_ID` - From my.telegram.org
- `TELEGRAM_API_HASH` - From my.telegram.org
- `TELEGRAM_SESSION` - Session string from telegram-login.js
- `TELEGRAM_CHAT_ID` - Your storage group/channel ID
