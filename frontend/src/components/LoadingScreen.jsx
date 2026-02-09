import React, { useState, useEffect } from "react";

const bootMessages = [
  "Initializing kernel...",
  "Loading modules...",
  "Mounting filesystem...",
  "Starting display server...",
  "Loading desktop environment...",
  "Connecting to VNC...",
  "Almost ready...",
  "Welcome to Cloud PC! ☁️",
];

function LoadingScreen() {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setMsgIndex((prev) => (prev < bootMessages.length - 1 ? prev + 1 : prev));
    }, 250);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 bg-primary flex flex-col items-center justify-center z-50">
      {/* Logo */}
      <div className="text-6xl mb-8 animate-bounce">🖥️</div>
      <h1 className="text-3xl font-bold mb-2 text-white">Cloud PC</h1>
      <p className="text-gray-400 mb-8">Booting up your virtual machine...</p>

      {/* Spinner */}
      <div className="w-12 h-12 border-4 border-surface border-t-accent rounded-full animate-spin mb-8" />

      {/* Boot messages */}
      <div className="font-mono text-sm text-green-400 w-96 h-48 bg-black/50 rounded-lg p-4 overflow-hidden">
        {bootMessages.slice(0, msgIndex + 1).map((msg, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-accent">{">"}</span>
            <span>{msg}</span>
          </div>
        ))}
        <span className="animate-pulse">█</span>
      </div>
    </div>
  );
}

export default LoadingScreen;
