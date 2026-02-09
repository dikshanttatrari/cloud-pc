import React from "react";
import {
  Monitor,
  TerminalSquare,
  FolderOpen,
  Activity,
  Power,
} from "lucide-react";
import useStore from "../store/useStore";

const taskButtons = [
  { id: "desktop", icon: Monitor, label: "Desktop" },
  { id: "terminal", icon: TerminalSquare, label: "Terminal" },
  { id: "files", icon: FolderOpen, label: "Files" },
  { id: "monitor", icon: Activity, label: "Monitor" },
];

function Taskbar() {
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const setShowPowerMenu = useStore((s) => s.setShowPowerMenu);

  return (
    <footer className="flex items-center px-2 h-12 bg-secondary border-t border-surface gap-1">
      {taskButtons.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => setActiveTab(id)}
          title={label}
          className={`
            p-2.5 rounded-lg transition-all
            ${
              activeTab === id
                ? "bg-accent text-white shadow-lg shadow-accent/25"
                : "bg-tertiary text-gray-400 hover:text-white hover:bg-surface border border-surface"
            }
          `}
        >
          <Icon size={18} />
        </button>
      ))}

      <div className="flex-1" />

      <button
        onClick={() => setShowPowerMenu(true)}
        className="p-2.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all border border-red-500/30"
        title="Power"
      >
        <Power size={18} />
      </button>
    </footer>
  );
}

export default Taskbar;
