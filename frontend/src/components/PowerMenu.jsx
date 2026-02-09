import React from "react";
import { Power, RotateCcw, X, Moon, LogOut } from "lucide-react";
import useStore from "../store/useStore";

function PowerMenu() {
  const setShowPowerMenu = useStore((s) => s.setShowPowerMenu);
  const logout = useStore((s) => s.logout);

  const handleAction = (action) => {
    switch (action) {
      case "restart":
        window.location.reload();
        break;
      case "sleep":
        setShowPowerMenu(false);
        break;
      case "logout":
        logout();
        break;
      case "shutdown":
        document.body.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:center;height:100vh;background:#000;color:#fff;font-size:24px;">
            💤 Cloud PC shut down. Refresh to restart.
          </div>`;
        break;
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={() => setShowPowerMenu(false)}
    >
      <div
        className="bg-secondary border border-surface rounded-2xl p-8 w-96"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">Power Menu</h2>
          <button
            onClick={() => setShowPowerMenu(false)}
            className="p-1 rounded-lg hover:bg-tertiary"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => handleAction("sleep")}
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-tertiary hover:bg-surface border border-surface transition-all"
          >
            <Moon size={24} className="text-blue-400" />
            <div className="text-left">
              <div className="font-semibold">Sleep</div>
              <div className="text-sm text-gray-400">Keep session alive</div>
            </div>
          </button>

          <button
            onClick={() => handleAction("restart")}
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-tertiary hover:bg-surface border border-surface transition-all"
          >
            <RotateCcw size={24} className="text-yellow-400" />
            <div className="text-left">
              <div className="font-semibold">Restart</div>
              <div className="text-sm text-gray-400">Reconnect to desktop</div>
            </div>
          </button>

          <button
            onClick={() => handleAction("logout")}
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 transition-all"
          >
            <LogOut size={24} className="text-orange-400" />
            <div className="text-left">
              <div className="font-semibold text-orange-400">Logout</div>
              <div className="text-sm text-gray-400">
                Return to login screen
              </div>
            </div>
          </button>

          <button
            onClick={() => handleAction("shutdown")}
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition-all"
          >
            <Power size={24} className="text-red-400" />
            <div className="text-left">
              <div className="font-semibold text-red-400">Shut Down</div>
              <div className="text-sm text-gray-400">End session</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

export default PowerMenu;
