import React, { useEffect, useCallback, useState, useRef } from "react";
import {
  Folder,
  File,
  FileText,
  Image,
  Music,
  Video,
  ArrowUp,
  Upload,
  RefreshCw,
  Home,
  Download,
  Trash2,
  FolderPlus,
  Cloud,
  HardDrive,
  X,
  Search,
  ChevronRight,
  ChevronLeft,
  Eye,
  ZoomIn,
  ZoomOut,
  Grid,
  List,
  MoreVertical,
  Copy,
  Move,
  Edit,
  Info,
  Check,
  AlertCircle,
  FileArchive,
  FileCode,
  FileImage,
  FileVideo,
  FileAudio,
  FilePlus,
  FolderOpen,
  // CloudUpload,
  LayoutGrid,
  LayoutList,
  SortAsc,
  SortDesc,
  Filter,
  Clock,
  HardDriveDownload,
  Maximize2,
  Minimize2,
  RotateCcw,
} from "lucide-react";
import useStore from "../store/useStore";
import { api } from "../services/api";

// ======================
// CONSTANTS
// ======================
const VIEW_MODES = { GRID: "grid", LIST: "list" };
const SORT_OPTIONS = {
  NAME_ASC: { key: "name", order: "asc", label: "Name (A-Z)" },
  NAME_DESC: { key: "name", order: "desc", label: "Name (Z-A)" },
  SIZE_ASC: { key: "size", order: "asc", label: "Size (Small first)" },
  SIZE_DESC: { key: "size", order: "desc", label: "Size (Large first)" },
  DATE_ASC: { key: "date", order: "asc", label: "Date (Oldest)" },
  DATE_DESC: { key: "date", order: "desc", label: "Date (Newest)" },
};

// ======================
// FILE ICON COMPONENT
// ======================
function FileIcon({ file, size = 40, showThumbnail = true, thumbnailUrl }) {
  const ext = file.name?.split(".").pop()?.toLowerCase() || "";

  // Thumbnail for images
  if (file.is_image && showThumbnail && thumbnailUrl) {
    return (
      <div
        className="relative rounded-lg overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900 group"
        style={{ width: size + 16, height: size + 16 }}
      >
        <img
          src={thumbnailUrl}
          alt={file.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
          loading="lazy"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="absolute bottom-1 right-1 bg-black/60 rounded p-0.5">
          <Eye size={10} className="text-white" />
        </div>
      </div>
    );
  }

  // Directory icon
  if (file.type === "directory") {
    return (
      <div className="relative">
        <div
          className="relative transition-transform duration-200 hover:scale-110"
          style={{ width: size, height: size }}
        >
          {/* Folder back */}
          <div
            className="absolute inset-0 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-lg transform rotate-3"
            style={{ width: size * 0.9, height: size * 0.7, top: size * 0.15 }}
          />
          {/* Folder front */}
          <div
            className="absolute bg-gradient-to-br from-yellow-400 to-amber-500 rounded-lg shadow-lg"
            style={{
              width: size,
              height: size * 0.65,
              top: size * 0.25,
              left: 0,
            }}
          />
          {/* Folder tab */}
          <div
            className="absolute bg-gradient-to-r from-yellow-400 to-amber-400 rounded-t-md"
            style={{
              width: size * 0.4,
              height: size * 0.15,
              top: size * 0.12,
              left: size * 0.05,
            }}
          />
        </div>
        {file.file_count > 0 && (
          <span className="absolute -bottom-1 -right-1 text-[10px] bg-amber-500 text-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center font-bold shadow-lg">
            {file.file_count > 99 ? "99+" : file.file_count}
          </span>
        )}
      </div>
    );
  }

  // File type icons with colors
  const iconConfig = {
    // Images
    jpg: {
      icon: FileImage,
      color: "from-pink-500 to-rose-600",
      iconColor: "text-pink-300",
    },
    jpeg: {
      icon: FileImage,
      color: "from-pink-500 to-rose-600",
      iconColor: "text-pink-300",
    },
    png: {
      icon: FileImage,
      color: "from-pink-500 to-rose-600",
      iconColor: "text-pink-300",
    },
    gif: {
      icon: FileImage,
      color: "from-purple-500 to-pink-600",
      iconColor: "text-purple-300",
    },
    webp: {
      icon: FileImage,
      color: "from-pink-500 to-rose-600",
      iconColor: "text-pink-300",
    },
    svg: {
      icon: FileImage,
      color: "from-orange-500 to-amber-600",
      iconColor: "text-orange-300",
    },

    // Videos
    mp4: {
      icon: FileVideo,
      color: "from-blue-500 to-indigo-600",
      iconColor: "text-blue-300",
    },
    mkv: {
      icon: FileVideo,
      color: "from-blue-500 to-indigo-600",
      iconColor: "text-blue-300",
    },
    avi: {
      icon: FileVideo,
      color: "from-blue-500 to-indigo-600",
      iconColor: "text-blue-300",
    },
    mov: {
      icon: FileVideo,
      color: "from-blue-500 to-indigo-600",
      iconColor: "text-blue-300",
    },
    webm: {
      icon: FileVideo,
      color: "from-blue-500 to-indigo-600",
      iconColor: "text-blue-300",
    },

    // Audio
    mp3: {
      icon: FileAudio,
      color: "from-green-500 to-emerald-600",
      iconColor: "text-green-300",
    },
    wav: {
      icon: FileAudio,
      color: "from-green-500 to-emerald-600",
      iconColor: "text-green-300",
    },
    ogg: {
      icon: FileAudio,
      color: "from-green-500 to-emerald-600",
      iconColor: "text-green-300",
    },
    flac: {
      icon: FileAudio,
      color: "from-green-500 to-emerald-600",
      iconColor: "text-green-300",
    },

    // Code
    js: {
      icon: FileCode,
      color: "from-yellow-500 to-amber-600",
      iconColor: "text-yellow-300",
    },
    jsx: {
      icon: FileCode,
      color: "from-cyan-500 to-blue-600",
      iconColor: "text-cyan-300",
    },
    ts: {
      icon: FileCode,
      color: "from-blue-500 to-blue-700",
      iconColor: "text-blue-300",
    },
    tsx: {
      icon: FileCode,
      color: "from-blue-500 to-cyan-600",
      iconColor: "text-blue-300",
    },
    py: {
      icon: FileCode,
      color: "from-green-500 to-yellow-600",
      iconColor: "text-green-300",
    },
    java: {
      icon: FileCode,
      color: "from-red-500 to-orange-600",
      iconColor: "text-red-300",
    },
    html: {
      icon: FileCode,
      color: "from-orange-500 to-red-600",
      iconColor: "text-orange-300",
    },
    css: {
      icon: FileCode,
      color: "from-blue-500 to-purple-600",
      iconColor: "text-blue-300",
    },
    json: {
      icon: FileCode,
      color: "from-gray-500 to-gray-700",
      iconColor: "text-gray-300",
    },

    // Documents
    pdf: {
      icon: FileText,
      color: "from-red-500 to-red-700",
      iconColor: "text-red-300",
    },
    doc: {
      icon: FileText,
      color: "from-blue-500 to-blue-700",
      iconColor: "text-blue-300",
    },
    docx: {
      icon: FileText,
      color: "from-blue-500 to-blue-700",
      iconColor: "text-blue-300",
    },
    txt: {
      icon: FileText,
      color: "from-gray-500 to-gray-700",
      iconColor: "text-gray-300",
    },
    md: {
      icon: FileText,
      color: "from-gray-600 to-gray-800",
      iconColor: "text-gray-300",
    },

    // Archives
    zip: {
      icon: FileArchive,
      color: "from-amber-500 to-orange-600",
      iconColor: "text-amber-300",
    },
    rar: {
      icon: FileArchive,
      color: "from-purple-500 to-purple-700",
      iconColor: "text-purple-300",
    },
    "7z": {
      icon: FileArchive,
      color: "from-green-500 to-green-700",
      iconColor: "text-green-300",
    },
    tar: {
      icon: FileArchive,
      color: "from-gray-500 to-gray-700",
      iconColor: "text-gray-300",
    },
    gz: {
      icon: FileArchive,
      color: "from-gray-500 to-gray-700",
      iconColor: "text-gray-300",
    },
  };

  const config = iconConfig[ext] || {
    icon: File,
    color: "from-gray-600 to-gray-800",
    iconColor: "text-gray-400",
  };
  const IconComponent = config.icon;

  return (
    <div
      className={`relative rounded-xl bg-gradient-to-br ${config.color} p-3 shadow-lg transition-transform duration-200 hover:scale-110`}
      style={{ width: size + 12, height: size + 12 }}
    >
      <IconComponent size={size - 8} className={config.iconColor} />
      {/* File extension badge */}
      <div className="absolute -bottom-1 -right-1 bg-black/80 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded text-white">
        {ext.slice(0, 4)}
      </div>
    </div>
  );
}

// ======================
// STORAGE STATS BAR
// ======================
function StorageBar({ stats, storageType }) {
  if (!stats) return null;

  const usagePercent = stats.totalSize
    ? Math.min((stats.totalSize / (100 * 1024 * 1024 * 1024)) * 100, 100)
    : 0;

  return (
    <div className="bg-gradient-to-r from-[#1a1a2e] to-[#16213e] rounded-2xl p-4 border border-[#2d2d44] mb-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-xl">
            {storageType === "telegram" ? (
              <Cloud size={22} className="text-blue-400" />
            ) : (
              <HardDrive size={22} className="text-green-400" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              {stats.storageProvider || "Cloud Storage"}
            </h3>
            <p className="text-xs text-gray-400">
              {stats.totalFiles} files • {stats.totalFolders || 0} folders
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-bold text-white">
            {stats.totalSizeFormatted || "0 B"}
          </div>
          <div className="text-xs text-green-400 font-medium">
            {stats.limit || "Unlimited"} ♾️
          </div>
        </div>
      </div>

      {/* Usage bar */}
      <div className="relative h-2 bg-[#0a0a0f] rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full transition-all duration-500"
          style={{ width: `${Math.max(usagePercent, 2)}%` }}
        />
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full blur-sm opacity-50"
          style={{ width: `${Math.max(usagePercent, 2)}%` }}
        />
      </div>

      {/* Quick stats */}
      <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
        <span>Max file: 2GB</span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          Connected
        </span>
      </div>
    </div>
  );
}

// ======================
// BREADCRUMB NAVIGATION
// ======================
function Breadcrumbs({ path, onNavigate }) {
  const parts = path.split("/").filter(Boolean);
  const crumbs = [{ name: "Home", path: "/", icon: Home }];
  let buildPath = "/";

  for (const part of parts) {
    buildPath += part + "/";
    crumbs.push({ name: part, path: buildPath, icon: Folder });
  }

  return (
    <div className="flex items-center gap-1 py-2 px-1 overflow-x-auto scrollbar-hide">
      {crumbs.map((crumb, i) => {
        const isLast = i === crumbs.length - 1;
        const Icon = crumb.icon;

        return (
          <React.Fragment key={crumb.path}>
            {i > 0 && (
              <ChevronRight size={14} className="text-gray-600 flex-shrink-0" />
            )}
            <button
              onClick={() => onNavigate(crumb.path)}
              className={`
                flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-all
                ${
                  isLast
                    ? "bg-accent/20 text-accent font-medium"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }
              `}
            >
              <Icon size={14} />
              <span className="truncate max-w-[100px]">{crumb.name}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ======================
// UPLOAD DROP ZONE
// ======================
function UploadDropZone({ isDragging, onDrop, children }) {
  return (
    <div
      className={`
        relative flex-1 transition-all duration-300 rounded-2xl
        ${isDragging ? "bg-accent/10 border-2 border-dashed border-accent" : ""}
      `}
      onDrop={onDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      {isDragging && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-[#0f0f1a]/95 rounded-2xl backdrop-blur-sm">
          <div className="p-6 bg-gradient-to-br from-accent/20 to-purple-500/20 rounded-3xl mb-4 animate-bounce">
            {/* <CloudUpload size={48} className="text-accent" /> */}
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Drop files here</h3>
          <p className="text-gray-400">Release to upload to current folder</p>
        </div>
      )}
      {children}
    </div>
  );
}

// ======================
// FILE CARD (GRID VIEW)
// ======================
function FileCard({
  file,
  thumbnailUrl,
  onClick,
  onDownload,
  onDelete,
  onPreview,
}) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      className="
        group relative flex flex-col items-center p-4 
        bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]
        border border-[#2d2d44] hover:border-accent/50
        rounded-2xl cursor-pointer
        transition-all duration-300 hover:shadow-xl hover:shadow-accent/5
        hover:-translate-y-1 hover:scale-[1.02]
      "
    >
      {/* File Icon */}
      <div className="mb-3">
        <FileIcon file={file} size={48} thumbnailUrl={thumbnailUrl} />
      </div>

      {/* File Name */}
      <span className="text-sm text-center text-gray-300 group-hover:text-white line-clamp-2 w-full font-medium transition-colors">
        {file.name}
      </span>

      {/* File Info */}
      <span className="text-[11px] text-gray-500 mt-1.5">
        {file.type === "directory"
          ? `${file.file_count || 0} items`
          : formatSize(file.size)}
      </span>

      {/* Action Buttons */}
      <div
        className={`
          absolute top-2 right-2 flex gap-1 transition-all duration-200
          ${showActions ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}
        `}
      >
        {file.type === "file" && file.is_image && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPreview?.();
            }}
            className="p-2 bg-purple-500/90 hover:bg-purple-500 rounded-lg transition-colors shadow-lg"
            title="Preview"
          >
            <Eye size={14} />
          </button>
        )}
        {file.type === "file" && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDownload?.();
            }}
            className="p-2 bg-blue-500/90 hover:bg-blue-500 rounded-lg transition-colors shadow-lg"
            title="Download"
          >
            <Download size={14} />
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.();
          }}
          className="p-2 bg-red-500/90 hover:bg-red-500 rounded-lg transition-colors shadow-lg"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Type indicator */}
      {file.type === "directory" && (
        <div className="absolute bottom-2 right-2">
          <FolderOpen size={12} className="text-yellow-500/50" />
        </div>
      )}
    </div>
  );
}

// ======================
// FILE ROW (LIST VIEW)
// ======================
function FileRow({
  file,
  thumbnailUrl,
  onClick,
  onDownload,
  onDelete,
  onPreview,
}) {
  return (
    <div
      onClick={onClick}
      className="
        group flex items-center gap-4 px-4 py-3
        bg-gradient-to-r from-transparent to-transparent
        hover:from-[#1a1a2e] hover:to-[#16213e]
        border-b border-[#2d2d44]/50 last:border-b-0
        cursor-pointer transition-all duration-200
      "
    >
      {/* Icon */}
      <div className="flex-shrink-0">
        <FileIcon file={file} size={32} thumbnailUrl={thumbnailUrl} />
      </div>

      {/* Name & Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-200 group-hover:text-white truncate transition-colors">
          {file.name}
        </p>
        <p className="text-xs text-gray-500">
          {file.type === "directory"
            ? `${file.file_count || 0} items`
            : file.mime_type || "File"}
        </p>
      </div>

      {/* Size */}
      <div className="hidden sm:block text-right w-24">
        <span className="text-sm text-gray-400 font-mono">
          {file.type === "directory" ? "--" : formatSize(file.size)}
        </span>
      </div>

      {/* Date */}
      <div className="hidden md:block text-right w-32">
        <span className="text-xs text-gray-500">
          {file.uploaded_at
            ? new Date(file.uploaded_at).toLocaleDateString()
            : "--"}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {file.type === "file" && file.is_image && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPreview?.();
            }}
            className="p-2 hover:bg-purple-500/20 rounded-lg transition-colors"
            title="Preview"
          >
            <Eye size={16} className="text-purple-400" />
          </button>
        )}
        {file.type === "file" && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDownload?.();
            }}
            className="p-2 hover:bg-blue-500/20 rounded-lg transition-colors"
            title="Download"
          >
            <Download size={16} className="text-blue-400" />
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.();
          }}
          className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
          title="Delete"
        >
          <Trash2 size={16} className="text-red-400" />
        </button>
      </div>
    </div>
  );
}

// ======================
// IMAGE PREVIEW MODAL
// ======================
function ImagePreviewModal({
  image,
  images,
  currentIndex,
  onClose,
  onNavigate,
  onDownload,
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && currentIndex > 0)
        onNavigate(currentIndex - 1);
      if (e.key === "ArrowRight" && currentIndex < images.length - 1)
        onNavigate(currentIndex + 1);
    },
    [currentIndex, images.length, onClose, onNavigate],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl"
      onClick={onClose}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-20"
      >
        <X size={24} />
      </button>

      {/* Navigation arrows */}
      {currentIndex > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(currentIndex - 1);
          }}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-20"
        >
          <ChevronLeft size={32} />
        </button>
      )}
      {currentIndex < images.length - 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(currentIndex + 1);
          }}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-20"
        >
          <ChevronRight size={32} />
        </button>
      )}

      {/* Image container */}
      <div
        className="relative max-w-[90vw] max-h-[80vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        )}
        <img
          src={image.url}
          alt={image.name}
          className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl transition-transform duration-300"
          style={{ transform: `scale(${zoom})` }}
          onLoad={() => setLoading(false)}
          onError={() => setLoading(false)}
        />
      </div>

      {/* Bottom toolbar */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium truncate max-w-[200px]">
              {image.name}
            </span>
            <span className="text-xs text-gray-400">
              {formatSize(image.size)}
            </span>
            <span className="text-xs text-gray-500">
              {currentIndex + 1} / {images.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ZoomOut size={18} />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-xs font-mono"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ZoomIn size={18} />
            </button>
            <div className="w-px h-6 bg-white/20 mx-2" />
            <button
              onClick={() => onDownload(image.key)}
              className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent/80 rounded-lg transition-colors"
            >
              <Download size={16} />
              <span className="text-sm">Download</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======================
// UPLOAD PROGRESS ITEM
// ======================
function UploadProgressItem({ name, progress, uploaded, total, error }) {
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d44] rounded-xl p-4 animate-slideIn">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Upload
            size={16}
            className={error ? "text-red-400" : "text-accent"}
          />
          <span className="text-sm truncate">{name}</span>
        </div>
        <span
          className={`text-sm font-mono ${error ? "text-red-400" : "text-accent"}`}
        >
          {error ? "Failed" : progress === 100 ? "✓" : `${progress}%`}
        </span>
      </div>

      <div className="relative h-2 bg-[#0a0a0f] rounded-full overflow-hidden">
        <div
          className={`
            absolute inset-y-0 left-0 rounded-full transition-all duration-300
            ${
              error
                ? "bg-red-500"
                : progress === 100
                  ? "bg-green-500"
                  : "bg-gradient-to-r from-accent to-purple-500"
            }
          `}
          style={{ width: `${Math.max(progress, 0)}%` }}
        />
      </div>

      {uploaded != null && total != null && !error && (
        <div className="flex justify-between mt-1.5 text-[11px] text-gray-500">
          <span>{formatSize(uploaded)}</span>
          <span>{formatSize(total)}</span>
        </div>
      )}
    </div>
  );
}

// ======================
// EMPTY STATE
// ======================
function EmptyState({ isSearch }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center py-20">
      <div className="p-6 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a] rounded-3xl mb-6">
        {isSearch ? (
          <Search size={48} className="text-gray-600" />
        ) : (
          <FolderOpen size={48} className="text-gray-600" />
        )}
      </div>
      <h3 className="text-lg font-semibold text-gray-400 mb-2">
        {isSearch ? "No files found" : "This folder is empty"}
      </h3>
      <p className="text-sm text-gray-600">
        {isSearch
          ? "Try a different search term"
          : "Drop files here or click upload"}
      </p>
    </div>
  );
}

// ======================
// HELPER FUNCTIONS
// ======================
function formatSize(bytes) {
  if (!bytes) return "--";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function sortFiles(files, sortOption) {
  return [...files].sort((a, b) => {
    // Folders first
    if (a.type === "directory" && b.type !== "directory") return -1;
    if (a.type !== "directory" && b.type === "directory") return 1;

    const { key, order } = sortOption;
    let comparison = 0;

    switch (key) {
      case "name":
        comparison = a.name.localeCompare(b.name);
        break;
      case "size":
        comparison = (a.size || 0) - (b.size || 0);
        break;
      case "date":
        comparison =
          new Date(a.uploaded_at || 0) - new Date(b.uploaded_at || 0);
        break;
      default:
        comparison = 0;
    }

    return order === "desc" ? -comparison : comparison;
  });
}

// ======================
// MAIN COMPONENT
// ======================
function FileManager() {
  const currentPath = useStore((s) => s.currentPath);
  const setCurrentPath = useStore((s) => s.setCurrentPath);
  const files = useStore((s) => s.files);
  const setFiles = useStore((s) => s.setFiles);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [storageStats, setStorageStats] = useState(null);
  const [storageType, setStorageType] = useState("telegram");
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [previewImage, setPreviewImage] = useState(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [thumbnailUrls, setThumbnailUrls] = useState({});
  const [viewMode, setViewMode] = useState(VIEW_MODES.GRID);
  const [sortBy, setSortBy] = useState(SORT_OPTIONS.NAME_ASC);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const token = localStorage.getItem("cloudpc_token");

  // Get all images for gallery navigation
  const imageFiles = (searchResults || files).filter((f) => f.is_image);

  // Load files
  const loadFiles = useCallback(
    async (path) => {
      setLoading(true);
      setError(null);
      setSearchResults(null);
      setSearchQuery("");

      try {
        const data = await api.getFiles(path || "/");
        setFiles(data.files || []);
        setCurrentPath(data.path);
        setStorageType(data.storage || "telegram");

        // Pre-load thumbnail URLs
        const thumbs = {};
        for (const file of data.files || []) {
          if (file.has_thumbnail && file.key) {
            thumbs[file.key] =
              `/api/files/thumbnail?key=${encodeURIComponent(file.key)}&token=${token}`;
          }
        }
        setThumbnailUrls(thumbs);
      } catch (err) {
        setError(err.message);
        setFiles([]);
      } finally {
        setLoading(false);
      }
    },
    [setFiles, setCurrentPath, token],
  );

  const loadStorageStats = async () => {
    try {
      const stats = await api.getStorageStats();
      setStorageStats(stats);
    } catch (err) {
      console.error("Storage stats error:", err);
    }
  };

  useEffect(() => {
    loadFiles(currentPath);
    loadStorageStats();
  }, []);

  // Search
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    try {
      const res = await fetch(
        `/api/files/search?q=${encodeURIComponent(searchQuery)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (err) {
      console.error("Search error:", err);
    }
  };

  // Navigation
  const navigateUp = () => {
    const parts = currentPath.split("/").filter(Boolean);
    if (parts.length > 0) {
      const parent = "/" + parts.slice(0, -1).join("/");
      loadFiles(parent.endsWith("/") ? parent : parent + "/");
    }
  };

  const handleFileClick = (file) => {
    if (file.type === "directory") {
      const newPath =
        currentPath === "/"
          ? `/${file.name}/`
          : `${currentPath}${currentPath.endsWith("/") ? "" : "/"}${file.name}/`;
      loadFiles(newPath);
    } else if (file.is_image) {
      openPreview(file);
    }
  };

  // Image preview
  const openPreview = (file) => {
    const index = imageFiles.findIndex(
      (f) => f.key === file.key || f.name === file.name,
    );
    const previewUrl = `/api/files/preview?key=${encodeURIComponent(file.key)}&token=${token}`;
    setPreviewImage({
      url: previewUrl,
      name: file.name,
      size: file.size,
      key: file.key,
    });
    setPreviewIndex(index >= 0 ? index : 0);
  };

  const navigatePreview = (newIndex) => {
    const file = imageFiles[newIndex];
    if (file) {
      const previewUrl = `/api/files/preview?key=${encodeURIComponent(file.key)}&token=${token}`;
      setPreviewImage({
        url: previewUrl,
        name: file.name,
        size: file.size,
        key: file.key,
      });
      setPreviewIndex(newIndex);
    }
  };

  // Upload
  const handleUpload = async (uploadedFiles) => {
    if (!uploadedFiles?.length) return;

    setUploading(true);

    for (const file of uploadedFiles) {
      try {
        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: { progress: 0, size: file.size },
        }));

        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          const formData = new FormData();
          formData.append("file", file);
          formData.append("path", currentPath);

          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const percent = Math.round((event.loaded / event.total) * 100);
              setUploadProgress((prev) => ({
                ...prev,
                [file.name]: {
                  progress: percent,
                  uploaded: event.loaded,
                  total: event.total,
                },
              }));
            }
          };

          xhr.onload = () => {
            if (xhr.status === 200) {
              setUploadProgress((prev) => ({
                ...prev,
                [file.name]: {
                  progress: 100,
                  uploaded: file.size,
                  total: file.size,
                },
              }));
              resolve();
            } else {
              reject(new Error(`Upload failed: ${xhr.status}`));
            }
          };

          xhr.onerror = () => reject(new Error("Upload failed"));
          xhr.open("POST", "/api/upload");
          xhr.setRequestHeader("Authorization", `Bearer ${token}`);
          xhr.send(formData);
        });

        setTimeout(() => {
          setUploadProgress((prev) => {
            const newState = { ...prev };
            delete newState[file.name];
            return newState;
          });
        }, 3000);
      } catch (err) {
        setError(`Failed: ${file.name}: ${err.message}`);
        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: { progress: -1, error: err.message },
        }));
      }
    }

    await loadFiles(currentPath);
    await loadStorageStats();
    setUploading(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length) handleUpload(droppedFiles);
  };

  const handleDownload = (file) => {
    const fileKey = file.key || `${currentPath}${file.name}`;
    api.downloadFile(fileKey);
  };

  const handleDelete = async (file) => {
    if (!confirm(`Delete "${file.name}"?`)) return;

    try {
      if (file.type === "directory") {
        const folderPath = `${currentPath}${currentPath.endsWith("/") ? "" : "/"}${file.name}/`;
        await api.deleteFolder(folderPath);
      } else {
        const fileKey = file.key || `${currentPath}${file.name}`;
        await api.deleteFile(fileKey);
      }
      await loadFiles(currentPath);
      await loadStorageStats();
    } catch (err) {
      setError("Delete failed: " + err.message);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      const folderPath = `${currentPath}${currentPath.endsWith("/") ? "" : "/"}${newFolderName}/`;
      await api.createFolder(folderPath);
      setNewFolderName("");
      setShowNewFolder(false);
      await loadFiles(currentPath);
    } catch (err) {
      setError("Create folder failed: " + err.message);
    }
  };

  // Get sorted files
  const displayFiles = sortFiles(
    searchResults !== null ? searchResults : files,
    sortBy,
  );

  return (
    <div
      className="h-full flex flex-col bg-[#0a0a0f] text-gray-200 overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <StorageBar stats={storageStats} storageType={storageType} />

        {/* Breadcrumbs */}
        <Breadcrumbs path={currentPath} onNavigate={loadFiles} />
      </div>

      {/* Toolbar */}
      <div className="px-4 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Navigation */}
          <div className="flex gap-1">
            <button
              onClick={navigateUp}
              className="p-2.5 bg-[#1a1a2e] hover:bg-[#252542] rounded-xl transition-colors border border-[#2d2d44]"
              title="Go up"
            >
              <ArrowUp size={18} />
            </button>
            <button
              onClick={() => loadFiles("/")}
              className="p-2.5 bg-[#1a1a2e] hover:bg-[#252542] rounded-xl transition-colors border border-[#2d2d44]"
              title="Home"
            >
              <Home size={18} />
            </button>
          </div>

          {/* Search */}
          <div className="flex-1 flex items-center bg-[#1a1a2e] border border-[#2d2d44] rounded-xl overflow-hidden min-w-[200px]">
            <Search size={16} className="ml-3 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search files..."
              className="flex-1 px-3 py-2.5 bg-transparent text-white text-sm placeholder-gray-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSearchResults(null);
                }}
                className="p-2 mr-1 hover:bg-[#252542] rounded-lg"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* View toggle */}
          <div className="flex bg-[#1a1a2e] rounded-xl border border-[#2d2d44] p-1">
            <button
              onClick={() => setViewMode(VIEW_MODES.GRID)}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === VIEW_MODES.GRID
                  ? "bg-accent text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode(VIEW_MODES.LIST)}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === VIEW_MODES.LIST
                  ? "bg-accent text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <LayoutList size={16} />
            </button>
          </div>

          {/* Sort */}
          <div className="relative">
            <button
              onClick={() => setShowSortMenu(!showSortMenu)}
              className="flex items-center gap-2 p-2.5 bg-[#1a1a2e] hover:bg-[#252542] rounded-xl transition-colors border border-[#2d2d44]"
            >
              {sortBy.order === "asc" ? (
                <SortAsc size={16} />
              ) : (
                <SortDesc size={16} />
              )}
            </button>

            {showSortMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowSortMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-[#1a1a2e] border border-[#2d2d44] rounded-xl shadow-xl z-20 py-1">
                  {Object.values(SORT_OPTIONS).map((option) => (
                    <button
                      key={option.label}
                      onClick={() => {
                        setSortBy(option);
                        setShowSortMenu(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                        sortBy === option
                          ? "bg-accent/20 text-accent"
                          : "hover:bg-[#252542]"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Actions */}
          <button
            onClick={() => setShowNewFolder(!showNewFolder)}
            className="p-2.5 bg-[#1a1a2e] hover:bg-[#252542] rounded-xl transition-colors border border-[#2d2d44]"
            title="New folder"
          >
            <FolderPlus size={18} />
          </button>

          <button
            onClick={() => loadFiles(currentPath)}
            className={`p-2.5 bg-[#1a1a2e] hover:bg-[#252542] rounded-xl transition-colors border border-[#2d2d44] ${
              loading ? "animate-spin" : ""
            }`}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className={`
              flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all
              ${
                uploading
                  ? "bg-amber-500 animate-pulse"
                  : "bg-gradient-to-r from-accent to-purple-500 hover:shadow-lg hover:shadow-accent/25"
              }
            `}
          >
            <Upload size={18} />
            <span className="hidden sm:inline">
              {uploading ? "Uploading..." : "Upload"}
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={(e) => handleUpload(Array.from(e.target.files))}
            className="hidden"
            disabled={uploading}
          />
        </div>

        {/* New Folder Input */}
        {showNewFolder && (
          <div className="flex items-center gap-2 mt-3 animate-slideIn">
            <FolderPlus size={18} className="text-yellow-400" />
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              className="flex-1 px-4 py-2.5 bg-[#1a1a2e] border border-[#2d2d44] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-accent"
              onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
              autoFocus
            />
            <button
              onClick={handleCreateFolder}
              className="px-4 py-2.5 bg-accent hover:bg-accent/80 rounded-xl text-sm font-medium transition-colors"
            >
              Create
            </button>
            <button
              onClick={() => {
                setShowNewFolder(false);
                setNewFolderName("");
              }}
              className="px-4 py-2.5 bg-[#1a1a2e] hover:bg-[#252542] rounded-xl text-sm border border-[#2d2d44] transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Upload Progress */}
      {Object.keys(uploadProgress).length > 0 && (
        <div className="px-4 pb-3 space-y-2">
          {Object.entries(uploadProgress).map(([name, info]) => (
            <UploadProgressItem key={name} name={name} {...info} />
          ))}
        </div>
      )}

      {/* Search Results Banner */}
      {searchResults !== null && (
        <div className="mx-4 mb-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center justify-between">
          <span className="text-sm text-blue-400">
            🔍 Found {searchResults.length} results for "{searchQuery}"
          </span>
          <button
            onClick={() => {
              setSearchResults(null);
              setSearchQuery("");
            }}
            className="text-xs text-blue-400 hover:text-blue-300 underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mx-4 mb-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-red-400" />
            <span className="text-sm text-red-400">{error}</span>
          </div>
          <button onClick={() => setError(null)}>
            <X size={16} className="text-red-400 hover:text-red-300" />
          </button>
        </div>
      )}

      {/* File Content */}
      <UploadDropZone isDragging={isDragging} onDrop={handleDrop}>
        <div className="flex-1 overflow-auto px-4 pb-4">
          {loading ? (
            <div className="flex-1 flex items-center justify-center py-20">
              <div className="w-12 h-12 border-4 border-[#2d2d44] border-t-accent rounded-full animate-spin" />
            </div>
          ) : displayFiles.length === 0 ? (
            <EmptyState isSearch={searchResults !== null} />
          ) : viewMode === VIEW_MODES.GRID ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {displayFiles.map((file, i) => (
                <FileCard
                  key={`${file.name}-${i}`}
                  file={file}
                  thumbnailUrl={thumbnailUrls[file.key]}
                  onClick={() => handleFileClick(file)}
                  onDownload={() => handleDownload(file)}
                  onDelete={() => handleDelete(file)}
                  onPreview={() => openPreview(file)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-[#1a1a2e] rounded-2xl border border-[#2d2d44] overflow-hidden">
              {/* List header */}
              <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-[#0f0f1a] text-xs font-semibold text-gray-500 border-b border-[#2d2d44]">
                <div className="col-span-5">Name</div>
                <div className="col-span-2 text-right hidden sm:block">
                  Size
                </div>
                <div className="col-span-2 text-right hidden md:block">
                  Modified
                </div>
                <div className="col-span-3 text-right">Actions</div>
              </div>

              {/* List items */}
              {displayFiles.map((file, i) => (
                <FileRow
                  key={`${file.name}-${i}`}
                  file={file}
                  thumbnailUrl={thumbnailUrls[file.key]}
                  onClick={() => handleFileClick(file)}
                  onDownload={() => handleDownload(file)}
                  onDelete={() => handleDelete(file)}
                  onPreview={() => openPreview(file)}
                />
              ))}
            </div>
          )}
        </div>
      </UploadDropZone>

      {/* Image Preview Modal */}
      {previewImage && (
        <ImagePreviewModal
          image={previewImage}
          images={imageFiles}
          currentIndex={previewIndex}
          onClose={() => setPreviewImage(null)}
          onNavigate={navigatePreview}
          onDownload={(key) => api.downloadFile(key)}
        />
      )}

      {/* CSS for animations */}
      <style jsx global>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideIn {
          animation: slideIn 0.2s ease-out;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}

export default FileManager;
