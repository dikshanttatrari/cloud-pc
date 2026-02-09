import React from "react";
import { Monitor, TerminalSquare, FolderOpen, Activity } from "lucide-react";
import useStore from "../store/useStore";

const tabs = [
  { id: "desktop", label: "Desktop", icon: Monitor },
  { id: "terminal", label: "Terminal", icon: TerminalSquare },
  { id: "files", label: "Files", icon: FolderOpen },
  { id: "monitor", label: "Monitor", icon: Activity },
];

function TabNav() {
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);

  return (
    <nav className="flex bg-secondary border-b border-surface px-2">
      {tabs.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => setActiveTab(id)}
          className={`
            flex items-center gap-2 px-4 py-2.5 text-sm transition-all border-b-2
            ${
              activeTab === id
                ? "text-accent border-accent bg-tertiary/50"
                : "text-gray-400 border-transparent hover:text-white hover:bg-tertiary/30"
            }
          `}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </nav>
  );
}

export default TabNav;
