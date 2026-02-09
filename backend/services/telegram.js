require("dotenv").config({
  path: require("path").join(__dirname, "..", "..", ".env"),
});
const { TelegramClient, Api } = require("telegram");
const { StringSession } = require("telegram/sessions");
const { CustomFile } = require("telegram/client/uploads");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

class TelegramStorage {
  constructor() {
    this.apiId = parseInt(process.env.TELEGRAM_API_ID);
    this.apiHash = process.env.TELEGRAM_API_HASH;
    this.sessionString = process.env.TELEGRAM_SESSION;
    this.chatId = process.env.TELEGRAM_CHAT_ID;

    this.client = null;
    this.connected = false;

    // Registry: maps files and folders to Telegram messages/topics
    this.registryPath = path.join(__dirname, "..", "file_registry.json");
    this.registry = this.loadRegistry();

    // Thumbnail cache directory
    this.cachePath = path.join(__dirname, "..", "cache");
    if (!fs.existsSync(this.cachePath)) {
      fs.mkdirSync(this.cachePath, { recursive: true });
    }

    // Upload progress tracking
    this.uploadProgress = {};
  }

  // ======================
  // Connection
  // ======================
  async connect() {
    if (this.connected) return;

    try {
      this.client = new TelegramClient(
        new StringSession(this.sessionString),
        this.apiId,
        this.apiHash,
        { connectionRetries: 5 },
      );

      await this.client.connect();
      this.connected = true;

      const me = await this.client.getMe();
      console.log(
        `✅ Telegram connected as: ${me.firstName} ${me.lastName || ""}`,
      );

      // Verify forum topics are enabled
      try {
        const entity = await this.client.getEntity(this.chatId);
        if (entity.forum) {
          console.log("✅ Forum topics enabled - Folders = Topics!");
        } else {
          console.log(
            "⚠️  Forum topics NOT enabled. Enable in group settings.",
          );
          console.log("   Group → Edit → Enable Topics");
        }
      } catch (e) {
        console.log("⚠️  Could not verify forum status:", e.message);
      }

      // Create "General" / root topic mapping if not exists
      if (!this.registry.topics) {
        this.registry.topics = {};
      }
      if (!this.registry.topics["/"]) {
        this.registry.topics["/"] = {
          topic_id: 1, // General topic is always ID 1
          name: "Root",
          created_at: new Date().toISOString(),
        };
        this.saveRegistry();
      }

      return true;
    } catch (err) {
      console.error("❌ Telegram connection failed:", err.message);
      this.connected = false;
      throw err;
    }
  }

  async ensureConnected() {
    if (!this.connected) await this.connect();
  }

  // ======================
  // Registry
  // ======================
  loadRegistry() {
    try {
      if (fs.existsSync(this.registryPath)) {
        const data = JSON.parse(fs.readFileSync(this.registryPath, "utf8"));
        // Ensure all required fields exist
        if (!data.files) data.files = {};
        if (!data.topics) data.topics = {};
        if (!data.totalUploaded) data.totalUploaded = 0;
        return data;
      }
    } catch (e) {
      console.error("Registry load error:", e);
    }
    return { files: {}, topics: {}, totalUploaded: 0 };
  }

  saveRegistry() {
    try {
      fs.writeFileSync(
        this.registryPath,
        JSON.stringify(this.registry, null, 2),
      );
    } catch (e) {
      console.error("Registry save error:", e);
    }
  }

  // ======================
  // TOPIC / FOLDER Management
  // ======================
  async createFolder(folderPath) {
    await this.ensureConnected();

    // Normalize path
    if (!folderPath.startsWith("/")) folderPath = "/" + folderPath;
    if (!folderPath.endsWith("/")) folderPath += "/";

    // Check if topic already exists
    if (this.registry.topics[folderPath]) {
      console.log(`📁 Folder already exists: ${folderPath}`);
      return this.registry.topics[folderPath];
    }

    try {
      // Extract folder name for topic title
      const parts = folderPath.split("/").filter(Boolean);
      const folderName = parts[parts.length - 1];
      const fullTitle =
        parts.length > 1 ? `📁 ${parts.join(" / ")}` : `📁 ${folderName}`;

      // Random icon color for the topic
      const iconColors = [
        0x6fb9f0, 0xffd67e, 0xcb86db, 0x8eee98, 0xff93b2, 0xfb6f5f,
      ];
      const randomColor =
        iconColors[Math.floor(Math.random() * iconColors.length)];

      // Create forum topic in Telegram
      const result = await this.client.invoke(
        new Api.channels.CreateForumTopic({
          channel: this.chatId,
          title: fullTitle,
          iconColor: randomColor,
          randomId: BigInt(Math.floor(Math.random() * 1000000000)),
        }),
      );

      const topicId = result.updates?.find(
        (u) => u.className === "UpdateNewChannelMessage",
      )?.message?.id;

      if (!topicId) {
        // Fallback: try to find from result
        const possibleId =
          result.updates?.[0]?.message?.id || result.updates?.[0]?.id;
        if (!possibleId) throw new Error("Could not get topic ID");
      }

      const finalTopicId = topicId || result.updates?.[0]?.message?.id;

      // Save to registry
      this.registry.topics[folderPath] = {
        topic_id: finalTopicId,
        name: folderName,
        full_path: folderPath,
        title: fullTitle,
        created_at: new Date().toISOString(),
      };

      this.saveRegistry();

      console.log(
        `✅ Created topic/folder: ${fullTitle} (ID: ${finalTopicId})`,
      );

      // Send a welcome message in the topic
      try {
        await this.client.sendMessage(this.chatId, {
          message: `📁 **Folder Created**\n\nPath: \`${folderPath}\`\nCreated: ${new Date().toLocaleString()}\n\n_Files uploaded to this folder will appear here._`,
          replyTo: finalTopicId,
          parseMode: "md",
        });
      } catch (e) {
        // Non-critical
      }

      return this.registry.topics[folderPath];
    } catch (err) {
      console.error(`❌ Create folder failed:`, err.message);

      // Fallback: create virtual folder without topic
      this.registry.topics[folderPath] = {
        topic_id: null,
        name: folderPath.split("/").filter(Boolean).pop(),
        full_path: folderPath,
        created_at: new Date().toISOString(),
        virtual: true,
      };
      this.saveRegistry();

      return this.registry.topics[folderPath];
    }
  }

  // Get topic ID for a folder path
  getTopicId(folderPath) {
    if (!folderPath.startsWith("/")) folderPath = "/" + folderPath;
    if (!folderPath.endsWith("/")) folderPath += "/";

    const topic = this.registry.topics[folderPath];
    return topic?.topic_id || 1; // Default to General topic (ID 1)
  }

  // ======================
  // UPLOAD FILE (to specific topic/folder)
  // ======================
  async uploadFile(filePath, originalName, folder = "/", uploadId = null) {
    await this.ensureConnected();

    try {
      // Normalize folder
      if (!folder.startsWith("/")) folder = "/" + folder;
      if (!folder.endsWith("/")) folder += "/";

      const fileSize = fs.statSync(filePath).size;
      const maxSize = 2 * 1024 * 1024 * 1024;

      if (fileSize > maxSize) {
        throw new Error(
          `File too large: ${this.formatSize(fileSize)}. Max: 2GB`,
        );
      }

      // Ensure folder/topic exists
      if (!this.registry.topics[folder] && folder !== "/") {
        await this.createFolder(folder);
      }

      const topicId = this.getTopicId(folder);

      console.log(
        `⬆️ Uploading: ${originalName} (${this.formatSize(fileSize)}) → Topic: ${topicId}`,
      );

      // Track progress
      if (uploadId) {
        this.uploadProgress[uploadId] = { progress: 0, fileName: originalName };
      }

      // Check if it's an image for thumbnail generation
      const isImage = this.isImageFile(originalName);

      // Read file
      const fileBuffer = fs.readFileSync(filePath);
      const file = new CustomFile(originalName, fileSize, filePath, fileBuffer);

      // Build caption
      const caption = [
        `☁️ **Cloud PC Upload**`,
        `📄 \`${originalName}\``,
        `📁 \`${folder}\``,
        `💾 ${this.formatSize(fileSize)}`,
        `🕐 ${new Date().toLocaleString()}`,
      ].join("\n");

      // Upload to specific topic
      const sendOptions = {
        file: file,
        caption: caption,
        parseMode: "md",
        forceDocument: !isImage, // Send images as photos for preview
        workers: 4,
        progressCallback: (progress) => {
          const percent = Math.round((progress / fileSize) * 100);
          if (uploadId) {
            this.uploadProgress[uploadId] = {
              progress: percent,
              fileName: originalName,
              uploaded: progress,
              total: fileSize,
            };
          }
          if (percent % 10 === 0) {
            console.log(`  📤 ${originalName}: ${percent}%`);
          }
        },
      };

      // Reply to topic (this puts the message in that topic)
      if (topicId && topicId !== 1) {
        sendOptions.replyTo = topicId;
      }

      const result = await this.client.sendFile(this.chatId, sendOptions);

      // Extract file info
      const doc = result.media?.document || result.media?.photo;
      const fileKey = `${folder}${originalName}`;

      // For images, also upload as document to keep original quality
      let docResult = null;
      if (isImage) {
        try {
          const docSendOptions = {
            file: new CustomFile(originalName, fileSize, filePath, fileBuffer),
            caption: `📎 Original: ${originalName}`,
            forceDocument: true,
            workers: 4,
          };
          if (topicId && topicId !== 1) {
            docSendOptions.replyTo = topicId;
          }
          docResult = await this.client.sendFile(this.chatId, docSendOptions);
        } catch (e) {
          console.log("  ⚠️ Could not upload document version:", e.message);
        }
      }

      // Save to registry
      this.registry.files[fileKey] = {
        message_id: result.id,
        doc_message_id: docResult?.id || result.id,
        file_id: doc?.id?.toString() || result.id.toString(),
        access_hash: doc?.accessHash?.toString() || "",
        file_reference: doc?.fileReference
          ? Buffer.from(doc.fileReference).toString("base64")
          : "",
        file_name: originalName,
        file_size: fileSize,
        mime_type: this.getMimeType(originalName),
        folder: folder,
        topic_id: topicId,
        uploaded_at: new Date().toISOString(),
        is_image: isImage,
        has_preview: isImage,
      };

      this.registry.totalUploaded =
        (this.registry.totalUploaded || 0) + fileSize;
      this.saveRegistry();

      // Generate thumbnail cache for images
      if (isImage) {
        await this.cacheThumbnail(fileKey, result);
      }

      // Clean progress
      if (uploadId) {
        this.uploadProgress[uploadId] = {
          progress: 100,
          fileName: originalName,
        };
        setTimeout(() => delete this.uploadProgress[uploadId], 5000);
      }

      console.log(`✅ Uploaded: ${originalName} → ${folder}`);
      return this.registry.files[fileKey];
    } catch (err) {
      console.error(`❌ Upload failed: ${originalName}:`, err.message);
      if (uploadId) {
        this.uploadProgress[uploadId] = { progress: -1, error: err.message };
      }
      throw err;
    }
  }

  // ======================
  // THUMBNAIL CACHING
  // ======================
  async cacheThumbnail(fileKey, message) {
    try {
      // Download thumbnail/small version
      const thumbPath = this.getThumbnailPath(fileKey);

      if (message.media?.photo) {
        // For photos, download smallest size
        const photo = message.media.photo;
        const sizes = photo.sizes || [];

        // Get the smallest useful size (thumbnail)
        const thumbSize =
          sizes.find(
            (s) =>
              s.className === "PhotoStrippedSize" ||
              (s.className === "PhotoSize" && s.type === "s"),
          ) ||
          sizes.find((s) => s.className === "PhotoSize" && s.type === "m") ||
          sizes[0];

        if (thumbSize) {
          const buffer = await this.client.downloadMedia(message, {
            thumb: sizes.indexOf(thumbSize) >= 0 ? sizes.indexOf(thumbSize) : 0,
          });
          if (buffer) {
            fs.writeFileSync(thumbPath, Buffer.from(buffer));
            console.log(`  🖼️ Thumbnail cached: ${fileKey}`);

            // Update registry
            this.registry.files[fileKey].thumbnail_cached = true;
            this.saveRegistry();
          }
        }
      } else if (message.media?.document) {
        // For documents with thumbnail
        const doc = message.media.document;
        const thumbs = doc.thumbs || [];

        if (thumbs.length > 0) {
          const buffer = await this.client.downloadMedia(message, {
            thumb: 0,
          });
          if (buffer) {
            fs.writeFileSync(thumbPath, Buffer.from(buffer));
            console.log(`  🖼️ Thumbnail cached: ${fileKey}`);

            this.registry.files[fileKey].thumbnail_cached = true;
            this.saveRegistry();
          }
        }
      }
    } catch (err) {
      console.log(`  ⚠️ Thumbnail cache failed:`, err.message);
    }
  }

  getThumbnailPath(fileKey) {
    const hash = crypto.createHash("md5").update(fileKey).digest("hex");
    return path.join(this.cachePath, `thumb_${hash}.jpg`);
  }

  hasThumbnail(fileKey) {
    return fs.existsSync(this.getThumbnailPath(fileKey));
  }

  getThumbnailBuffer(fileKey) {
    const thumbPath = this.getThumbnailPath(fileKey);
    if (fs.existsSync(thumbPath)) {
      return fs.readFileSync(thumbPath);
    }
    return null;
  }

  // ======================
  // DOWNLOAD IMAGE PREVIEW (Medium quality)
  // ======================
  async getImagePreview(fileKey) {
    await this.ensureConnected();

    const fileInfo = this.registry.files[fileKey];
    if (!fileInfo) throw new Error("File not found");

    try {
      const messages = await this.client.getMessages(this.chatId, {
        ids: [fileInfo.message_id],
      });

      if (!messages?.length) throw new Error("Message not found");

      const message = messages[0];

      if (message.media?.photo) {
        // Download medium size for preview
        const photo = message.media.photo;
        const sizes = photo.sizes || [];

        // Find medium size
        const previewSize =
          sizes.find((s) => s.className === "PhotoSize" && s.type === "x") ||
          sizes.find((s) => s.className === "PhotoSize" && s.type === "m") ||
          sizes[sizes.length - 1];

        const sizeIndex = sizes.indexOf(previewSize);
        const buffer = await this.client.downloadMedia(message, {
          thumb: sizeIndex >= 0 ? sizeIndex : undefined,
        });

        return {
          buffer: Buffer.from(buffer),
          mime_type: "image/jpeg",
          file_name: fileInfo.file_name,
        };
      } else {
        // Download full file for document images
        const buffer = await this.client.downloadMedia(message);
        return {
          buffer: Buffer.from(buffer),
          mime_type: fileInfo.mime_type,
          file_name: fileInfo.file_name,
        };
      }
    } catch (err) {
      console.error("Preview error:", err.message);
      throw err;
    }
  }

  // ======================
  // DOWNLOAD FILE (full quality, up to 2GB)
  // ======================
  async downloadFile(fileKey) {
    await this.ensureConnected();

    const fileInfo = this.registry.files[fileKey];
    if (!fileInfo) throw new Error("File not found in registry");

    console.log(
      `⬇️ Downloading: ${fileInfo.file_name} (${this.formatSize(fileInfo.file_size)})`,
    );

    try {
      // Use doc_message_id for original quality documents
      const messageId = fileInfo.doc_message_id || fileInfo.message_id;

      const messages = await this.client.getMessages(this.chatId, {
        ids: [messageId],
      });

      if (!messages?.length) throw new Error("Message not found");

      const buffer = await this.client.downloadMedia(messages[0], {
        workers: 4,
        progressCallback: (progress) => {
          const percent = Math.round((progress / fileInfo.file_size) * 100);
          if (percent % 20 === 0) {
            console.log(`  📥 ${fileInfo.file_name}: ${percent}%`);
          }
        },
      });

      console.log(`✅ Downloaded: ${fileInfo.file_name}`);
      return { buffer: Buffer.from(buffer), info: fileInfo };
    } catch (err) {
      console.error(`❌ Download failed:`, err.message);
      throw err;
    }
  }

  // ======================
  // DELETE FILE
  // ======================
  async deleteFile(fileKey) {
    await this.ensureConnected();

    const fileInfo = this.registry.files[fileKey];
    if (!fileInfo) throw new Error("File not found");

    try {
      // Delete messages from Telegram
      const messageIds = [fileInfo.message_id];
      if (
        fileInfo.doc_message_id &&
        fileInfo.doc_message_id !== fileInfo.message_id
      ) {
        messageIds.push(fileInfo.doc_message_id);
      }

      try {
        await this.client.deleteMessages(this.chatId, messageIds, {
          revoke: true,
        });
      } catch (e) {
        console.warn("Could not delete Telegram message:", e.message);
      }

      // Delete thumbnail cache
      const thumbPath = this.getThumbnailPath(fileKey);
      if (fs.existsSync(thumbPath)) {
        fs.unlinkSync(thumbPath);
      }

      // Update registry
      this.registry.totalUploaded = Math.max(
        0,
        (this.registry.totalUploaded || 0) - (fileInfo.file_size || 0),
      );
      delete this.registry.files[fileKey];
      this.saveRegistry();

      console.log(`🗑️ Deleted: ${fileInfo.file_name}`);
      return true;
    } catch (err) {
      console.error("Delete error:", err.message);
      throw err;
    }
  }

  // ======================
  // DELETE FOLDER (Topic)
  // ======================
  async deleteFolder(folderPath) {
    await this.ensureConnected();

    if (!folderPath.startsWith("/")) folderPath = "/" + folderPath;
    if (!folderPath.endsWith("/")) folderPath += "/";

    const topic = this.registry.topics[folderPath];
    if (!topic) throw new Error("Folder not found");

    try {
      // Delete all files in the folder first
      const filesInFolder = Object.keys(this.registry.files).filter(
        (key) => this.registry.files[key].folder === folderPath,
      );

      for (const fileKey of filesInFolder) {
        await this.deleteFile(fileKey);
      }

      // Delete the topic from Telegram
      if (topic.topic_id && topic.topic_id !== 1) {
        try {
          await this.client.invoke(
            new Api.channels.DeleteTopicHistory({
              channel: this.chatId,
              topMsgId: topic.topic_id,
            }),
          );
        } catch (e) {
          console.warn("Could not delete topic:", e.message);
        }
      }

      // Remove from registry
      delete this.registry.topics[folderPath];

      // Also remove any subfolders
      for (const key of Object.keys(this.registry.topics)) {
        if (key.startsWith(folderPath) && key !== folderPath) {
          delete this.registry.topics[key];
        }
      }

      this.saveRegistry();
      console.log(`🗑️ Deleted folder: ${folderPath}`);
      return true;
    } catch (err) {
      console.error("Delete folder error:", err.message);
      throw err;
    }
  }

  // ======================
  // LIST FILES
  // ======================
  listFiles(folder = "/") {
    if (!folder.startsWith("/")) folder = "/" + folder;
    if (!folder.endsWith("/")) folder += "/";

    const files = [];
    const folders = new Set();

    for (const [key, info] of Object.entries(this.registry.files)) {
      if (info.folder === folder) {
        files.push({
          name: info.file_name,
          type: "file",
          size: info.file_size,
          mime_type: info.mime_type,
          uploaded_at: info.uploaded_at,
          key: key,
          is_image: info.is_image || false,
          has_preview: info.has_preview || false,
          has_thumbnail: this.hasThumbnail(key),
        });
      }
    }

    // Get subfolders from topics
    for (const [topicPath, topicInfo] of Object.entries(this.registry.topics)) {
      if (topicPath === folder || topicPath === "/") continue;

      if (topicPath.startsWith(folder)) {
        const remaining = topicPath.slice(folder.length);
        const parts = remaining.split("/").filter(Boolean);
        if (parts.length === 1) {
          folders.add(parts[0]);
        }
      }
    }

    // Also check if any files create implicit folders
    for (const [key, info] of Object.entries(this.registry.files)) {
      if (info.folder.startsWith(folder) && info.folder !== folder) {
        const remaining = info.folder.slice(folder.length);
        const subFolder = remaining.split("/").filter(Boolean)[0];
        if (subFolder) folders.add(subFolder);
      }
    }

    const folderItems = Array.from(folders).map((name) => {
      const folderFullPath = `${folder}${name}/`;
      const filesInFolder = Object.values(this.registry.files).filter(
        (f) =>
          f.folder === folderFullPath || f.folder.startsWith(folderFullPath),
      ).length;

      return {
        name,
        type: "directory",
        size: null,
        file_count: filesInFolder,
        topic_id: this.registry.topics[folderFullPath]?.topic_id || null,
      };
    });

    return [...folderItems, ...files].sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === "directory" ? -1 : 1;
    });
  }

  // ======================
  // SEARCH
  // ======================
  searchFiles(query) {
    const results = [];
    const lowerQuery = query.toLowerCase();

    for (const [key, info] of Object.entries(this.registry.files)) {
      if (info.file_name.toLowerCase().includes(lowerQuery)) {
        results.push({
          name: info.file_name,
          type: "file",
          size: info.file_size,
          folder: info.folder,
          key: key,
          is_image: info.is_image || false,
          has_thumbnail: this.hasThumbnail(key),
        });
      }
    }
    return results;
  }

  // ======================
  // MOVE FILE
  // ======================
  async moveFile(oldKey, newFolder) {
    const fileInfo = this.registry.files[oldKey];
    if (!fileInfo) throw new Error("File not found");

    if (!newFolder.endsWith("/")) newFolder += "/";
    if (!newFolder.startsWith("/")) newFolder = "/" + newFolder;

    const newKey = `${newFolder}${fileInfo.file_name}`;

    // Move thumbnail
    const oldThumb = this.getThumbnailPath(oldKey);
    const newThumb = this.getThumbnailPath(newKey);
    if (fs.existsSync(oldThumb)) {
      fs.renameSync(oldThumb, newThumb);
    }

    this.registry.files[newKey] = { ...fileInfo, folder: newFolder };
    delete this.registry.files[oldKey];
    this.saveRegistry();
    return true;
  }

  // ======================
  // STATS
  // ======================
  getStats() {
    let totalSize = 0;
    let fileCount = 0;
    let imageCount = 0;
    let folderCount = Object.keys(this.registry.topics).length;

    for (const info of Object.values(this.registry.files)) {
      totalSize += info.file_size || 0;
      fileCount++;
      if (info.is_image) imageCount++;
    }

    return {
      totalFiles: fileCount,
      totalFolders: folderCount,
      totalImages: imageCount,
      totalSize: totalSize,
      totalSizeFormatted: this.formatSize(totalSize),
      storageProvider: "Telegram (GramJS)",
      limit: "2GB per file • Unlimited total ♾️",
      maxFileSize: "2 GB",
      connected: this.connected,
    };
  }

  getUploadProgress(uploadId) {
    return this.uploadProgress[uploadId] || null;
  }

  // ======================
  // HELPERS
  // ======================
  isImageFile(filename) {
    const ext = filename.split(".").pop()?.toLowerCase();
    return [
      "jpg",
      "jpeg",
      "png",
      "gif",
      "webp",
      "bmp",
      "svg",
      "ico",
      "tiff",
    ].includes(ext);
  }

  isVideoFile(filename) {
    const ext = filename.split(".").pop()?.toLowerCase();
    return ["mp4", "mkv", "avi", "mov", "webm", "flv", "wmv"].includes(ext);
  }

  getMimeType(filename) {
    const ext = filename.split(".").pop()?.toLowerCase();
    const mimeTypes = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
      bmp: "image/bmp",
      svg: "image/svg+xml",
      ico: "image/x-icon",
      tiff: "image/tiff",
      mp4: "video/mp4",
      mkv: "video/x-matroska",
      avi: "video/x-msvideo",
      mov: "video/quicktime",
      webm: "video/webm",
      mp3: "audio/mpeg",
      wav: "audio/wav",
      ogg: "audio/ogg",
      pdf: "application/pdf",
      zip: "application/zip",
      json: "application/json",
      js: "text/javascript",
      html: "text/html",
      css: "text/css",
      txt: "text/plain",
      py: "text/x-python",
      sh: "text/x-shellscript",
      md: "text/markdown",
    };
    return mimeTypes[ext] || "application/octet-stream";
  }

  formatSize(bytes) {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  }
}

module.exports = TelegramStorage;
