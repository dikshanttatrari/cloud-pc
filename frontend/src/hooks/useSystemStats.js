import { useEffect } from "react";
import useStore from "../store/useStore";
import { api } from "../services/api";

export function useSystemStats(interval) {
  const setSystemStats = useStore((state) => state.setSystemStats);
  const logout = useStore((state) => state.logout);

  useEffect(() => {
    if (!interval) return;

    const fetchStats = async () => {
      try {
        const stats = await api.getSystemStats();
        setSystemStats(stats);
      } catch (err) {
        if (err.message === "Unauthorized") {
          logout();
        }
        console.error("Failed to fetch stats:", err);
      }
    };

    fetchStats();
    const timer = setInterval(fetchStats, interval);
    return () => clearInterval(timer);
  }, [interval, setSystemStats, logout]);
}
