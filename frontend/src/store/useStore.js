import { create } from "zustand";

const useStore = create((set) => ({
  // Auth
  isAuthenticated: false,
  setIsAuthenticated: (auth) => set({ isAuthenticated: auth }),
  token: localStorage.getItem("cloudpc_token") || null,
  setToken: (token) => {
    if (token) {
      localStorage.setItem("cloudpc_token", token);
    } else {
      localStorage.removeItem("cloudpc_token");
    }
    set({ token });
  },

  // Active tab
  activeTab: "desktop",
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Connection status
  desktopConnected: false,
  setDesktopConnected: (status) => set({ desktopConnected: status }),
  terminalConnected: false,
  setTerminalConnected: (status) => set({ terminalConnected: status }),

  // System stats
  systemStats: {
    cpu: 0,
    ramUsed: 0,
    ramTotal: 0,
    diskUsed: "0",
    diskTotal: "0",
    diskPercent: 0,
    uptime: "0h 0m",
    telegramStorage: null,
  },
  setSystemStats: (stats) => set({ systemStats: stats }),

  // Loading
  isLoading: true,
  setIsLoading: (loading) => set({ isLoading: loading }),

  // Power menu
  showPowerMenu: false,
  setShowPowerMenu: (show) => set({ showPowerMenu: show }),

  // Fullscreen
  isFullscreen: false,
  setIsFullscreen: (fs) => set({ isFullscreen: fs }),

  // File manager
  currentPath: "/",
  setCurrentPath: (path) => set({ currentPath: path }),
  files: [],
  setFiles: (files) => set({ files }),

  // Logout
  logout: () => {
    localStorage.removeItem("cloudpc_token");
    set({ isAuthenticated: false, token: null });
  },
}));

export default useStore;
