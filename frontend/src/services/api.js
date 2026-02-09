const BASE_URL = "/api";

// Get token from localStorage
const getHeaders = () => {
  const token = localStorage.getItem("cloudpc_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
  // Auth
  async login(password) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    return res.json();
  },

  async verifyToken() {
    const token = localStorage.getItem("cloudpc_token");
    if (!token) return { valid: false };

    const res = await fetch(`${BASE_URL}/auth/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  // System
  async getSystemStats() {
    const res = await fetch(`${BASE_URL}/system`, { headers: getHeaders() });
    if (res.status === 401) throw new Error("Unauthorized");
    if (!res.ok) throw new Error("Failed to fetch system stats");
    return res.json();
  },

  // Files
  async getFiles(path = "") {
    const url = path
      ? `${BASE_URL}/files?path=${encodeURIComponent(path)}`
      : `${BASE_URL}/files`;
    const res = await fetch(url, { headers: getHeaders() });
    if (res.status === 401) throw new Error("Unauthorized");
    if (!res.ok) throw new Error("Failed to fetch files");
    return res.json();
  },

  async uploadFile(path, file) {
    const token = localStorage.getItem("cloudpc_token");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("path", path);
    const res = await fetch(`${BASE_URL}/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return res.json();
  },

  async downloadFile(fileKey) {
    const token = localStorage.getItem("cloudpc_token");
    window.open(
      `${BASE_URL}/files/download?key=${encodeURIComponent(fileKey)}&token=${token}`,
    );
  },

  async deleteFile(fileKey) {
    const res = await fetch(
      `${BASE_URL}/files?key=${encodeURIComponent(fileKey)}`,
      {
        method: "DELETE",
        headers: getHeaders(),
      },
    );
    return res.json();
  },

  async createFolder(path) {
    const res = await fetch(`${BASE_URL}/files/folder`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ path }),
    });
    return res.json();
  },

  async getStorageStats() {
    const res = await fetch(`${BASE_URL}/storage/stats`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  async getProcesses() {
    const res = await fetch(`${BASE_URL}/processes`, { headers: getHeaders() });
    return res.json();
  },
  async getThumbnailUrl(fileKey) {
    const token = localStorage.getItem("cloudpc_token");
    return `/api/files/thumbnail?key=${encodeURIComponent(fileKey)}&token=${token}`;
  },

  async getPreviewUrl(fileKey) {
    const token = localStorage.getItem("cloudpc_token");
    return `/api/files/preview?key=${encodeURIComponent(fileKey)}&token=${token}`;
  },

  async deleteFolder(path) {
    const res = await fetch(
      `${BASE_URL}/files/folder?path=${encodeURIComponent(path)}`,
      {
        method: "DELETE",
        headers: getHeaders(),
      },
    );
    return res.json();
  },
  async getProcesses() {
    const res = await fetch(`${BASE_URL}/processes`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to fetch processes");
    return res.json();
  },

  // Get WebSocket URL with token
  getWsUrl(path) {
    const token = localStorage.getItem("cloudpc_token");
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    return `${protocol}://${window.location.host}${path}?token=${token}`;
  },
};
