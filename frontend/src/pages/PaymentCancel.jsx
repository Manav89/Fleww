import { useNavigate } from "react-router-dom";
import { XCircle, RefreshCw, Home, ShieldAlert } from "lucide-react";

export default function PaymentCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      <div className="premium-card p-10 sm:p-14 max-w-xl w-full text-center border-none ring-1 ring-black/5 dark:ring-white/5 animate-fade-in shadow-2xl shadow-amber-500/5 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <div className="relative mb-10 inline-block">
           <div className="w-24 h-24 bg-amber-500/10 text-amber-500 rounded-[2rem] flex items-center justify-center mx-auto">
             <XCircle className="w-12 h-12" />
           </div>
           <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-white dark:bg-neutral-800 rounded-2xl shadow-xl flex items-center justify-center text-amber-500 border border-black/5 dark:border-white/5">
              <ShieldAlert className="w-5 h-5" />
           </div>
        </div>
        
        <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter mb-4 text-neutral-900 dark:text-white leading-none">
          MISSION <span className="text-amber-500">ABORTED.</span>
        </h1>
        <p className="text-neutral-500 font-medium italic mb-10 max-w-xs mx-auto">
          The transaction sequence was interrupted. No assets have been allocated and no charges were processed.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => navigate(-1)}
            className="group py-5 bg-primary text-white rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 hover:shadow-amber-glow-sm"
          >
            <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" /> Retry Sequence
          </button>
          <button
            onClick={() => navigate("/")}
            className="py-5 bg-neutral-50 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-all flex items-center justify-center gap-2 hover:shadow-amber-glow-sm"
          >
            <Home className="w-4 h-4" /> Return to Base
          </button>
        </div>
      </div>
    </div>
  );
}
