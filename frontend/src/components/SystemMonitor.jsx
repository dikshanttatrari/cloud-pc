import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Cpu,
  MemoryStick,
  HardDrive,
  Network,
  Activity,
  ChevronRight,
  ChevronDown,
  Cloud,
  Server,
  Clock,
  Zap,
  Thermometer,
  Gauge,
  RefreshCw,
  Info,
  X,
  Maximize2,
  Minus,
} from "lucide-react";
import useStore from "../store/useStore";
import { api } from "../services/api";

// ======================
// MINI GRAPH COMPONENT
// ======================
function MiniGraph({
  data = [],
  color = "#0078d4",
  height = 60,
  showGrid = true,
  animated = true,
}) {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 300, height });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Resize observer for responsive width
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({ width: width * 2, height: height * 2 }); // 2x for retina
      }
    });

    resizeObserver.observe(canvas.parentElement);
    return () => resizeObserver.disconnect();
  }, [height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const { width, height: h } = dimensions;

    // Clear
    ctx.clearRect(0, 0, width, h);

    // Background
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, width, h);

    // Grid
    if (showGrid) {
      ctx.strokeStyle = "#1a1a1a";
      ctx.lineWidth = 1;

      // Horizontal lines
      for (let i = 1; i < 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Vertical lines
      for (let i = 1; i < 12; i++) {
        const x = (width / 12) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }

    // Draw graph
    if (data.length > 1) {
      const step = width / (data.length - 1);

      // Gradient fill
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, color + "60");
      gradient.addColorStop(1, color + "05");

      // Fill area
      ctx.beginPath();
      ctx.moveTo(0, h);
      data.forEach((value, i) => {
        const x = i * step;
        const y = h - (Math.min(value, 100) / 100) * h;
        ctx.lineTo(x, y);
      });
      ctx.lineTo(width, h);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // Line
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      data.forEach((value, i) => {
        const x = i * step;
        const y = h - (Math.min(value, 100) / 100) * h;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Glow effect
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }, [data, color, dimensions, showGrid]);

  return (
    <div className="w-full relative" style={{ height }}>
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full rounded"
        style={{ imageRendering: "crisp-edges" }}
      />
    </div>
  );
}

// ======================
// CIRCULAR GAUGE
// ======================
function CircularGauge({
  value = 0,
  size = 80,
  color = "#0078d4",
  label = "",
}) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1a1a1a"
          strokeWidth="6"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500 ease-out"
          style={{
            filter: `drop-shadow(0 0 6px ${color}80)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold tabular-nums">
          {value.toFixed(0)}%
        </span>
        {label && (
          <span className="text-[10px] text-gray-500 mt-0.5">{label}</span>
        )}
      </div>
    </div>
  );
}

// ======================
// STAT CARD
// ======================
function StatCard({
  icon: Icon,
  title,
  value,
  subValue,
  color = "#0078d4",
  children,
  onClick,
  active = false,
}) {
  return (
    <div
      onClick={onClick}
      className={`
        bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] 
        border rounded-xl p-4 transition-all duration-200
        ${onClick ? "cursor-pointer hover:scale-[1.02]" : ""}
        ${
          active
            ? `border-[${color}] shadow-lg`
            : "border-[#2a2a2a] hover:border-[#3a3a3a]"
        }
      `}
      style={
        active ? { borderColor: color, boxShadow: `0 0 20px ${color}20` } : {}
      }
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="p-2 rounded-lg"
            style={{ backgroundColor: color + "20" }}
          >
            <Icon size={18} style={{ color }} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
            {subValue && <p className="text-xs text-gray-500">{subValue}</p>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-light tabular-nums text-white">
            {value}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

// ======================
// PROCESS ROW
// ======================
function ProcessRow({ process, isExpanded, onToggle }) {
  return (
    <div className="border-b border-[#2a2a2a] last:border-b-0">
      <div
        className="grid grid-cols-12 gap-2 p-3 hover:bg-[#1a1a1a] cursor-pointer items-center text-sm"
        onClick={onToggle}
      >
        <div className="col-span-5 flex items-center gap-2">
          <ChevronRight
            size={14}
            className={`text-gray-600 transition-transform ${isExpanded ? "rotate-90" : ""}`}
          />
          <span className="truncate">{process.command || process.name}</span>
        </div>
        <div className="col-span-2 text-right font-mono tabular-nums">
          <span className={parseFloat(process.cpu) > 50 ? "text-red-400" : ""}>
            {parseFloat(process.cpu || 0).toFixed(1)}%
          </span>
        </div>
        <div className="col-span-2 text-right font-mono tabular-nums">
          {process.mem || "0"} MB
        </div>
        <div className="col-span-2 text-right font-mono tabular-nums text-gray-400">
          {process.pid}
        </div>
        <div className="col-span-1 text-right text-gray-500 text-xs">
          {process.user?.substring(0, 8) || "system"}
        </div>
      </div>

      {isExpanded && (
        <div className="bg-[#0a0a0a] px-8 py-3 text-xs text-gray-400 grid grid-cols-2 gap-4">
          <div>
            <span className="text-gray-600">PID: </span>
            <span className="font-mono">{process.pid}</span>
          </div>
          <div>
            <span className="text-gray-600">User: </span>
            <span className="font-mono">{process.user || "system"}</span>
          </div>
          <div className="col-span-2">
            <span className="text-gray-600">Command: </span>
            <span className="font-mono break-all">{process.command}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ======================
// MAIN COMPONENT
// ======================
function SystemMonitor() {
  const stats = useStore((s) => s.systemStats);
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedMetric, setSelectedMetric] = useState("cpu");
  const [cpuHistory, setCpuHistory] = useState(Array(60).fill(0));
  const [memHistory, setMemHistory] = useState(Array(60).fill(0));
  const [diskHistory, setDiskHistory] = useState(Array(60).fill(0));
  const [processes, setProcesses] = useState([]);
  const [expandedProcess, setExpandedProcess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const ramPercent =
    stats.ramTotal > 0 ? (stats.ramUsed / stats.ramTotal) * 100 : 0;
  const ramUsedGB = (stats.ramUsed / 1024).toFixed(1);
  const ramTotalGB = (stats.ramTotal / 1024).toFixed(1);
  const ramFreeGB = ((stats.ramTotal - stats.ramUsed) / 1024).toFixed(1);

  // Update history
  useEffect(() => {
    const interval = setInterval(() => {
      setCpuHistory((prev) => [...prev.slice(1), stats.cpu || 0]);
      setMemHistory((prev) => [...prev.slice(1), ramPercent]);
      setDiskHistory((prev) => [...prev.slice(1), stats.diskPercent || 0]);
      setLastUpdate(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [stats.cpu, ramPercent, stats.diskPercent]);

  // Fetch processes
  const fetchProcesses = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getProcesses();
      setProcesses(data.processes || []);
    } catch (err) {
      console.error("Failed to fetch processes:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "processes") {
      fetchProcesses();
      const interval = setInterval(fetchProcesses, 5000);
      return () => clearInterval(interval);
    }
  }, [activeTab, fetchProcesses]);

  // Get color based on value
  const getStatusColor = (value, thresholds = { warning: 70, danger: 90 }) => {
    if (value >= thresholds.danger) return "#ef4444";
    if (value >= thresholds.warning) return "#f59e0b";
    return "#22c55e";
  };

  // Get graph data based on selected metric
  const getGraphData = () => {
    switch (selectedMetric) {
      case "cpu":
        return { data: cpuHistory, color: "#3b82f6", value: stats.cpu || 0 };
      case "memory":
        return { data: memHistory, color: "#a855f7", value: ramPercent };
      case "disk":
        return {
          data: diskHistory,
          color: "#22c55e",
          value: stats.diskPercent || 0,
        };
      default:
        return { data: cpuHistory, color: "#3b82f6", value: stats.cpu || 0 };
    }
  };

  const graphConfig = getGraphData();

  return (
    <div className="h-full flex flex-col bg-[#0a0a0a] text-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1a1a1a] to-[#0f0f0f] border-b border-[#2a2a2a] px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Activity size={20} className="text-blue-400" />
            </div>
            <div>
              <h1 className="text-base font-semibold">System Monitor</h1>
              <p className="text-xs text-gray-500">
                {stats.hostname || "Cloud PC"} • {stats.platform || "linux"} •{" "}
                {stats.arch || "x64"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick stats */}
            <div className="hidden md:flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: getStatusColor(stats.cpu || 0) }}
                />
                <span className="text-gray-400">CPU</span>
                <span className="font-mono tabular-nums">
                  {(stats.cpu || 0).toFixed(0)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: getStatusColor(ramPercent) }}
                />
                <span className="text-gray-400">RAM</span>
                <span className="font-mono tabular-nums">
                  {ramPercent.toFixed(0)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-gray-500" />
                <span className="text-gray-400">{stats.uptime || "0h 0m"}</span>
              </div>
            </div>

            {/* Last update */}
            <div className="text-xs text-gray-600 hidden lg:block">
              Updated: {lastUpdate.toLocaleTimeString()}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4 -mb-3">
          {[
            { id: "overview", label: "Overview", icon: Gauge },
            { id: "performance", label: "Performance", icon: Activity },
            { id: "processes", label: "Processes", icon: Server },
            { id: "storage", label: "Storage", icon: HardDrive },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`
                flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-all
                ${
                  activeTab === id
                    ? "bg-[#1a1a1a] text-white border-t border-x border-[#2a2a2a]"
                    : "text-gray-500 hover:text-gray-300 hover:bg-[#151515]"
                }
              `}
            >
              <Icon size={14} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto bg-[#0f0f0f]">
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="p-4 md:p-6 space-y-6">
            {/* Circular Gauges Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#1a1a1a] rounded-xl p-4 flex flex-col items-center border border-[#2a2a2a]">
                <CircularGauge
                  value={stats.cpu || 0}
                  color="#3b82f6"
                  label="CPU"
                />
                <p className="text-xs text-gray-500 mt-2">Utilization</p>
              </div>

              <div className="bg-[#1a1a1a] rounded-xl p-4 flex flex-col items-center border border-[#2a2a2a]">
                <CircularGauge value={ramPercent} color="#a855f7" label="RAM" />
                <p className="text-xs text-gray-500 mt-2">
                  {ramUsedGB}/{ramTotalGB} GB
                </p>
              </div>

              <div className="bg-[#1a1a1a] rounded-xl p-4 flex flex-col items-center border border-[#2a2a2a]">
                <CircularGauge
                  value={stats.diskPercent || 0}
                  color="#22c55e"
                  label="Disk"
                />
                <p className="text-xs text-gray-500 mt-2">
                  {stats.diskUsed || "0"}/{stats.diskTotal || "0"}
                </p>
              </div>

              <div className="bg-[#1a1a1a] rounded-xl p-4 flex flex-col items-center border border-[#2a2a2a]">
                <CircularGauge value={25} color="#06b6d4" label="Net" />
                <p className="text-xs text-gray-500 mt-2">12.4 Mbps</p>
              </div>
            </div>

            {/* System Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Server size={14} className="text-blue-400" />
                  System
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Hostname</span>
                    <span className="font-mono">
                      {stats.hostname || "cloud-pc"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Platform</span>
                    <span className="font-mono">
                      {stats.platform || "linux"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Architecture</span>
                    <span className="font-mono">{stats.arch || "x64"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Uptime</span>
                    <span className="font-mono text-green-400">
                      {stats.uptime || "0h 0m"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <MemoryStick size={14} className="text-purple-400" />
                  Memory Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total</span>
                    <span className="font-mono">{ramTotalGB} GB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Used</span>
                    <span className="font-mono text-purple-400">
                      {ramUsedGB} GB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Free</span>
                    <span className="font-mono text-green-400">
                      {ramFreeGB} GB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Usage</span>
                    <span className="font-mono">{ramPercent.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              {/* Telegram Storage */}
              {stats.telegramStorage && (
                <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Cloud size={14} className="text-cyan-400" />
                    Cloud Storage
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Provider</span>
                      <span className="font-mono text-cyan-400">Telegram</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Files</span>
                      <span className="font-mono">
                        {stats.telegramStorage.totalFiles}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Used</span>
                      <span className="font-mono">
                        {stats.telegramStorage.totalSizeFormatted}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Limit</span>
                      <span className="font-mono text-green-400">
                        Unlimited ♾️
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Combined Graph */}
            <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">Real-time Monitoring</h3>
                <div className="flex gap-2">
                  {[
                    { id: "cpu", label: "CPU", color: "#3b82f6" },
                    { id: "memory", label: "Memory", color: "#a855f7" },
                    { id: "disk", label: "Disk", color: "#22c55e" },
                  ].map(({ id, label, color }) => (
                    <button
                      key={id}
                      onClick={() => setSelectedMetric(id)}
                      className={`
                        px-3 py-1 text-xs rounded-full transition-all
                        ${
                          selectedMetric === id
                            ? "text-white"
                            : "text-gray-500 hover:text-gray-300"
                        }
                      `}
                      style={
                        selectedMetric === id
                          ? { backgroundColor: color + "30", color }
                          : {}
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <MiniGraph
                    data={graphConfig.data}
                    color={graphConfig.color}
                    height={120}
                  />
                </div>
                <div className="text-right pb-2">
                  <div
                    className="text-4xl font-light tabular-nums"
                    style={{ color: graphConfig.color }}
                  >
                    {graphConfig.value.toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-500 capitalize">
                    {selectedMetric}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === "performance" && (
          <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* CPU Card */}
            <StatCard
              icon={Cpu}
              title="CPU"
              value={`${(stats.cpu || 0).toFixed(0)}%`}
              subValue="Utilization"
              color="#3b82f6"
              active={selectedMetric === "cpu"}
              onClick={() => setSelectedMetric("cpu")}
            >
              <MiniGraph data={cpuHistory} color="#3b82f6" height={80} />
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Speed</span>
                  <span className="font-mono">2.40 GHz</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Cores</span>
                  <span className="font-mono">2</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Processes</span>
                  <span className="font-mono">{processes.length || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Uptime</span>
                  <span className="font-mono">{stats.uptime || "0h"}</span>
                </div>
              </div>
            </StatCard>

            {/* Memory Card */}
            <StatCard
              icon={MemoryStick}
              title="Memory"
              value={`${ramUsedGB} GB`}
              subValue={`${ramPercent.toFixed(0)}% of ${ramTotalGB} GB`}
              color="#a855f7"
              active={selectedMetric === "memory"}
              onClick={() => setSelectedMetric("memory")}
            >
              <MiniGraph data={memHistory} color="#a855f7" height={80} />
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">In use</span>
                  <span className="font-mono text-purple-400">
                    {ramUsedGB} GB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Available</span>
                  <span className="font-mono text-green-400">
                    {ramFreeGB} GB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Committed</span>
                  <span className="font-mono">
                    {(parseFloat(ramUsedGB) * 1.2).toFixed(1)} GB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Cached</span>
                  <span className="font-mono">1.2 GB</span>
                </div>
              </div>
            </StatCard>

            {/* Disk Card */}
            <StatCard
              icon={HardDrive}
              title="Disk"
              value={`${stats.diskPercent || 0}%`}
              subValue={`${stats.diskUsed || "0"} / ${stats.diskTotal || "0"}`}
              color="#22c55e"
              active={selectedMetric === "disk"}
              onClick={() => setSelectedMetric("disk")}
            >
              <MiniGraph data={diskHistory} color="#22c55e" height={80} />
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Capacity</span>
                  <span className="font-mono">{stats.diskTotal || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Used</span>
                  <span className="font-mono text-green-400">
                    {stats.diskUsed || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Read</span>
                  <span className="font-mono">1.2 MB/s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Write</span>
                  <span className="font-mono">0.8 MB/s</span>
                </div>
              </div>
            </StatCard>

            {/* Network Card */}
            <StatCard
              icon={Network}
              title="Network"
              value="12.4 Mbps"
              subValue="Ethernet"
              color="#06b6d4"
            >
              <MiniGraph
                data={Array(60).fill(25)}
                color="#06b6d4"
                height={80}
              />
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Send</span>
                  <span className="font-mono">0.8 Mbps</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Receive</span>
                  <span className="font-mono text-cyan-400">12.4 Mbps</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">IPv4</span>
                  <span className="font-mono text-xs">192.168.1.42</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Link</span>
                  <span className="font-mono">1 Gbps</span>
                </div>
              </div>
            </StatCard>
          </div>
        )}

        {/* Processes Tab */}
        {activeTab === "processes" && (
          <div className="p-4 md:p-6">
            <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a2a]">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Server size={14} className="text-blue-400" />
                  Running Processes
                  <span className="text-gray-500 font-normal">
                    ({processes.length})
                  </span>
                </h3>
                <button
                  onClick={fetchProcesses}
                  disabled={loading}
                  className="p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors"
                >
                  <RefreshCw
                    size={14}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
              </div>

              {/* Table Header */}
              <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-[#0f0f0f] text-xs font-semibold text-gray-500 border-b border-[#2a2a2a]">
                <div className="col-span-5">Name</div>
                <div className="col-span-2 text-right">CPU</div>
                <div className="col-span-2 text-right">Memory</div>
                <div className="col-span-2 text-right">PID</div>
                <div className="col-span-1 text-right">User</div>
              </div>

              {/* Process List */}
              <div className="max-h-[400px] overflow-auto">
                {loading && processes.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw
                      size={24}
                      className="animate-spin text-gray-500"
                    />
                  </div>
                ) : processes.length > 0 ? (
                  processes.map((proc, i) => (
                    <ProcessRow
                      key={`${proc.pid}-${i}`}
                      process={proc}
                      isExpanded={expandedProcess === i}
                      onToggle={() =>
                        setExpandedProcess(expandedProcess === i ? null : i)
                      }
                    />
                  ))
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    No processes found
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Storage Tab */}
        {activeTab === "storage" && (
          <div className="p-4 md:p-6 space-y-4">
            {/* Local Storage */}
            <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <HardDrive size={18} className="text-green-400" />
                  <h3 className="text-sm font-semibold">Local Disk</h3>
                </div>
                <span className="text-sm text-gray-500">
                  {stats.diskUsed || "0"} / {stats.diskTotal || "0"}
                </span>
              </div>

              <div className="w-full h-4 bg-[#0a0a0a] rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${stats.diskPercent || 0}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-gray-500">
                <span>{stats.diskPercent || 0}% used</span>
                <span>{100 - (stats.diskPercent || 0)}% free</span>
              </div>
            </div>

            {/* Telegram Storage */}
            {stats.telegramStorage ? (
              <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Cloud size={18} className="text-cyan-400" />
                    <h3 className="text-sm font-semibold">
                      Telegram Cloud Storage
                    </h3>
                  </div>
                  <span className="text-sm text-green-400 flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    Connected
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-[#0f0f0f] rounded-lg p-4 text-center">
                    <div className="text-2xl font-light text-cyan-400">
                      {stats.telegramStorage.totalFiles}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Files</div>
                  </div>
                  <div className="bg-[#0f0f0f] rounded-lg p-4 text-center">
                    <div className="text-2xl font-light text-purple-400">
                      {stats.telegramStorage.totalFolders || 0}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Folders</div>
                  </div>
                  <div className="bg-[#0f0f0f] rounded-lg p-4 text-center">
                    <div className="text-2xl font-light text-blue-400">
                      {stats.telegramStorage.totalSizeFormatted}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Used</div>
                  </div>
                  <div className="bg-[#0f0f0f] rounded-lg p-4 text-center">
                    <div className="text-2xl font-light text-green-400">♾️</div>
                    <div className="text-xs text-gray-500 mt-1">Limit</div>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-[#0f0f0f] rounded-lg">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Info size={12} />
                    <span>
                      Files are stored in Telegram with 2GB per file limit.
                      Total storage is unlimited! 🎉
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#1a1a1a] rounded-xl p-6 border border-[#2a2a2a] text-center">
                <Cloud size={48} className="text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  Telegram Storage Not Connected
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Configure Telegram API credentials to enable unlimited cloud
                  storage.
                </p>
                <div className="text-xs text-gray-600 bg-[#0f0f0f] rounded-lg p-3 font-mono">
                  Set TELEGRAM_API_ID, TELEGRAM_SESSION in .env
                </div>
              </div>
            )}

            {/* Storage Tips */}
            <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-4 border border-blue-500/20">
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <Zap size={14} className="text-yellow-400" />
                Storage Tips
              </h3>
              <ul className="text-xs text-gray-400 space-y-1">
                <li>
                  • Max file size: 2GB per file (4GB with Telegram Premium)
                </li>
                <li>• Folders are created as Telegram Forum Topics</li>
                <li>• Images include automatic thumbnails and previews</li>
                <li>• Files persist even when container restarts</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="bg-[#1a1a1a] border-t border-[#2a2a2a] px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-4 text-gray-500">
          <span className="flex items-center gap-1">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: getStatusColor(stats.cpu || 0) }}
            />
            CPU: {(stats.cpu || 0).toFixed(0)}%
          </span>
          <span className="hidden sm:inline flex items-center gap-1">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: getStatusColor(ramPercent) }}
            />
            RAM: {ramUsedGB} GB
          </span>
          <span className="hidden md:inline">
            Disk: {stats.diskPercent || 0}%
          </span>
        </div>
        <div className="flex items-center gap-3 text-gray-600">
          <span className="hidden sm:inline">{stats.platform || "linux"}</span>
          <span className="hidden md:inline">{stats.nodeVersion || ""}</span>
          <span className="font-mono">{new Date().toLocaleTimeString()}</span>
        </div>
      </div>
    </div>
  );
}

export default SystemMonitor;
