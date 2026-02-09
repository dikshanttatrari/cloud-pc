// ======================
// ENVIRONMENT & IMPORTS
// ======================
const envPath = require("path").join(__dirname, "..", ".env");
if (require("fs").existsSync(envPath)) {
  require("dotenv").config({ path: envPath });
}

const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");
const os = require("os");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const cors = require("cors");
const { execSync } = require("child_process");
const {
  authMiddleware,
  generateToken,
  verifyToken,
} = require("./middleware/auth");
const TelegramStorage = require("./services/telegram");

// Try to load node-pty for real terminal (works on Linux/Docker)
let pty = null;
try {
  pty = require("node-pty");
  console.log("✅ node-pty loaded - Full terminal available");
} catch (e) {
  console.log("⚠️  node-pty not available - Using basic terminal");
}

const app = express();
const server = http.createServer(app);

// ======================
// CONFIGURATION
// ======================
const PASSWORD = process.env.CLOUD_PC_PASSWORD || "admin123";
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PRODUCTION = NODE_ENV === "production";

// Debug: Show config (hide secrets)
console.log("");
console.log("🔧 Configuration:");
console.log(`   NODE_ENV: ${NODE_ENV}`);
console.log(`   PORT: ${PORT}`);
console.log(`   Password: ${"*".repeat(PASSWORD.length)}`);
console.log(
  `   Telegram API ID: ${process.env.TELEGRAM_API_ID ? "✅ Set" : "❌ Not set"}`,
);
console.log(
  `   Telegram Session: ${process.env.TELEGRAM_SESSION ? "✅ Set" : "❌ Not set"}`,
);
console.log("");

// ======================
// TELEGRAM STORAGE
// ======================
let telegramStorage = null;

async function initTelegram() {
  if (process.env.TELEGRAM_API_ID && process.env.TELEGRAM_SESSION) {
    try {
      telegramStorage = new TelegramStorage();
      await telegramStorage.connect();
      console.log("✅ Telegram GramJS Storage ready (2GB uploads!)");
      return true;
    } catch (err) {
      console.error("❌ Telegram init failed:", err.message);
      console.log("⚠️  Falling back to local storage");
      telegramStorage = null;
      return false;
    }
  } else {
    console.log("⚠️  Telegram credentials not set - using local storage");
    return false;
  }
}

// ======================
// MIDDLEWARE
// ======================
app.use(cors());
app.use(express.json());

// Request logging (production)
if (IS_PRODUCTION) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      if (req.path !== "/health" && req.path !== "/api/health") {
        console.log(
          `${req.method} ${req.path} ${res.statusCode} ${duration}ms`,
        );
      }
    });
    next();
  });
}

// Error handler
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res
    .status(500)
    .json({ error: IS_PRODUCTION ? "Internal server error" : err.message });
});

// ======================
// PUBLIC ROUTES (no auth)
// ======================

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    telegram: telegramStorage?.connected || false,
    version: "1.0.0",
  });
});

// Auth - Login
app.post("/auth/login", (req, res) => {
  const { password } = req.body;

  if (password === PASSWORD) {
    const token = generateToken();
    console.log("✅ Login successful");
    res.json({
      success: true,
      token,
      message: "Welcome to Cloud PC!",
    });
  } else {
    console.log("❌ Login failed - wrong password");
    res.status(401).json({
      success: false,
      error: "Wrong password",
    });
  }
});

// Auth - Verify token
app.get("/auth/verify", (req, res) => {
  const token =
    req.headers.authorization?.replace("Bearer ", "") || req.query.token;

  if (!token) {
    return res.json({ valid: false });
  }

  const decoded = verifyToken(token);
  res.json({ valid: !!decoded });
});

// ======================
// PROTECTED ROUTES (auth required)
// ======================
app.use(authMiddleware);

// ======================
// SYSTEM STATS
// ======================
app.get("/system", (req, res) => {
  try {
    const cpus = os.cpus();
    const cpuUsage =
      cpus.reduce((acc, cpu) => {
        const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
        const idle = cpu.times.idle;
        return acc + ((total - idle) / total) * 100;
      }, 0) / cpus.length;

    const totalRam = os.totalmem() / (1024 * 1024);
    const freeRam = os.freemem() / (1024 * 1024);
    const usedRam = totalRam - freeRam;

    const diskInfo = getDiskInfo();
    const uptimeSeconds = os.uptime();
    const hours = Math.floor(uptimeSeconds / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);

    const storageStats = telegramStorage ? telegramStorage.getStats() : null;

    res.json({
      cpu: cpuUsage,
      ramTotal: totalRam,
      ramUsed: usedRam,
      diskTotal: diskInfo.total,
      diskUsed: diskInfo.used,
      diskPercent: diskInfo.percent,
      uptime: `${hours}h ${minutes}m`,
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      telegramStorage: storageStats,
    });
  } catch (err) {
    console.error("System stats error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE LISTING
// ======================
app.get("/files", (req, res) => {
  const folder = req.query.path || "/";

  try {
    if (telegramStorage) {
      const files = telegramStorage.listFiles(folder);
      res.json({ path: folder, files, storage: "telegram" });
    } else {
      // Local storage fallback
      const defaultPath = os.platform() === "win32" ? os.homedir() : "/root";
      const dirPath = folder === "/" ? defaultPath : folder;

      if (!fs.existsSync(dirPath)) {
        return res.json({
          path: defaultPath,
          files: getFilesInDir(defaultPath),
          storage: "local",
        });
      }
      res.json({
        path: dirPath,
        files: getFilesInDir(dirPath),
        storage: "local",
      });
    }
  } catch (err) {
    console.error("Files error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Local files (always available)
app.get("/files/local", (req, res) => {
  const defaultPath = os.platform() === "win32" ? os.homedir() : "/root";
  const dirPath = req.query.path || defaultPath;

  try {
    if (!fs.existsSync(dirPath)) {
      return res.json({ path: defaultPath, files: getFilesInDir(defaultPath) });
    }
    res.json({ path: dirPath, files: getFilesInDir(dirPath) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE UPLOAD
// ======================
const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2GB
});

app.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file provided" });
  }

  try {
    const folder = req.body.path || "/";
    const uploadId = Date.now().toString();

    if (telegramStorage) {
      const result = await telegramStorage.uploadFile(
        req.file.path,
        req.file.originalname,
        folder,
        uploadId,
      );

      // Clean temp file
      cleanupFile(req.file.path);

      res.json({
        success: true,
        file: result,
        storage: "telegram",
        uploadId,
      });
    } else {
      // Local upload
      const targetDir = folder === "/" ? os.homedir() : folder;
      const targetPath = path.join(targetDir, req.file.originalname);

      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      fs.renameSync(req.file.path, targetPath);
      res.json({ success: true, path: targetPath, storage: "local" });
    }
  } catch (err) {
    console.error("Upload error:", err);
    cleanupFile(req.file?.path);
    res.status(500).json({ error: err.message });
  }
});

// Upload progress
app.get("/upload/progress/:id", (req, res) => {
  if (telegramStorage) {
    const progress = telegramStorage.getUploadProgress(req.params.id);
    res.json(progress || { progress: -1, error: "Not found" });
  } else {
    res.json({ progress: 100 });
  }
});

// ======================
// FILE DOWNLOAD
// ======================
app.get("/files/download", async (req, res) => {
  const fileKey = req.query.key;

  if (!fileKey) {
    return res.status(400).json({ error: "File key required" });
  }

  try {
    if (telegramStorage) {
      const { buffer, info } = await telegramStorage.downloadFile(fileKey);
      res.setHeader(
        "Content-Type",
        info.mime_type || "application/octet-stream",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(info.file_name)}"`,
      );
      res.setHeader("Content-Length", buffer.length);
      res.send(buffer);
    } else {
      if (fs.existsSync(fileKey)) {
        res.download(fileKey);
      } else {
        res.status(404).json({ error: "File not found" });
      }
    }
  } catch (err) {
    console.error("Download error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE THUMBNAIL
// ======================
app.get("/files/thumbnail", async (req, res) => {
  const fileKey = req.query.key;

  if (!fileKey) {
    return res.status(400).json({ error: "File key required" });
  }

  try {
    if (telegramStorage) {
      // Check cache first
      const cached = telegramStorage.getThumbnailBuffer(fileKey);
      if (cached) {
        res.setHeader("Content-Type", "image/jpeg");
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.send(cached);
      }

      // Try to generate thumbnail
      const fileInfo = telegramStorage.registry?.files?.[fileKey];
      if (fileInfo?.is_image) {
        try {
          const messages = await telegramStorage.client.getMessages(
            telegramStorage.chatId,
            { ids: [fileInfo.message_id] },
          );
          if (messages?.length) {
            await telegramStorage.cacheThumbnail(fileKey, messages[0]);
            const thumb = telegramStorage.getThumbnailBuffer(fileKey);
            if (thumb) {
              res.setHeader("Content-Type", "image/jpeg");
              res.setHeader("Cache-Control", "public, max-age=86400");
              return res.send(thumb);
            }
          }
        } catch (e) {
          console.error("Thumbnail generation failed:", e.message);
        }
      }

      res.status(404).json({ error: "No thumbnail available" });
    } else {
      res.status(404).json({ error: "Telegram not connected" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE PREVIEW (Image)
// ======================
app.get("/files/preview", async (req, res) => {
  const fileKey = req.query.key;

  if (!fileKey) {
    return res.status(400).json({ error: "File key required" });
  }

  try {
    if (telegramStorage) {
      const preview = await telegramStorage.getImagePreview(fileKey);
      res.setHeader("Content-Type", preview.mime_type);
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(preview.buffer);
    } else {
      // Local file preview
      if (fs.existsSync(fileKey)) {
        res.sendFile(fileKey);
      } else {
        res.status(404).json({ error: "File not found" });
      }
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE DELETE
// ======================
app.delete("/files", async (req, res) => {
  const fileKey = req.query.path || req.query.key;

  if (!fileKey) {
    return res.status(400).json({ error: "File key required" });
  }

  try {
    if (telegramStorage) {
      await telegramStorage.deleteFile(fileKey);
      res.json({ success: true });
    } else {
      if (!fs.existsSync(fileKey)) {
        return res.status(404).json({ error: "File not found" });
      }
      if (fs.lstatSync(fileKey).isDirectory()) {
        fs.rmSync(fileKey, { recursive: true });
      } else {
        fs.unlinkSync(fileKey);
      }
      res.json({ success: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FOLDER CREATE
// ======================
app.post("/files/folder", async (req, res) => {
  const { path: folderPath } = req.body;

  if (!folderPath) {
    return res.status(400).json({ error: "Folder path required" });
  }

  try {
    if (telegramStorage) {
      await telegramStorage.createFolder(folderPath);
      res.json({ success: true });
    } else {
      fs.mkdirSync(folderPath, { recursive: true });
      res.json({ success: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FOLDER DELETE
// ======================
app.delete("/files/folder", async (req, res) => {
  const folderPath = req.query.path;

  if (!folderPath) {
    return res.status(400).json({ error: "Folder path required" });
  }

  try {
    if (telegramStorage) {
      await telegramStorage.deleteFolder(folderPath);
      res.json({ success: true });
    } else {
      fs.rmSync(folderPath, { recursive: true });
      res.json({ success: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE MOVE
// ======================
app.post("/files/move", async (req, res) => {
  const { oldKey, newFolder } = req.body;

  if (!oldKey || !newFolder) {
    return res.status(400).json({ error: "oldKey and newFolder required" });
  }

  try {
    if (telegramStorage) {
      await telegramStorage.moveFile(oldKey, newFolder);
      res.json({ success: true });
    } else {
      res.status(400).json({ error: "Not supported in local mode" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// FILE SEARCH
// ======================
app.get("/files/search", (req, res) => {
  const query = req.query.q;

  if (!query) {
    return res.json({ results: [] });
  }

  try {
    if (telegramStorage) {
      const results = telegramStorage.searchFiles(query);
      res.json({ results });
    } else {
      res.json({ results: [] });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// STORAGE STATS
// ======================
app.get("/storage/stats", (req, res) => {
  if (telegramStorage) {
    res.json(telegramStorage.getStats());
  } else {
    res.json({
      totalFiles: 0,
      totalFolders: 0,
      totalSize: 0,
      totalSizeFormatted: "0 B",
      storageProvider: "Local",
      limit: "Disk space",
      connected: false,
    });
  }
});

// ======================
// PROCESS LIST
// ======================
app.get("/processes", (req, res) => {
  try {
    let processes = [];

    if (os.platform() === "win32") {
      const output = execSync("tasklist /FO CSV /NH", { encoding: "utf8" });
      const lines = output.trim().split("\n").slice(0, 20);
      processes = lines.map((line) => {
        const parts = line.split('","').map((p) => p.replace(/"/g, ""));
        return {
          command: parts[0] || "unknown",
          pid: parts[1] || "0",
          mem: parts[4] || "0",
          cpu: "0",
          user: "user",
        };
      });
    } else {
      const output = execSync("ps aux --sort=-%mem | head -20", {
        encoding: "utf8",
      });
      const lines = output.trim().split("\n").slice(1);
      processes = lines.map((line) => {
        const parts = line.trim().split(/\s+/);
        return {
          user: parts[0],
          pid: parts[1],
          cpu: parts[2],
          mem: parts[3],
          command: parts.slice(10).join(" "),
        };
      });
    }

    res.json({ processes });
  } catch (err) {
    res.json({ processes: [] });
  }
});

// ======================
// EXECUTE COMMAND
// ======================
app.post("/exec", (req, res) => {
  const { command } = req.body;

  if (!command) {
    return res.status(400).json({ error: "Command required" });
  }

  // Block dangerous commands
  const blocked = [
    "rm -rf /",
    "rm -rf /*",
    "mkfs",
    "dd if=",
    "format c:",
    "del /f /s /q c:",
    ":(){:|:&};:",
    "shutdown",
    "reboot",
    "poweroff",
    "halt",
    "init 0",
    "init 6",
  ];

  if (blocked.some((b) => command.toLowerCase().includes(b.toLowerCase()))) {
    return res
      .status(403)
      .json({ error: "Command not allowed for safety reasons" });
  }

  try {
    const output = execSync(command, {
      timeout: 30000,
      encoding: "utf8",
      shell: os.platform() === "win32" ? "cmd.exe" : "/bin/bash",
      maxBuffer: 1024 * 1024 * 10, // 10MB
    });
    res.json({ output });
  } catch (err) {
    res.status(500).json({
      error: err.message,
      stderr: err.stderr?.toString() || "",
      stdout: err.stdout?.toString() || "",
    });
  }
});

// ======================
// WEBSOCKET TERMINAL
// ======================
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (url.pathname === "/ws/terminal") {
    // Verify token
    const token = url.searchParams.get("token");
    const decoded = verifyToken(token);

    if (!decoded) {
      console.log("❌ Terminal WebSocket auth failed");
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      console.log("🔌 Terminal WebSocket connected");

      // Use real PTY on Linux, fallback on Windows
      if (pty && os.platform() !== "win32") {
        handleRealTerminal(ws);
      } else {
        handleBasicTerminal(ws);
      }
    });
  } else {
    socket.destroy();
  }
});

// Real terminal with node-pty (Linux/Docker)
function handleRealTerminal(ws) {
  const shell = pty.spawn("/bin/bash", [], {
    name: "xterm-256color",
    cols: 80,
    rows: 24,
    cwd: "/root",
    env: {
      ...process.env,
      TERM: "xterm-256color",
      HOME: "/root",
      USER: "root",
      SHELL: "/bin/bash",
      LANG: "en_US.UTF-8",
    },
  });

  shell.onData((data) => {
    try {
      if (ws.readyState === 1) ws.send(data);
    } catch (e) {}
  });

  ws.on("message", (msg) => {
    try {
      const parsed = JSON.parse(msg.toString());
      if (parsed.type === "input") {
        shell.write(parsed.data);
      } else if (parsed.type === "resize") {
        shell.resize(
          Math.max(parsed.cols || 80, 1),
          Math.max(parsed.rows || 24, 1),
        );
      }
    } catch (e) {
      // Raw input fallback
      shell.write(msg.toString());
    }
  });

  ws.on("close", () => {
    shell.kill();
    console.log("🔌 Terminal disconnected");
  });

  ws.on("error", (err) => {
    console.error("Terminal error:", err);
    shell.kill();
  });
}

// Basic terminal for Windows/dev mode
function handleBasicTerminal(ws) {
  // Welcome message
  ws.send("\x1b[2J\x1b[H");
  ws.send("\r\n");
  ws.send(
    "\x1b[36m╔══════════════════════════════════════════════════════╗\x1b[0m\r\n",
  );
  ws.send(
    "\x1b[36m║            \x1b[1m☁️  Cloud PC Terminal\x1b[0m\x1b[36m                      ║\x1b[0m\r\n",
  );
  ws.send(
    "\x1b[36m╠══════════════════════════════════════════════════════╣\x1b[0m\r\n",
  );
  ws.send(
    "\x1b[36m║\x1b[0m  🔒 Authenticated session                          \x1b[36m║\x1b[0m\r\n",
  );
  ws.send(
    "\x1b[36m║\x1b[0m  Platform: \x1b[33m" +
      os.platform().padEnd(40) +
      "\x1b[36m║\x1b[0m\r\n",
  );
  ws.send(
    "\x1b[36m║\x1b[0m  Type \x1b[32mhelp\x1b[0m for available commands" +
      "".padEnd(18) +
      "\x1b[36m║\x1b[0m\r\n",
  );
  ws.send(
    "\x1b[36m╚══════════════════════════════════════════════════════╝\x1b[0m\r\n",
  );
  ws.send("\r\n");
  ws.send("\x1b[32m➜\x1b[0m \x1b[36m~\x1b[0m $ ");

  let commandBuffer = "";
  let commandHistory = [];
  let historyIndex = -1;

  ws.on("message", (msg) => {
    try {
      const parsed = JSON.parse(msg.toString());

      if (parsed.type === "input") {
        const char = parsed.data;

        if (char === "\r" || char === "\n") {
          ws.send("\r\n");
          const cmd = commandBuffer.trim();
          if (cmd) {
            commandHistory.unshift(cmd);
            historyIndex = -1;
            processCommand(cmd, ws);
          }
          commandBuffer = "";
          ws.send("\x1b[32m➜\x1b[0m \x1b[36m~\x1b[0m $ ");
        } else if (char === "\x7f" || char === "\b") {
          if (commandBuffer.length > 0) {
            commandBuffer = commandBuffer.slice(0, -1);
            ws.send("\b \b");
          }
        } else if (char === "\x1b[A") {
          if (historyIndex < commandHistory.length - 1) {
            historyIndex++;
            const histCmd = commandHistory[historyIndex];
            ws.send("\r\x1b[K\x1b[32m➜\x1b[0m \x1b[36m~\x1b[0m $ " + histCmd);
            commandBuffer = histCmd;
          }
        } else if (char === "\x1b[B") {
          if (historyIndex > 0) {
            historyIndex--;
            const histCmd = commandHistory[historyIndex];
            ws.send("\r\x1b[K\x1b[32m➜\x1b[0m \x1b[36m~\x1b[0m $ " + histCmd);
            commandBuffer = histCmd;
          } else if (historyIndex === 0) {
            historyIndex = -1;
            ws.send("\r\x1b[K\x1b[32m➜\x1b[0m \x1b[36m~\x1b[0m $ ");
            commandBuffer = "";
          }
        } else if (char === "\t") {
          // Tab completion - could be implemented
        } else if (char.length === 1 && char.charCodeAt(0) >= 32) {
          commandBuffer += char;
          ws.send(char);
        }
      } else if (parsed.type === "resize") {
        // Store dimensions if needed
      }
    } catch (e) {
      const char = msg.toString();
      if (char.length === 1) {
        commandBuffer += char;
        ws.send(char);
      }
    }
  });

  ws.on("close", () => console.log("🔌 Terminal disconnected"));
  ws.on("error", (err) => console.error("Terminal error:", err));
}

// Process terminal commands (basic mode)
function processCommand(cmd, ws) {
  const args = cmd.split(" ");
  const command = args[0].toLowerCase();

  switch (command) {
    case "help":
      ws.send("\x1b[33m📋 Available commands:\x1b[0m\r\n\r\n");
      ws.send("  \x1b[32mhelp\x1b[0m          Show this help\r\n");
      ws.send("  \x1b[32mclear\x1b[0m         Clear screen\r\n");
      ws.send("  \x1b[32mwhoami\x1b[0m        Current user\r\n");
      ws.send("  \x1b[32mhostname\x1b[0m      System hostname\r\n");
      ws.send("  \x1b[32mdate\x1b[0m          Current date/time\r\n");
      ws.send("  \x1b[32muptime\x1b[0m        System uptime\r\n");
      ws.send("  \x1b[32mecho\x1b[0m <text>   Print text\r\n");
      ws.send("  \x1b[32mpwd\x1b[0m           Working directory\r\n");
      ws.send("  \x1b[32mls\x1b[0m [path]     List files\r\n");
      ws.send("  \x1b[32mcat\x1b[0m <file>    Show file contents\r\n");
      ws.send("  \x1b[32msysinfo\x1b[0m       System information\r\n");
      ws.send("  \x1b[32mneofetch\x1b[0m      Fancy system info\r\n");
      ws.send("  \x1b[32mstorage\x1b[0m       Telegram storage stats\r\n");
      ws.send("\r\n");
      ws.send(
        "  \x1b[90mOther commands are executed as system commands\x1b[0m\r\n",
      );
      break;

    case "clear":
      ws.send("\x1b[2J\x1b[H");
      break;

    case "whoami":
      ws.send(`${os.userInfo().username}\r\n`);
      break;

    case "hostname":
      ws.send(`${os.hostname()}\r\n`);
      break;

    case "date":
      ws.send(`${new Date().toString()}\r\n`);
      break;

    case "uptime":
      const s = os.uptime();
      ws.send(
        `up ${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m\r\n`,
      );
      break;

    case "echo":
      ws.send(`${args.slice(1).join(" ")}\r\n`);
      break;

    case "pwd":
      ws.send(`${os.homedir()}\r\n`);
      break;

    case "ls":
      try {
        const dir = args[1] || os.homedir();
        const files = fs.readdirSync(dir);
        files.forEach((file) => {
          try {
            const stat = fs.statSync(path.join(dir, file));
            if (stat.isDirectory()) {
              ws.send(`\x1b[34m${file}/\x1b[0m  `);
            } else {
              ws.send(`${file}  `);
            }
          } catch (e) {
            ws.send(`${file}  `);
          }
        });
        ws.send("\r\n");
      } catch (e) {
        ws.send(`\x1b[31mls: ${e.message}\x1b[0m\r\n`);
      }
      break;

    case "cat":
      try {
        const filePath = args[1];
        if (!filePath) {
          ws.send("\x1b[31mcat: missing file operand\x1b[0m\r\n");
        } else {
          const content = fs.readFileSync(filePath, "utf8");
          ws.send(content.replace(/\n/g, "\r\n") + "\r\n");
        }
      } catch (e) {
        ws.send(`\x1b[31mcat: ${e.message}\x1b[0m\r\n`);
      }
      break;

    case "sysinfo":
      ws.send("\x1b[36m┌─────────────────────────────────────┐\x1b[0m\r\n");
      ws.send(
        `\x1b[36m│\x1b[0m OS:       \x1b[33m${(os.type() + " " + os.release()).substring(0, 25).padEnd(25)}\x1b[0m\x1b[36m│\x1b[0m\r\n`,
      );
      ws.send(
        `\x1b[36m│\x1b[0m Arch:     \x1b[33m${os.arch().padEnd(25)}\x1b[0m\x1b[36m│\x1b[0m\r\n`,
      );
      ws.send(
        `\x1b[36m│\x1b[0m CPUs:     \x1b[33m${(os.cpus().length + " cores").padEnd(25)}\x1b[0m\x1b[36m│\x1b[0m\r\n`,
      );
      ws.send(
        `\x1b[36m│\x1b[0m RAM:      \x1b[33m${(Math.round(os.totalmem() / 1024 / 1024 / 1024) + " GB").padEnd(25)}\x1b[0m\x1b[36m│\x1b[0m\r\n`,
      );
      ws.send("\x1b[36m└─────────────────────────────────────┘\x1b[0m\r\n");
      break;

    case "neofetch":
      const ramTotal = Math.round(os.totalmem() / 1024 / 1024 / 1024);
      const ramUsed = Math.round(
        (os.totalmem() - os.freemem()) / 1024 / 1024 / 1024,
      );
      ws.send("\r\n");
      ws.send(
        "\x1b[36m        .--.        \x1b[0m \x1b[1m" +
          os.userInfo().username +
          "\x1b[0m@\x1b[1m" +
          os.hostname() +
          "\x1b[0m\r\n",
      );
      ws.send("\x1b[36m       |o_o |       \x1b[0m ─────────────────────\r\n");
      ws.send(
        "\x1b[36m       |:_/ |       \x1b[0m \x1b[36mOS:\x1b[0m " +
          os.type() +
          " " +
          os.release() +
          "\r\n",
      );
      ws.send(
        "\x1b[36m      //   \\ \\      \x1b[0m \x1b[36mHost:\x1b[0m " +
          os.hostname() +
          "\r\n",
      );
      ws.send(
        "\x1b[36m     (|     | )     \x1b[0m \x1b[36mUptime:\x1b[0m " +
          Math.floor(os.uptime() / 3600) +
          " hours\r\n",
      );
      ws.send(
        "\x1b[36m    /'\\_   _/`\\     \x1b[0m \x1b[36mCPU:\x1b[0m " +
          os.cpus()[0].model.substring(0, 30) +
          "\r\n",
      );
      ws.send(
        "\x1b[36m    \\___)=(___/     \x1b[0m \x1b[36mMemory:\x1b[0m " +
          ramUsed +
          "GB / " +
          ramTotal +
          "GB\r\n",
      );
      ws.send("\r\n");
      break;

    case "storage":
      if (telegramStorage) {
        const stats = telegramStorage.getStats();
        ws.send("\x1b[36m📦 Telegram Storage Stats:\x1b[0m\r\n");
        ws.send(`  Files:    \x1b[33m${stats.totalFiles}\x1b[0m\r\n`);
        ws.send(`  Folders:  \x1b[33m${stats.totalFolders || 0}\x1b[0m\r\n`);
        ws.send(`  Used:     \x1b[33m${stats.totalSizeFormatted}\x1b[0m\r\n`);
        ws.send(`  Limit:    \x1b[32m${stats.limit}\x1b[0m\r\n`);
        ws.send(`  Provider: \x1b[33m${stats.storageProvider}\x1b[0m\r\n`);
      } else {
        ws.send("\x1b[31mTelegram storage not configured\x1b[0m\r\n");
      }
      break;

    default:
      // Execute as system command
      try {
        const shell = os.platform() === "win32" ? "cmd.exe" : "/bin/bash";
        const shellFlag = os.platform() === "win32" ? "/c" : "-c";
        const output = execSync(`${shell} ${shellFlag} "${cmd}"`, {
          encoding: "utf8",
          timeout: 10000,
        });
        ws.send(output.replace(/\n/g, "\r\n"));
      } catch (e) {
        if (e.stdout) ws.send(e.stdout.replace(/\n/g, "\r\n"));
        if (e.stderr)
          ws.send(`\x1b[31m${e.stderr.replace(/\n/g, "\r\n")}\x1b[0m`);
        if (!e.stdout && !e.stderr) {
          ws.send(`\x1b[31mCommand not found: ${command}\x1b[0m\r\n`);
        }
      }
  }
}

// ======================
// HELPER FUNCTIONS
// ======================
function getDiskInfo() {
  try {
    if (os.platform() === "win32") {
      const output = execSync("wmic logicaldisk get size,freespace,caption", {
        encoding: "utf8",
      });
      const lines = output.trim().split("\n").slice(1);
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 3 && parts[0] === "C:") {
          const free = parseInt(parts[1]) || 0;
          const total = parseInt(parts[2]) || 0;
          const used = total - free;
          return {
            total: formatBytes(total),
            used: formatBytes(used),
            percent: total > 0 ? Math.round((used / total) * 100) : 0,
          };
        }
      }
    } else {
      const output = execSync("df -h / | tail -1", { encoding: "utf8" });
      const parts = output.trim().split(/\s+/);
      return { total: parts[1], used: parts[2], percent: parseInt(parts[4]) };
    }
  } catch (e) {
    // Ignore errors
  }
  return { total: "N/A", used: "N/A", percent: 0 };
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function getFilesInDir(dirPath) {
  try {
    const items = fs.readdirSync(dirPath, { withFileTypes: true });
    return items
      .filter((item) => !item.name.startsWith("."))
      .map((item) => {
        let size = null;
        try {
          if (item.isFile()) {
            size = fs.statSync(path.join(dirPath, item.name)).size;
          }
        } catch (e) {}
        return {
          name: item.name,
          type: item.isDirectory() ? "directory" : "file",
          size,
        };
      })
      .sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === "directory" ? -1 : 1;
      });
  } catch (e) {
    return [];
  }
}

function cleanupFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (e) {
    // Ignore cleanup errors
  }
}

// ======================
// GRACEFUL SHUTDOWN
// ======================
async function gracefulShutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);

  // Close WebSocket connections
  wss.clients.forEach((client) => {
    client.close(1001, "Server shutting down");
  });

  // Close HTTP server
  server.close(() => {
    console.log("✅ HTTP server closed");
  });

  // Disconnect Telegram
  if (telegramStorage?.client) {
    try {
      await telegramStorage.client.disconnect();
      console.log("✅ Telegram disconnected");
    } catch (e) {
      // Ignore
    }
  }

  // Exit
  setTimeout(() => {
    console.log("👋 Goodbye!");
    process.exit(0);
  }, 1000);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle uncaught errors
process.on("uncaughtException", (err) => {
  console.error("❌ Uncaught Exception:", err);
  if (IS_PRODUCTION) {
    gracefulShutdown("uncaughtException");
  }
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
});

// ======================
// START SERVER
// ======================
async function startServer() {
  console.log("");
  console.log("🚀 Starting Cloud PC Backend...");
  console.log("");

  // Initialize Telegram
  await initTelegram();

  // Start HTTP server
  server.listen(PORT, "0.0.0.0", () => {
    console.log("");
    console.log(
      "\x1b[36m╔═══════════════════════════════════════════════════════╗\x1b[0m",
    );
    console.log(
      "\x1b[36m║\x1b[0m   \x1b[1m☁️  Cloud PC Backend - Production Ready!\x1b[0m              \x1b[36m║\x1b[0m",
    );
    console.log(
      "\x1b[36m╠═══════════════════════════════════════════════════════╣\x1b[0m",
    );
    console.log(
      `\x1b[36m║\x1b[0m   🚀 Server:     \x1b[33mhttp://localhost:${PORT}\x1b[0m                 \x1b[36m║\x1b[0m`,
    );
    console.log(
      `\x1b[36m║\x1b[0m   🔒 Auth:       \x1b[33mJWT Protected\x1b[0m                       \x1b[36m║\x1b[0m`,
    );
    console.log(
      `\x1b[36m║\x1b[0m   📦 Storage:    \x1b[33m${telegramStorage ? "Telegram 2GB ✅" : "Local only ⚠️ "}\x1b[0m                    \x1b[36m║\x1b[0m`,
    );
    console.log(
      `\x1b[36m║\x1b[0m   💾 Max File:   \x1b[33m${telegramStorage ? "2 GB per file " : "Disk space   "}\x1b[0m                    \x1b[36m║\x1b[0m`,
    );
    console.log(
      `\x1b[36m║\x1b[0m   ⌨️  Terminal:   \x1b[33m${pty ? "Full PTY ✅   " : "Basic mode ⚠️ "}\x1b[0m                    \x1b[36m║\x1b[0m`,
    );
    console.log(
      `\x1b[36m║\x1b[0m   🌍 Env:        \x1b[33m${NODE_ENV.padEnd(14)}\x1b[0m                    \x1b[36m║\x1b[0m`,
    );
    console.log(
      "\x1b[36m╚═══════════════════════════════════════════════════════╝\x1b[0m",
    );
    console.log("");
    console.log("📋 Endpoints:");
    console.log("   GET  /health        - Health check");
    console.log("   POST /auth/login    - Login");
    console.log("   GET  /system        - System stats");
    console.log("   GET  /files         - List files");
    console.log("   POST /upload        - Upload file");
    console.log("   WS   /ws/terminal   - Terminal");
    console.log("");
  });
}

startServer().catch((err) => {
  console.error("❌ Failed to start server:", err);
  process.exit(1);
});
