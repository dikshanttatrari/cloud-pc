import React, { useEffect, useState } from "react";
import useStore from "./store/useStore";
import { useSystemStats } from "./hooks/useSystemStats";
import { api } from "./services/api";
import LoginScreen from "./components/LoginScreen";
import TopBar from "./components/TopBar";
import TabNav from "./components/TabNav";
import DesktopViewer from "./components/DesktopViewer";
import Terminal from "./components/Terminal";
import FileManager from "./components/FileManager";
import SystemMonitor from "./components/SystemMonitor";
import Taskbar from "./components/Taskbar";
import PowerMenu from "./components/PowerMenu";
import LoadingScreen from "./components/LoadingScreen";

function App() {
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const setIsAuthenticated = useStore((s) => s.setIsAuthenticated);
  const setToken = useStore((s) => s.setToken);
  const activeTab = useStore((s) => s.activeTab);
  const isLoading = useStore((s) => s.isLoading);
  const setIsLoading = useStore((s) => s.setIsLoading);
  const showPowerMenu = useStore((s) => s.showPowerMenu);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Check existing token on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("cloudpc_token");
      if (token) {
        try {
          const result = await api.verifyToken();
          if (result.valid) {
            setToken(token);
            setIsAuthenticated(true);
          } else {
            localStorage.removeItem("cloudpc_token");
          }
        } catch (err) {
          console.error("Auth check failed:", err);
        }
      }
      setCheckingAuth(false);
    };
    checkAuth();
  }, [setIsAuthenticated, setToken]);

  // Start system stats polling only when authenticated
  useSystemStats(isAuthenticated ? 3000 : null);

  // Boot sequence after login
  useEffect(() => {
    if (isAuthenticated) {
      setIsLoading(true);
      const timer = setTimeout(() => setIsLoading(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, setIsLoading]);

  // Show loading while checking auth
  if (checkingAuth) {
    return (
      <div className="fixed inset-0 bg-primary flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-surface border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  // Show login if not authenticated
  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // Show boot screen
  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="flex flex-col h-screen bg-primary select-none">
      <TopBar />
      <TabNav />

      <main className="flex-1 overflow-hidden relative">
        <div className={activeTab === "desktop" ? "block h-full" : "hidden"}>
          <DesktopViewer />
        </div>
        <div className={activeTab === "terminal" ? "block h-full" : "hidden"}>
          <Terminal />
        </div>
        <div
          className={
            activeTab === "files" ? "block h-full overflow-auto" : "hidden"
          }
        >
          <FileManager />
        </div>
        <div
          className={
            activeTab === "monitor" ? "block h-full overflow-auto" : "hidden"
          }
        >
          <SystemMonitor />
        </div>
      </main>

      <Taskbar />
      {showPowerMenu && <PowerMenu />}
    </div>
  );
}

export default App;
