import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  Maximize2,
  Minimize2,
  Command,
  Clipboard,
  RefreshCw,
  Power,
  Monitor,
  Keyboard,
} from "lucide-react";
import useStore from "../store/useStore";

function DesktopViewer() {
  const containerRef = useRef(null);
  const rfbRef = useRef(null);
  const setDesktopConnected = useStore((s) => s.setDesktopConnected);

  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showToolbar, setShowToolbar] = useState(false);
  const [clipboardText, setClipboardText] = useState("");
  const [showClipboardModal, setShowClipboardModal] = useState(false);

  // ==========================
  // VNC CONNECTION LOGIC
  // ==========================
  useEffect(() => {
    let mounted = true;
    let reconnectTimeout = null;

    const waitForRFB = () => {
      return new Promise((resolve, reject) => {
        let attempts = 0;
        const check = () => {
          if (window.RFB) {
            resolve(window.RFB);
          } else if (attempts > 50) {
            reject(new Error("noVNC library not found. Check index.html"));
          } else {
            attempts++;
            setTimeout(check, 100);
          }
        };
        check();
      });
    };

    const init = async () => {
      try {
        const RFB = await waitForRFB();
        if (mounted && containerRef.current) {
          connectVNC(RFB);
        }
      } catch (err) {
        console.error("VNC Init Error:", err);
        setError("Failed to initialize desktop viewer");
        setStatus("error");
      }
    };

    const connectVNC = (RFB) => {
      try {
        if (!containerRef.current) return;
        containerRef.current.innerHTML = "";

        const protocol = window.location.protocol === "https:" ? "wss" : "ws";
        const host = window.location.host;
        const url = `${protocol}://${host}/ws/desktop`;

        console.log("🔌 Connecting to:", url);
        setStatus("connecting");

        const rfb = new RFB(containerRef.current, url, {
          scaleViewport: true,
          resizeSession: true,
          clipViewport: true,
          shared: true,
          qualityLevel: 6,
          compressionLevel: 6,
        });

        rfb.viewOnly = false;
        rfb.focusOnClick = true;

        rfb.addEventListener("connect", () => {
          console.log("✅ VNC Connected");
          setDesktopConnected(true);
          setStatus("connected");
          setError(null);
          setRetryCount(0);
        });

        rfb.addEventListener("disconnect", (e) => {
          console.log("❌ VNC Disconnected", e.detail);
          setDesktopConnected(false);
          setStatus("disconnected");
          setRetryCount((prev) => prev + 1);

          const delay = Math.min(2000 * (retryCount + 1), 10000);
          reconnectTimeout = setTimeout(() => {
            if (mounted && containerRef.current) connectVNC(RFB);
          }, delay);
        });

        rfb.addEventListener("credentialsrequired", () => {
          rfb.sendCredentials({ password: "" });
        });

        // Clipboard: Remote -> Local
        rfb.addEventListener("clipboard", (e) => {
          if (navigator.clipboard && e.detail.text) {
            navigator.clipboard.writeText(e.detail.text).catch(() => {});
          }
        });

        rfbRef.current = rfb;
      } catch (err) {
        console.error("VNC Error:", err);
        setError(err.message);
        setStatus("error");
      }
    };

    init();

    return () => {
      mounted = false;
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (rfbRef.current) {
        try {
          rfbRef.current.disconnect();
        } catch (e) {}
        rfbRef.current = null;
      }
    };
  }, []);

  // ==========================
  // ACTIONS
  // ==========================
  const handleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(console.error);
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(console.error);
      setIsFullscreen(false);
    }
  }, []);

  const sendCtrlAltDel = () => {
    if (rfbRef.current) {
      rfbRef.current.sendCtrlAltDel();
    }
  };

  const sendText = () => {
    if (rfbRef.current && clipboardText) {
      // Send as keystrokes
      for (let i = 0; i < clipboardText.length; i++) {
        const char = clipboardText.charCodeAt(i);
        rfbRef.current.sendKey(char, 1); // Down
        rfbRef.current.sendKey(char, 0); // Up
      }
      setClipboardText("");
      setShowClipboardModal(false);
    }
  };

  const isDevelopment =
    window.location.hostname === "localhost" ||
    window.location.hostname.startsWith("192.168.");

  return (
    <div
      className="w-full h-full bg-[#0a0a0a] relative overflow-hidden group"
      onMouseEnter={() => setShowToolbar(true)}
      onMouseLeave={() => !showClipboardModal && setShowToolbar(false)}
    >
      {/* VNC Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center bg-black"
        style={{ cursor: "none" }} // Hide default cursor, use VNC cursor
      />

      {/* Floating Toolbar */}
      <div
        className={`
          absolute top-4 left-1/2 -translate-x-1/2 
          bg-[#1a1a2e]/90 backdrop-blur-md border border-[#2d2d44]
          rounded-xl shadow-2xl p-2 flex gap-2 transition-all duration-300 z-50
          ${showToolbar || !status === "connected" ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-10"}
        `}
      >
        <button
          onClick={handleFullscreen}
          className="p-2 hover:bg-white/10 rounded-lg text-white tooltip"
          title="Fullscreen"
        >
          {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>

        <div className="w-px bg-white/20 mx-1" />

        <button
          onClick={sendCtrlAltDel}
          className="p-2 hover:bg-white/10 rounded-lg text-white"
          title="Send Ctrl+Alt+Del"
        >
          <Command size={20} />
        </button>

        <button
          onClick={() => setShowClipboardModal(true)}
          className="p-2 hover:bg-white/10 rounded-lg text-white"
          title="Type Text"
        >
          <Keyboard size={20} />
        </button>

        <div className="w-px bg-white/20 mx-1" />

        <button
          onClick={() => window.location.reload()}
          className="p-2 hover:bg-white/10 rounded-lg text-white"
          title="Reload Connection"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Clipboard / Type Text Modal */}
      {showClipboardModal && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-[#1a1a2e] border border-[#2d2d44] p-6 rounded-2xl w-96 shadow-2xl animate-scaleIn">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Keyboard size={20} /> Type Text to VM
            </h3>
            <textarea
              className="w-full bg-[#0a0a0f] border border-[#2d2d44] rounded-xl p-3 text-white focus:outline-none focus:border-accent min-h-[100px]"
              placeholder="Paste text here to type it into the Cloud PC..."
              value={clipboardText}
              onChange={(e) => setClipboardText(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowClipboardModal(false)}
                className="px-4 py-2 text-gray-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={sendText}
                className="px-4 py-2 bg-accent hover:bg-accent/80 text-white rounded-lg font-medium"
              >
                Type it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Overlay */}
      {status !== "connected" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#0a0a0f] to-[#1a1a2e] z-40">
          {status === "error" || (isDevelopment && retryCount > 2) ? (
            <div className="text-center p-8 max-w-lg">
              <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Monitor size={40} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Desktop Not Available
              </h2>

              {isDevelopment ? (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-left mt-4">
                  <p className="text-yellow-400 font-semibold mb-1">
                    ⚠️ Development Mode
                  </p>
                  <p className="text-sm text-gray-400">
                    The visual desktop requires the Docker container.
                    <br />
                    <br />
                    1. <code>docker build -t cloud-pc .</code>
                    <br />
                    2. <code>docker run -p 7860:7860 cloud-pc</code>
                  </p>
                </div>
              ) : (
                <p className="text-gray-400 mb-6">
                  {error || "Connection refused"}
                </p>
              )}

              <button
                onClick={() => window.location.reload()}
                className="mt-6 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
              >
                Reload Viewer
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-white/10 border-t-accent rounded-full animate-spin mx-auto mb-6" />
              <h2 className="text-xl font-semibold text-white">
                Connecting to Cloud PC...
              </h2>
              <p className="text-gray-500 mt-2">establishing secure tunnel</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DesktopViewer;
