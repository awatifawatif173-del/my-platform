import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        login(data.token);
        navigate("/dashboard");
      } else {
        setError(data.error || "Login failed");
      }
    } catch (err) {
      setError("An error occurred during login");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-dark-elevated border border-dark-border rounded-3xl p-10 w-full max-w-md shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/20 via-primary to-primary/20"></div>

        <img
          src="/logos/dash.png"
          alt="DASH.MA"
          className="h-12 mx-auto mb-10"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "https://picsum.photos/seed/dash/100/40";
          }}
        />

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm p-4 rounded-xl mb-6 text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="text-white text-sm font-semibold mb-2 block">
              Email
            </label>
            <input
              type="email"
              className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-all"
              placeholder="admin@dash.ma"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-white text-sm font-semibold mb-2 block">
              Password
            </label>
            <input
              type="password"
              className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-black font-bold py-4 rounded-full hover:bg-primary-hover hover:scale-[1.02] transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-[0_0_20px_rgba(181,254,83,0.2)]"
          >
            {isLoading ? "Authenticating..." : "Login to Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}
