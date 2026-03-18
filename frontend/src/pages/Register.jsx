import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";
import { User, Mail, Lock, ShieldCheck, ArrowRight, ArrowLeft, CheckCircle2, Eye, EyeOff, LayoutPanelLeft } from "lucide-react";

export default function Register() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "user" });
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/register", formData);
      setStep(2);
    } catch (err) {
      alert(err.response?.data?.message || "Registration Failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/verify-otp", { email: formData.email, otp });
      setStep(3);
    } catch {
      alert("Invalid Code.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full pl-14 pr-6 py-4 rounded-[1.25rem] bg-zinc-50 dark:bg-zinc-900/50 border border-black/10 dark:border-white/10 text-black dark:text-white font-bold text-sm outline-none focus:border-amber-500/50 focus:bg-white dark:focus:bg-zinc-950 transition-all duration-300 shadow-sm";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden bg-white dark:bg-[#080809] py-16">
      <style>{`
        @keyframes glowPulse {
          0%, 100% { opacity: 0.35; transform: scale(0.98); }
          50% { opacity: 0.6; transform: scale(1.02); }
        }
      `}</style>

      {/* ── Morphing ambient blobs ── */}
      <div
        className="absolute top-0 right-0 w-[600px] h-[600px] opacity-[0.2] dark:opacity-[0.14] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, #FBBF24 0%, #F59E0B 35%, transparent 70%)",
          animation: "morphBlob 14s ease-in-out infinite",
          borderRadius: "40% 60% 70% 30% / 50% 70% 30% 60%",
          transform: "translate(20%, -20%)",
          filter: "blur(80px)",
        }}
      />
      <div
        className="absolute bottom-0 left-0 w-[550px] h-[550px] opacity-[0.18] dark:opacity-[0.12] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, #D97706 0%, #F59E0B 40%, transparent 70%)",
          animation: "morphBlob 18s ease-in-out infinite reverse",
          borderRadius: "60% 40% 30% 70% / 60% 30% 70% 40%",
          transform: "translate(-20%, 20%)",
          filter: "blur(70px)",
        }}
      />

      {/* ── Step indicator pills ── */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 flex items-center gap-3 z-20">
        {[1, 2, 3].map((s) => (
          <div key={s} className={`transition-all duration-700 rounded-full h-1.5 ${
            s === step
              ? "w-10 bg-amber-500 shadow-lg shadow-amber-500/50"
              : s < step
              ? "w-3 bg-amber-500/60"
              : "w-3 bg-black/10 dark:bg-white/10"
          }`} />
        ))}
      </div>

      {/* ── Card with spinning border ── */}
      <div className="max-w-[520px] w-full relative z-10 mt-12">
        <div className="group relative p-[2px] rounded-[3rem] overflow-hidden transition-transform duration-500 hover:scale-[1.01] active:scale-[0.99] shadow-2xl">
          {/* Animated conic border */}
          <div
            className="absolute inset-0 rounded-[3rem]"
            style={{
              background: "conic-gradient(from 0deg, transparent 0deg, #F59E0B 40deg, #FCD34D 100deg, #FBBF24 140deg, transparent 180deg)",
              animation: "rotateBorder 3s linear infinite",
              opacity: 0.55,
            }}
          />
          
          {/* Main Card Content */}
          <div className="relative rounded-[2.9rem] bg-white/95 dark:bg-[#111113]/95 backdrop-blur-xl border border-black/05 dark:border-white/05 p-8 sm:p-14 overflow-hidden min-h-[500px] flex flex-col hover:shadow-amber-glow-sm transition-all">
            <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-amber-400/20 blur-3xl animate-[glowPulse_6s_ease-in-out_infinite]" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-amber-600/10 blur-3xl animate-[glowPulse_7s_ease-in-out_infinite]" />
            
            {/* Top high-light line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

            {/* ── STEP 1: Registration Form ── */}
            {step === 1 && (
              <div className="animate-fade-in-up">
                <div className="text-center mb-10">
                  <Link to="/" className="inline-flex items-center gap-2 mb-8 group/logo">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover/logo:scale-110 group-hover/logo:rotate-3 transition-all duration-500 p-3">
                      <img src="/F Logo.png" alt="Fleww" className="w-full h-full object-contain" />
                    </div>
                  </Link>
                  <h2 className="text-4xl font-black tracking-tighter dark:text-white mb-3">JOIN <span className="text-amber-500">FLEWW.</span></h2>
                  <p className="text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest text-[10px] italic">Create your legacy profile</p>
                </div>

                <form onSubmit={handleRegister} className="space-y-5">
                  {/* Name */}
                  <div className="space-y-1.5 translate-y-4 animate-fade-in-up [animation-delay:100ms]">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 ml-2">Full Name</label>
                    <div className="relative group/input">
                      <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within/input:text-amber-500 transition-colors duration-300" />
                      <input
                        type="text" placeholder="Full Name" required
                        className={inputClass}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5 translate-y-4 animate-fade-in-up [animation-delay:200ms]">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 ml-2">Mail</label>
                    <div className="relative group/input">
                      <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within/input:text-amber-500 transition-colors duration-300" />
                      <input
                        type="email" placeholder="email@example.com" required
                        className={inputClass}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5 translate-y-4 animate-fade-in-up [animation-delay:300ms]">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 ml-2">Password</label>
                    <div className="relative group/input">
                      <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within/input:text-amber-500 transition-colors duration-300" />
                      <input
                        type={showPassword ? "text" : "password"} placeholder="••••••••" required
                        className={`${inputClass} pr-14`}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-amber-500 transition-colors duration-300"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Role selector */}
                  <div className="space-y-1.5 translate-y-4 animate-fade-in-up [animation-delay:400ms]">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 ml-2">Destiny</label>
                    <div className="relative group/input">
                      <LayoutPanelLeft className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within/input:text-amber-500 transition-colors duration-300 pointer-events-none" />
                      <select
                        className={`${inputClass} appearance-none cursor-pointer pl-14`}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      >
                        <option value="user" className="dark:bg-zinc-900">Traveler (Exclusive Access)</option>
                        <option value="host" className="dark:bg-zinc-900">Host (Portfolio Manager)</option>
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
                         <ArrowRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 translate-y-4 animate-fade-in-up [animation-delay:500ms]">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-14 bg-black dark:bg-white text-white dark:text-black rounded-[1.25rem] font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 transition-all duration-300 hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white active:scale-95 disabled:opacity-50 shadow-xl hover:shadow-amber-500/25 hover:shadow-amber-glow-sm relative overflow-hidden"
                    >
                      <span className="absolute inset-y-0 left-0 w-1/3 bg-white/20 blur-xl -translate-x-full group-hover:translate-x-[260%] transition-transform duration-700 ease-out" />
                      {loading
                        ? <div className="w-5 h-5 border-2 border-white/20 border-t-white dark:border-black/20 dark:border-t-black rounded-full animate-spin" />
                        : <><span className="font-black uppercase tracking-widest text-xs">register</span><ArrowRight className="w-4 h-4" /></>
                      }
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ── STEP 2: OTP Verification ── */}
            {step === 2 && (
              <div className="animate-fade-in-up flex-1 flex flex-col justify-center">
                <div className="text-center mb-10">
                  <div className="relative w-24 h-24 mx-auto mb-10">
                    <div className="absolute inset-0 bg-amber-500/20 rounded-full animate-ping [animation-duration:3s]" />
                    <div className="relative w-full h-full bg-amber-500/10 dark:bg-amber-500/20 rounded-full flex items-center justify-center text-amber-500 shadow-inner">
                      <ShieldCheck className="w-12 h-12" />
                    </div>
                  </div>
                  <h2 className="text-4xl font-black tracking-tighter dark:text-white mb-4">VERIFY.</h2>
                  <p className="text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest text-[10px]">
                    Transmission sent to <span className="text-amber-500">{formData.email}</span>
                  </p>
                </div>

                <form onSubmit={handleVerify} className="space-y-8">
                  <div className="relative px-2">
                    <input
                      type="text" placeholder="000000" required maxLength="6"
                      className="w-full bg-transparent border-b-4 border-zinc-200 dark:border-zinc-800 text-center text-5xl font-black tracking-[0.4em] outline-none focus:border-amber-500 transition-all duration-500 py-4 dark:text-white uppercase"
                      onChange={(e) => setOtp(e.target.value)}
                    />
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500/30 to-transparent blur-sm opacity-0 focus-within:opacity-100 transition-opacity duration-500" />
                  </div>

                  <button
                    disabled={loading}
                  className="w-full h-14 bg-black dark:bg-white text-white dark:text-black rounded-[1.25rem] font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 transition-all duration-300 hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white active:scale-95 disabled:opacity-50 shadow-xl hover:shadow-amber-glow-sm relative overflow-hidden"
                >
                  <span className="absolute inset-y-0 left-0 w-1/3 bg-white/20 blur-xl -translate-x-full group-hover:translate-x-[260%] transition-transform duration-700 ease-out" />
                    {loading
                      ? <div className="w-5 h-5 border-2 border-white/20 border-t-white dark:border-black/20 dark:border-t-black rounded-full animate-spin" />
                      : "Confirm Protocol"
                    }
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-full text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 hover:text-amber-500 transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Core
                  </button>
                </form>
              </div>
            )}

            {/* ── STEP 3: Success ── */}
            {step === 3 && (
              <div className="text-center py-10 animate-fade-in-up flex-1 flex flex-col justify-center">
                <div className="relative w-28 h-28 mx-auto mb-12">
                  <div className="absolute inset-0 bg-emerald-500/10 rounded-full animate-ping" />
                  <div className="relative w-full h-full bg-emerald-500/15 rounded-full flex items-center justify-center text-emerald-500 shadow-2xl shadow-emerald-500/20">
                    <CheckCircle2 className="w-14 h-14" />
                  </div>
                </div>
                <h2 className="text-4xl font-black tracking-tighter dark:text-white mb-4">
                  GRANTED<span className="text-emerald-500">.</span>
                </h2>
                <p className="text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest text-[10px] italic mb-12">
                  Access to the collection is now active.
                </p>
                <button
                  onClick={() => navigate("/login")}
                  className="w-full h-14 bg-black dark:bg-white text-white dark:text-black rounded-[1.25rem] font-black uppercase tracking-[0.2em] text-xs transition-all duration-300 hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white shadow-xl shadow-amber-500/10 hover:shadow-amber-glow-sm relative overflow-hidden"
                >
                  <span className="absolute inset-y-0 left-0 w-1/3 bg-white/20 blur-xl -translate-x-full group-hover:translate-x-[260%] transition-transform duration-700 ease-out" />
                  Enter Portal
                </button>
              </div>
            )}

            {/* Footer link */}
            {step !== 3 && (
              <div className="mt-auto pt-10 border-t border-black/05 dark:border-white/05 text-center translate-y-4 animate-fade-in-up [animation-delay:600ms]">
                <p className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                  Already Registered on Fleww. ?{" "}
                  <Link
                    to="/login"
                    className="text-amber-500 hover:text-amber-400 transition-colors duration-300 underline underline-offset-4"
                  >
                    Login
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
