import React from "react";
import { Monitor, Maximize, Wifi, WifiOff } from "lucide-react";
import useStore from "../store/useStore";
import { useFullscreen } from "../hooks/useFullscreen";

function TopBar() {
  const systemStats = useStore((s) => s.systemStats);
  const desktopConnected = useStore((s) => s.desktopConnected);
  const { toggleFullscreen } = useFullscreen();

  const [time, setTime] = React.useState(new Date());

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="flex items-center justify-between px-4 h-10 bg-secondary border-b border-surface text-sm">
      {/* Left */}
      <div className="flex items-center gap-3">
        <Monitor size={16} className="text-accent" />
        <span className="font-semibold">Cloud PC</span>
        <span className="flex items-center gap-1">
          {desktopConnected ? (
            <Wifi size={14} className="text-green-400" />
          ) : (
            <WifiOff size={14} className="text-red-400" />
          )}
          <span
            className={`text-xs ${desktopConnected ? "text-green-400" : "text-red-400"}`}
          >
            {desktopConnected ? "Connected" : "Disconnected"}
          </span>
        </span>
      </div>

      {/* Center */}
      <div className="font-mono text-gray-400">
        {time.toLocaleTimeString()} — {time.toLocaleDateString()}
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        <span className="text-xs font-mono text-gray-400">
          CPU: {systemStats.cpu?.toFixed(0) || 0}%
        </span>
        <span className="text-xs font-mono text-gray-400">
          RAM:{" "}
          {((systemStats.ramUsed / systemStats.ramTotal) * 100 || 0).toFixed(0)}
          %
        </span>
        <button
          onClick={toggleFullscreen}
          className="p-1 rounded hover:bg-tertiary transition-colors"
        >
          <Maximize size={14} />
        </button>
      </div>
    </header>
  );
}

export default TopBar;
