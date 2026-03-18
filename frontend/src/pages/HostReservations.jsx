import { useEffect, useState, Fragment } from 'react';
import api from '../api';

export default function HostReservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewDrafts, setReviewDrafts] = useState({});

  useEffect(() => {
    api.get('/bookings/host')
      .then(res => {
        setReservations(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const isCheckoutComplete = (checkOut) =>
    new Date(checkOut).getTime() <= Date.now();

  const getPaymentMeta = (booking) => {
    const total = Number(booking?.totalPrice || 0);
    const amountPaid = Number.isFinite(booking?.amountPaid)
      ? Number(booking.amountPaid)
      : booking?.isPaid
        ? total
        : 0;
    const amountDue = Number.isFinite(booking?.amountDue)
      ? Number(booking.amountDue)
      : Math.max(0, total - amountPaid);
    if (amountPaid <= 0) {
      return { label: "unpaid", tone: "amber", amountDue };
    }
    if (amountDue > 0) {
      return { label: "deposit paid", tone: "amber", amountDue };
    }
    return { label: "paid", tone: "amber", amountDue: 0 };
  };

  const updateDraft = (bookingId, patch) => {
    setReviewDrafts((prev) => ({
      ...prev,
      [bookingId]: { ...(prev[bookingId] || {}), ...patch },
    }));
  };

  const submitGuestReview = async (bookingId) => {
    const draft = reviewDrafts[bookingId] || {};
    if (!draft.guestRating) {
      alert("Please rate the guest.");
      return;
    }

    updateDraft(bookingId, { submitting: true, error: null });
    try {
      await api.post("/reviews/host", {
        bookingId,
        guestRating: draft.guestRating,
        guestComment: draft.guestComment || "",
      });

      setReservations((prev) =>
        prev.map((res) =>
          res._id === bookingId
            ? { ...res, reviewStatus: { hostReviewedGuest: true } }
            : res,
        ),
      );
      updateDraft(bookingId, { submitting: false, success: true });
    } catch (err) {
      updateDraft(bookingId, {
        submitting: false,
        error: err.response?.data?.message || "Failed to submit review.",
      });
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-amber-500 uppercase tracking-widest">Loading Manifest...</div>;

  return (
    <div className="max-w-[1400px] mx-auto pb-20 px-4 sm:px-6 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* STACKED HEADER */}
      <header className="pt-8 sm:pt-10 pb-10 sm:pb-12">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter uppercase italic text-neutral-900 dark:text-white leading-none">
          Incoming <span className="text-amber-500">Guests.</span>
        </h1>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-[2px] w-8 bg-amber-500"></div>
          <p className="text-neutral-400 font-bold uppercase text-[9px] sm:text-[10px] tracking-[0.3em]">
            Managing {reservations.length} Active Reservations
          </p>
        </div>
      </header>

      {/* TABLE CONTAINER */}
      <div className="bg-white dark:bg-neutral-900 rounded-[2.5rem] sm:rounded-[3rem] border border-neutral-100 dark:border-neutral-800 shadow-sm overflow-hidden hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[860px]">
            <thead>
              <tr className="bg-neutral-50 dark:bg-black/40 border-b border-neutral-100 dark:border-neutral-800">
                <th className="p-6 sm:p-8 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">Guest Profile</th>
                <th className="p-6 sm:p-8 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">Destination</th>
                <th className="p-6 sm:p-8 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">Check-in / Out</th>
                <th className="p-6 sm:p-8 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 text-right">Revenue</th>
                <th className="p-6 sm:p-8 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">Guest Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {reservations.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-32 text-center">
                    <p className="font-black uppercase italic tracking-widest text-neutral-300 dark:text-neutral-700">No active bookings found.</p>
                  </td>
                </tr>
              ) : reservations.map((res) => {
                const payment = getPaymentMeta(res);
                const canReview =
                  isCheckoutComplete(res.checkOut) &&
                  (res.isPaid || ["confirmed", "completed"].includes(res.status));
                const hostReviewed = res.reviewStatus?.hostReviewedGuest;
                const draft = reviewDrafts[res._id] || {};

                return (
                  <Fragment key={res._id}>
                    <tr className="group hover:bg-amber-50/60 dark:hover:bg-amber-500/10 transition-colors">
                      <td className="p-8">
                        <p className="font-black text-xl text-neutral-900 dark:text-white uppercase italic leading-none">{res.user?.name || "Anonymous"}</p>
                        <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest mt-2">{res.user?.email}</p>
                      </td>
                      <td className="p-8">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                            <img 
                              src={res.property?.images?.[0]?.startsWith('http') ? res.property.images[0] : `http://localhost:5000/${res.property?.images?.[0]}`} 
                              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" 
                              alt="" 
                            />
                          </div>
                          <p className="font-black uppercase italic text-sm text-neutral-700 dark:text-neutral-300">{res.property?.title}</p>
                        </div>
                      </td>
                      <td className="p-8">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                            <span className="text-[10px] font-black text-neutral-900 dark:text-white uppercase">In: {new Date(res.checkIn).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700"></span>
                            <span className="text-[10px] font-black text-neutral-400 uppercase">Out: {new Date(res.checkOut).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-8 text-right">
                        <p className="text-2xl font-black text-neutral-950 dark:text-white italic tracking-tighter">₹{res.totalPrice}</p>
                        <span className="inline-block mt-2 text-[9px] font-black uppercase px-3 py-1 rounded-lg border bg-amber-500/10 text-amber-500 border-amber-500/20">
                          {payment.label}
                        </span>
                        {payment.amountDue > 0 && (
                          <p className="text-[9px] font-black text-neutral-400 uppercase mt-2">
                            Balance ₹{payment.amountDue}
                          </p>
                        )}
                      </td>
                      <td className="p-8">
                        {hostReviewed ? (
                          <span className="inline-block text-[9px] font-black uppercase px-3 py-1 rounded-lg border bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                            Reviewed
                          </span>
                        ) : canReview ? (
                          <span className="inline-block text-[9px] font-black uppercase px-3 py-1 rounded-lg border bg-amber-500/10 text-amber-500 border-amber-500/20">
                            Pending review
                          </span>
                        ) : (
                          <span className="text-[9px] font-black uppercase tracking-widest text-neutral-400">
                            After checkout
                          </span>
                        )}
                      </td>
                    </tr>
                    {canReview && !hostReviewed && (
                      <tr>
                        <td colSpan="5" className="px-8 pb-8">
                          <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-neutral-800 space-y-4">
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-widest text-neutral-500 mb-2">
                                Rate the Guest
                              </p>
                              <div className="flex gap-2">
                                {[1, 2, 3, 4, 5].map((score) => (
                                  <button
                                    key={`guest-${res._id}-${score}`}
                                    type="button"
                                    onClick={() =>
                                      updateDraft(res._id, { guestRating: score })
                                    }
                                    className={`w-8 h-8 rounded-full border text-[11px] font-black transition-all ${
                                      draft.guestRating >= score
                                        ? "bg-amber-500 text-black border-amber-500"
                                        : "bg-white dark:bg-neutral-900 text-neutral-400 border-neutral-200 dark:border-neutral-700"
                                    }`}
                                  >
                                    {score}
                                  </button>
                                ))}
                              </div>
                              <textarea
                                rows="2"
                                value={draft.guestComment || ""}
                                onChange={(e) =>
                                  updateDraft(res._id, { guestComment: e.target.value })
                                }
                                placeholder="Leave a note about the guest..."
                                className="mt-3 w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                            </div>

                            {draft.error && (
                              <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                                {draft.error}
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={() => submitGuestReview(res._id)}
                              disabled={draft.submitting}
                              className="w-full py-3 rounded-xl bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest hover:bg-amber-400 transition-all disabled:opacity-60"
                            >
                              {draft.submitting ? "Submitting..." : "Submit Review"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
