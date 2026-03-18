import { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import api from "../api";
import { CheckCircle, ArrowRight, Home, ShieldCheck } from "lucide-react";

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    const verifySession = async () => {
      if (!sessionId) return;
      try {
        await api.post("/bookings/verify-session", { sessionId });
      } catch (error) {
        console.error("Session verification fallback failed:", error);
      }
    };
    verifySession();
  }, [sessionId]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      <div className="premium-card p-10 sm:p-14 max-w-xl w-full text-center border-none ring-1 ring-black/5 dark:ring-white/5 animate-fade-in hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <div className="relative mb-10 inline-block">
           <div className="w-24 h-24 bg-emerald-500/10 text-emerald-500 rounded-[2rem] flex items-center justify-center mx-auto animate-bounce [animation-duration:2s]">
             <CheckCircle className="w-12 h-12" />
           </div>
           <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-white dark:bg-neutral-800 rounded-2xl shadow-xl flex items-center justify-center text-primary border border-black/5 dark:border-white/5">
              <ShieldCheck className="w-5 h-5" />
           </div>
        </div>
        
        <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter mb-4 text-neutral-900 dark:text-white leading-none">
          MISSION <span className="text-emerald-500">SECURED.</span>
        </h1>
        <p className="text-neutral-500 font-medium italic mb-8 max-w-xs mx-auto">
          Your credentials have been verified and the asset is officially reserved. Check your comms for the receipt.
        </p>

        {sessionId && (
          <div className="mb-10 p-4 bg-neutral-50 dark:bg-neutral-800 rounded-2xl border border-black/5 dark:border-white/5">
             <p className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-1">Transaction Identity</p>
             <p className="text-[10px] font-bold text-neutral-600 dark:text-neutral-300 font-mono break-all">{sessionId}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => navigate("/my-bookings")}
            className="group py-5 bg-primary text-white rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30"
          >
            Mission Intelligence <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => navigate("/")}
            className="py-5 bg-neutral-50 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-all flex items-center justify-center gap-2 hover:shadow-amber-glow-sm hover:ring-amber-400/30"
          >
            <Home className="w-4 h-4" /> Return to Base
          </button>
        </div>
      </div>
    </div>
  );
}
