export default function FeedbackPopup({ open, title, message, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 sm:p-8 shadow-2xl hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-neutral-900 dark:text-white">
          {title}
        </h3>
        <p className="mt-3 text-sm font-semibold text-neutral-600 dark:text-neutral-300">
          {message}
        </p>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-2xl bg-amber-500 text-black text-[11px] font-black uppercase tracking-widest hover:bg-neutral-900 hover:text-amber-500 dark:hover:bg-white dark:hover:text-black transition-all hover:shadow-amber-glow-sm"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
