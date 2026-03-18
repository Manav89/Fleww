import { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../api";
import { LogIn, Mail, Lock, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      login(res.data.user, res.data.token);
      navigate("/");
    } catch (err) {
      const message = err.response?.data?.message || "Invalid credentials.";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden bg-white dark:bg-[#080809]">
      <style>{`
        @keyframes glowPulse {
          0%, 100% { opacity: 0.35; transform: scale(0.98); }
          50% { opacity: 0.6; transform: scale(1.02); }
        }
      `}</style>

      {/* ── Morphing ambient blobs ── */}
      <div
        className="absolute top-0 left-0 w-[600px] h-[600px] opacity-[0.2] dark:opacity-[0.15] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, #F59E0B 0%, #FBBF24 30%, transparent 70%)",
          animation: "morphBlob 12s ease-in-out infinite",
          borderRadius: "60% 40% 30% 70% / 60% 30% 70% 40%",
          transform: "translate(-20%, -20%)",
          filter: "blur(80px)",
        }}
      />
      <div
        className="absolute bottom-0 right-0 w-[500px] h-[500px] opacity-[0.16] dark:opacity-[0.12] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, #D97706 0%, #F59E0B 40%, transparent 70%)",
          animation: "morphBlob 15s ease-in-out infinite reverse",
          borderRadius: "40% 60% 70% 30% / 50% 70% 30% 60%",
          transform: "translate(20%, 20%)",
          filter: "blur(70px)",
        }}
      />
      
      {/* ── Card with spinning gold border ── */}
      <div className="max-w-[520px] w-full relative z-10 py-10">
        <div className="group relative p-[2px] rounded-[3rem] overflow-hidden transition-transform duration-500 hover:scale-[1.01] active:scale-[0.99] shadow-2xl">
          {/* Animated conic border */}
          <div
            className="absolute inset-0 rounded-[3rem]"
            style={{
              background: "conic-gradient(from 0deg, transparent 0deg, #F59E0B 40deg, #FCD34D 100deg, #FBBF24 140deg, transparent 180deg)",
              animation: "rotateBorder 3s linear infinite",
              opacity: 0.6,
            }}
          />
          
          {/* Main Card Content */}
          <div className="relative rounded-[2.9rem] bg-white/95 dark:bg-[#111113]/95 backdrop-blur-xl border border-black/05 dark:border-white/05 p-8 sm:p-14 overflow-hidden hover:shadow-amber-glow-sm transition-all">
            <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-amber-400/20 blur-3xl animate-[glowPulse_6s_ease-in-out_infinite]" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-amber-600/10 blur-3xl animate-[glowPulse_7s_ease-in-out_infinite]" />
            
            {/* Top high-light line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

            <div className="text-center mb-12 animate-fade-in-up">
              <Link to="/" className="inline-flex items-center gap-2 mb-8 group/logo">
                <div className="w-16 h-16 rounded-[1.5rem] bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover/logo:scale-110 group-hover/logo:rotate-3 transition-all duration-500 p-3">
                  <img src="/F Logo.png" alt="Fleww" className="w-full h-full object-contain" />
                </div>
              </Link>
              <h2 className="text-4xl font-black tracking-tighter dark:text-white mb-3">
                WELCOME <span className="text-amber-500">BACK.</span>
              </h2>
              <p className="text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest text-[10px] italic">
                Secure portal for exclusive stays
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              {/* Email Input */}
              <div className="space-y-2 translate-y-4 animate-fade-in-up [animation-delay:100ms]">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 ml-2">
                  Mail
                </label>
                <div className="relative group/input">
                  <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within/input:text-amber-500 transition-colors duration-300" />
                  <input
                    type="email"
                    placeholder="email@example.com"
                    required
                    className="w-full pl-14 pr-6 py-4 rounded-[1.25rem] bg-zinc-50 dark:bg-zinc-900/50 border border-black/10 dark:border-white/10 text-black dark:text-white font-bold text-sm outline-none focus:border-amber-500/50 focus:bg-white dark:focus:bg-zinc-950 transition-all duration-300 shadow-sm focus:shadow-amber-glow-sm"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2 translate-y-4 animate-fade-in-up [animation-delay:200ms]">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 ml-2">
                  Password
                </label>
                <div className="relative group/input">
                  <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within/input:text-amber-500 transition-colors duration-300" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    required
                    className="w-full pl-14 pr-14 py-4 rounded-[1.25rem] bg-zinc-50 dark:bg-zinc-900/50 border border-black/10 dark:border-white/10 text-black dark:text-white font-bold text-sm outline-none focus:border-amber-500/50 focus:bg-white dark:focus:bg-zinc-950 transition-all duration-300 shadow-sm focus:shadow-amber-glow-sm"
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-amber-500 transition-colors duration-300"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-2 translate-y-4 animate-fade-in-up [animation-delay:300ms]">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 bg-black dark:bg-white text-white dark:text-black rounded-[1.25rem] font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 transition-all duration-300 hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white active:scale-95 disabled:opacity-50 shadow-xl hover:shadow-amber-500/25 hover:shadow-amber-glow-sm relative overflow-hidden"
                >
                  <span className="absolute inset-y-0 left-0 w-1/3 bg-white/20 blur-xl -translate-x-full group-hover:translate-x-[260%] transition-transform duration-700 ease-out" />
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/20 border-t-white dark:border-black/20 dark:border-t-black rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Login</span>
                      <LogIn className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Subtle bottom info */}
            <div className="mt-12 pt-8 border-t border-black/05 dark:border-white/05 text-center translate-y-4 animate-fade-in-up [animation-delay:400ms]">
              <p className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                New To Fleww. ?{" "}
                <Link
                  to="/register"
                  className="text-amber-500 hover:text-amber-400 transition-colors duration-300 underline underline-offset-4"
                >
                  Register
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
