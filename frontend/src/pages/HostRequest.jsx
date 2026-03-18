import { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { getUser, setUser } from '../utils/authStorage';

export default function HostRequest() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleApply = async () => {
    setLoading(true);
    try {
      await api.post('/auth/request-host');
      const userData = JSON.parse(getUser() || "{}");
      const updatedData = { ...userData, role: 'host', isHostApproved: false };
      setUser(JSON.stringify(updatedData));
      
      alert("Request Sent! Refreshing your status...");
      window.location.reload(); 
    } catch (err) {
      alert("Error sending request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto min-h-[80vh] px-4 sm:px-6 flex flex-col items-center justify-center bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* STACKED HEADER */}
      <header className="text-center mb-8 sm:mb-12">
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter uppercase italic text-neutral-900 dark:text-white leading-none">
          Elevate to <span className="text-amber-500">Host.</span>
        </h1>
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-neutral-400 font-bold uppercase text-[9px] sm:text-[10px] tracking-[0.4em]">
            Join the elite circle of property owners
          </p>
        </div>
      </header>

      <div className="max-w-xl w-full bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 sm:p-10 md:p-14 rounded-[2.5rem] sm:rounded-[3.5rem] shadow-sm text-center hover:shadow-amber-glow-sm hover:border-amber-200/60 transition-all">
        
        {!user.isHostApproved && user.role === 'host' ? (
          <div className="space-y-8">
            <div className="inline-block px-8 py-3 bg-amber-500/10 text-amber-500 rounded-2xl font-black uppercase italic text-xs tracking-widest animate-pulse border border-amber-500/20">
              Transmission Pending
            </div>
            <p className="text-neutral-500 dark:text-neutral-400 font-medium text-lg leading-relaxed">
              Our specialists are currently reviewing your profile. We will unlock your flight deck shortly.
            </p>
          </div>
        ) : user.isHostApproved ? (
          <div className="space-y-8">
            <div className="inline-block px-8 py-3 bg-orange-500/10 text-orange-500 rounded-2xl font-black uppercase italic text-xs tracking-widest border border-orange-500/20">
              Verified Host Status
            </div>
            <p className="text-neutral-500 dark:text-neutral-400 font-medium text-lg italic">You are cleared for takeoff. Start listing your properties.</p>
            <button onClick={() => window.location.href='/host/dashboard'} className="w-full py-5 bg-neutral-950 dark:bg-white dark:text-black text-white rounded-2xl font-black uppercase italic tracking-widest shadow-2xl hover:bg-amber-500 hover:text-black transition-all hover:shadow-amber-glow-sm">Open Dashboard</button>
          </div>
        ) : (
          <div className="space-y-8">
            <p className="text-neutral-500 dark:text-neutral-400 font-medium text-lg leading-relaxed italic">
              Monetize your architectural masterpieces and provide luxury experiences to global citizens.
            </p>
            <button 
              onClick={handleApply}
              disabled={loading}
              className="w-full py-6 bg-amber-500 text-black rounded-2xl font-black uppercase italic tracking-widest shadow-xl shadow-amber-500/20 hover:scale-[1.02] transition-transform disabled:opacity-50 hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30"
            >
              {loading ? "Transmitting..." : "Submit Application"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
