import React, { useRef, useEffect } from "react";
import { Terminal as XTerm } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import { WebLinksAddon } from "xterm-addon-web-links";
import "xterm/css/xterm.css";
import useStore from "../store/useStore";
import { api } from "../services/api";

function Terminal() {
  const containerRef = useRef(null);
  const termRef = useRef(null);
  const wsRef = useRef(null);
  const fitAddonRef = useRef(null);
  const setTerminalConnected = useStore((s) => s.setTerminalConnected);
  const activeTab = useStore((s) => s.activeTab);

  useEffect(() => {
    if (!containerRef.current || termRef.current) return;

    const term = new XTerm({
      theme: {
        background: "#0f0f1a",
        foreground: "#e2e8f0",
        cursor: "#7c3aed",
        cursorAccent: "#0f0f1a",
        selectionBackground: "#7c3aed44",
        black: "#1a1a2e",
        red: "#ef4444",
        green: "#22c55e",
        yellow: "#f59e0b",
        blue: "#3b82f6",
        magenta: "#a855f7",
        cyan: "#06b6d4",
        white: "#e2e8f0",
      },
      fontFamily: "JetBrains Mono, Consolas, monospace",
      fontSize: 14,
      cursorBlink: true,
      cursorStyle: "bar",
      scrollback: 5000,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());

    term.open(containerRef.current);
    setTimeout(() => fitAddon.fit(), 100);

    termRef.current = term;
    fitAddonRef.current = fitAddon;

    // WebSocket with auth token
    const wsUrl = api.getWsUrl("/api/ws/terminal");
    console.log("🔌 Connecting terminal...");
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("✅ Terminal connected");
      setTerminalConnected(true);
      ws.send(
        JSON.stringify({
          type: "resize",
          cols: term.cols,
          rows: term.rows,
        }),
      );
    };

    ws.onmessage = (event) => term.write(event.data);

    ws.onclose = () => {
      console.log("❌ Terminal disconnected");
      setTerminalConnected(false);
      term.write(
        "\r\n\x1b[31m⚠ Disconnected. Refresh to reconnect.\x1b[0m\r\n",
      );
    };

    ws.onerror = (err) => console.error("Terminal WS error:", err);

    wsRef.current = ws;

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input", data }));
      }
    });

    term.onResize(({ cols, rows }) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "resize", cols, rows }));
      }
    });

    const handleResize = () => fitAddonRef.current?.fit();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      wsRef.current?.close();
      termRef.current?.dispose();
      termRef.current = null;
    };
  }, [setTerminalConnected]);

  useEffect(() => {
    if (activeTab === "terminal" && fitAddonRef.current) {
      setTimeout(() => fitAddonRef.current.fit(), 100);
    }
  }, [activeTab]);

  return (
    <div className="w-full h-full bg-primary p-2">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}

export default Terminal;
