import React, { useState } from "react";
import { Lock, Eye, EyeOff, Monitor, AlertCircle } from "lucide-react";
import useStore from "../store/useStore";
import { api } from "../services/api";

function LoginScreen() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setIsAuthenticated = useStore((s) => s.setIsAuthenticated);
  const setToken = useStore((s) => s.setToken);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await api.login(password);

      if (result.success) {
        setToken(result.token);
        setIsAuthenticated(true);
      } else {
        setError(result.error || "Wrong password");
        setPassword("");
      }
    } catch (err) {
      setError("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-primary flex items-center justify-center">
      {/* Background animation */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute w-96 h-96 bg-accent/5 rounded-full -top-48 -left-48 animate-pulse" />
        <div className="absolute w-96 h-96 bg-purple-500/5 rounded-full -bottom-48 -right-48 animate-pulse" />
      </div>

      <div className="relative z-10 w-full max-w-md px-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-accent/20 rounded-2xl mb-4">
            <Monitor size={40} className="text-accent" />
          </div>
          <h1 className="text-3xl font-bold text-white">Cloud PC</h1>
          <p className="text-gray-400 mt-2">
            Enter password to access your virtual machine
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="relative">
            <Lock
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full pl-10 pr-12 py-3 bg-secondary border border-surface rounded-xl
                         text-white placeholder-gray-500 focus:outline-none focus:border-accent
                         transition-colors"
              autoFocus
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-3 bg-accent hover:bg-accent-hover rounded-xl font-semibold
                       transition-all disabled:opacity-50 disabled:cursor-not-allowed
                       flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                <Lock size={18} />
                Unlock
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-gray-600 text-xs mt-8">
          🔒 Secured with JWT Authentication
        </p>
      </div>
    </div>
  );
}

export default LoginScreen;
