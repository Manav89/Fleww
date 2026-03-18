import { useState } from "react";
import api, { BASE_URL } from "../api"; // Added BASE_URL to prevent import errors

export default function BookingVerification({ bookingId, onSuccess, onCancel }) {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    
    if (otp.length !== 6) {
      setError("Please enter the full 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      // Backend expects bookingId and otp to finalize the transaction
      const res = await api.post("/bookings/verify", { bookingId, otp });
      
      // onSuccess usually triggers a confetti effect or a redirect in the parent
      onSuccess(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid Code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white dark:bg-neutral-900 p-6 sm:p-10 rounded-[2.5rem] sm:rounded-[3rem] border border-neutral-200 dark:border-neutral-800 shadow-2xl max-w-md w-full relative hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <h2 className="text-3xl sm:text-4xl font-black uppercase italic mb-2 dark:text-white">
          Verify <span className="text-amber-500">Trip</span>
        </h2>
        <p className="text-[10px] font-bold text-neutral-500 uppercase mb-8 tracking-widest">
          A 6-digit security code was sent to your console.
        </p>

        <form onSubmit={handleVerify} className="space-y-6">
          <input
            type="text"
            maxLength="6"
            placeholder="000000"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            className="w-full text-center text-4xl sm:text-5xl font-black tracking-[0.4rem] sm:tracking-[0.5rem] py-6 sm:py-8 rounded-3xl bg-neutral-50 dark:bg-neutral-950 border-2 border-neutral-200 dark:border-neutral-800 outline-none focus:border-amber-500 transition-all text-neutral-900 dark:text-white hover:border-amber-300/60"
          />

          {error && (
            <p className="text-amber-600 text-[10px] font-black uppercase text-center animate-pulse">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3">
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-6 bg-amber-500 text-black rounded-2xl font-black uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:grayscale hover:shadow-amber-glow-sm"
            >
              {loading ? "Decrypting..." : "Confirm Stay"}
            </button>
            <button 
              type="button"
              onClick={onCancel}
              className="text-[10px] font-black uppercase text-neutral-500 hover:opacity-70 transition-all hover:text-amber-500"
            >
              Cancel and Abort
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
