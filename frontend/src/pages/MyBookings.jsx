import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { getToken } from "../utils/authStorage";
import { BASE_URL } from "../config";
import ConciergeChat from "../components/ConciergeChat";
import io from "socket.io-client";
import { Calendar, MapPin, CreditCard, MessageSquare, Star, Trash2, ArrowLeft, CheckCircle2 } from "lucide-react";

const socket = io("http://localhost:5000");

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [activeChatBooking, setActiveChatBooking] = useState(null);
  const [dotStateByBooking, setDotStateByBooking] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const token = getToken();
        if (!token) {
          setLoading(false);
          return;
        }
        const res = await api.get("/bookings/user");
        setBookings(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch error details:", err.response || err);
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, []);

  useEffect(() => {
    if (bookings.length === 0) return;
    bookings.forEach((b) => socket.emit("join_adventure", b._id));
    return () => {
      bookings.forEach((b) => socket.emit("leave_adventure", b._id));
    };
  }, [bookings]);

  useEffect(() => {
    const handleReceive = (data) => {
      if (!data?.bookingId) return;
      setDotStateByBooking((prev) => {
        if (activeChatBooking?._id === data.bookingId) {
          return { ...prev, [data.bookingId]: "read" };
        }
        return { ...prev, [data.bookingId]: "unread" };
      });
    };
    socket.on("receive_message", handleReceive);
    return () => socket.off("receive_message", handleReceive);
  }, [activeChatBooking]);

  const markChatRead = (bookingId) => {
    setDotStateByBooking((prev) => ({ ...prev, [bookingId]: "read" }));
  };

  const handleCancel = async (id) => {
    const confirmed = await window.flewwConfirm("Abort this mission? This cannot be undone.");
    if (confirmed) {
      setCancellingId(id);
      try {
        await api.delete(`/bookings/${id}`);
        setBookings((prev) => prev.filter((b) => b._id !== id));
      } catch (err) {
        alert("Failed to cancel: " + (err.response?.data?.message || "Server Error"));
      } finally {
        setCancellingId(null);
      }
    }
  };

  const isCheckoutComplete = (checkOut) => new Date(checkOut).getTime() <= Date.now();
  const isActiveStay = (checkIn, checkOut) => {
    const now = Date.now();
    return new Date(checkIn).getTime() <= now && new Date(checkOut).getTime() > now;
  };

  const getPaymentBreakdown = (booking) => {
    const total = Number(booking?.totalPrice || 0);
    const amountPaid = Number.isFinite(booking?.amountPaid) ? Number(booking.amountPaid) : booking?.isPaid ? total : 0;
    const amountDue = Number.isFinite(booking?.amountDue) ? Number(booking.amountDue) : Math.max(0, total - amountPaid);
    return { total, amountPaid, amountDue };
  };

  const updateDraft = (bookingId, patch) => {
    setReviewDrafts((prev) => ({
      ...prev,
      [bookingId]: { ...(prev[bookingId] || {}), ...patch },
    }));
  };

  const submitReview = async (bookingId) => {
    const draft = reviewDrafts[bookingId] || {};
    if (!draft.stayRating || !draft.hostRating) {
      alert("Please rate both HQ and Command Host.");
      return;
    }
    updateDraft(bookingId, { submitting: true, error: null });
    try {
      await api.post("/reviews/guest", {
        bookingId,
        stayRating: draft.stayRating,
        stayComment: draft.stayComment || "",
        hostRating: draft.hostRating,
        hostComment: draft.hostComment || "",
      });
      setBookings((prev) => prev.map((b) => b._id === bookingId ? { ...b, reviewStatus: { stayReviewed: true, hostReviewed: true } } : b));
      updateDraft(bookingId, { submitting: false, success: true });
    } catch (err) {
      updateDraft(bookingId, { submitting: false, error: "Failed to transmit review." });
    }
  };

  const getImageUrl = (path) => {
    if (!path) return "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&q=80&w=800";
    if (path.startsWith("http")) return path;
    return `${BASE_URL}/${path.replace(/\\/g, "/")}`;
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="w-full pt-24 pb-16 px-6 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 animate-fade-in relative">
        {/* Ambient page glow */}
        <div className="absolute -top-10 left-0 w-64 h-64 bg-amber-500/05 dark:bg-amber-500/05 rounded-full blur-3xl pointer-events-none -z-10" />
        
        <div>
          <h1 className="text-3xl lg:text-4xl font-black tracking-tighter mb-1 leading-none">
            MY <span className="text-shimmer inline-block uppercase">Stays.</span>
          </h1>
          <p className="text-neutral-500 dark:text-zinc-400 text-sm font-medium italic">All your past and upcoming trips.</p>
        </div>
        
        <div className="flex gap-2">
          <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-black/5 dark:border-white/5 shadow-sm hover:shadow-amber-glow-sm transition-all group">
             <p className="text-[9px] font-black uppercase text-neutral-400 group-hover:text-amber-500 transition-colors mb-0.5 tracking-wider">Total Trips</p>
             <p className="text-xl font-black dark:text-white">{bookings.length}</p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-black/5 dark:border-white/5 shadow-sm hover:shadow-amber-glow-sm transition-all group">
             <p className="text-[9px] font-black uppercase text-neutral-400 group-hover:text-amber-500 transition-colors mb-0.5 tracking-wider">Active Now</p>
             <p className="text-xl font-black text-amber-500">{bookings.filter((b) => isActiveStay(b.checkIn, b.checkOut)).length}</p>
          </div>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center animate-fade-in border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-[2.5rem] bg-zinc-50/30 dark:bg-zinc-900/20">
          <div className="relative mb-6">
            <div className="absolute inset-0 w-16 h-16 bg-amber-500/10 rounded-full blur-xl animate-pulse" />
            <div className="relative w-14 h-14 bg-neutral-100 dark:bg-neutral-800 rounded-2xl flex items-center justify-center text-neutral-300 dark:text-neutral-600 border border-black/5 dark:border-white/5">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <h2 className="text-xl font-black dark:text-white tracking-tight">No stays found</h2>
          <p className="text-neutral-500 dark:text-zinc-400 mt-1 mb-8 text-sm font-medium">Ready for your next adventure?</p>
          <button onClick={() => navigate("/")} className="btn-primary px-6 py-3 text-xs hover:shadow-amber-glow">Explore Stays</button>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((b, idx) => {
            const payment = getPaymentBreakdown(b);
            const isCompleted = isCheckoutComplete(b.checkOut);
            const isActive = isActiveStay(b.checkIn, b.checkOut);
            
            return (
              <div 
                key={b._id} 
                className="premium-card flex flex-col lg:flex-row overflow-hidden border-none group animate-card-entrance ring-1 ring-black/5 dark:ring-white/5 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all rounded-[1.5rem]"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                {/* Image Section */}
                <div className="relative h-56 lg:h-auto lg:w-72 shrink-0 overflow-hidden">
                  <img src={getImageUrl(b.property?.images?.[0])} alt="Property" className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-112" />
                  <div className={`absolute top-4 left-4 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-[0.1em] backdrop-blur-md shadow-lg border border-white/20 ${isCompleted ? 'bg-neutral-900/80 text-white' : isActive ? 'bg-emerald-500/80 text-white animate-pulse' : 'bg-amber-500/80 text-black'}`}>
                    {isCompleted ? "Stay Completed" : isActive ? "Current Stay" : "Stay Confirmed"}
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-6 flex-1 flex flex-col justify-between bg-zinc-50/50 dark:bg-zinc-900/20 backdrop-blur-sm">
                  <div className="flex flex-col xl:flex-row justify-between items-start gap-4">
                    <div className="space-y-1.5 flex-1">
                       <h3 className="text-xl font-black tracking-tight dark:text-white group-hover:text-amber-500 transition-colors duration-500 leading-tight">{b.property?.title}</h3>
                       <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs font-bold">
                          <MapPin className="w-3.5 h-3.5 text-amber-500" />
                          <span className="tracking-tight">{b.property?.city || b.property?.location}</span>
                       </div>
                    </div>

                    <div className="flex gap-2 w-full xl:w-auto">
                       <div className="flex-1 xl:w-28 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-black/5 dark:border-white/5 flex flex-col items-center shadow-sm group/date hover:border-amber-500/30 transition-all">
                          <span className="text-[9px] font-black text-neutral-400 group-hover/date:text-amber-500 transition-colors uppercase tracking-wider mb-0.5">Check In</span>
                          <span className="font-black text-sm dark:text-white">{new Date(b.checkIn).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</span>
                       </div>
                       <div className="flex-1 xl:w-28 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-black/5 dark:border-white/5 flex flex-col items-center shadow-sm group/date hover:border-amber-500/30 transition-all">
                          <span className="text-[9px] font-black text-neutral-400 group-hover/date:text-amber-500 transition-colors uppercase tracking-wider mb-0.5">Check Out</span>
                          <span className="font-black text-sm dark:text-white">{new Date(b.checkOut).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</span>
                       </div>
                    </div>
                  </div>

                  {/* Single Line Actions Section */}
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6 mt-6 pt-6 border-t border-black/5 dark:border-white/5">
                     <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shadow-inner border border-amber-500/10">
                           <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                           <p className="text-[9px] font-black text-neutral-400 uppercase tracking-wider mb-0.5">Payment Node</p>
                           <p className="text-lg font-black dark:text-white tracking-tighter italic"><span className="text-amber-500 mr-1">₹</span>{payment.amountPaid.toLocaleString()}</p>
                           {payment.amountDue > 0 && <p className="text-[9px] text-amber-600 dark:text-amber-400 font-black uppercase tracking-tighter mt-0.5">Pending: ₹{payment.amountDue.toLocaleString()}</p>}
                        </div>
                     </div>

                     <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                        <button 
                          onClick={() => setActiveChatBooking(b)} 
                          className="relative h-11 px-5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-black font-black text-[10px] uppercase tracking-wider hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white transition-all shadow-lg flex items-center gap-2 active:scale-95 group/comms"
                        >
                           <MessageSquare className="w-3.5 h-3.5 transition-transform group-hover/comms:rotate-12" /> Chat
                           {dotStateByBooking[b._id] === "unread" && <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-amber-500 rounded-full animate-bounce shadow-amber-glow ring-2 ring-white dark:ring-zinc-900"></span>}
                        </button>
                        
                        <button onClick={() => navigate(`/property/${b.property?._id}`)} className="h-11 px-5 rounded-xl border-2 border-zinc-200 dark:border-zinc-800 font-black text-[10px] uppercase tracking-wider hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all active:scale-95 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white">Revisit</button>

                         {!isCompleted && (
                           <button onClick={() => handleCancel(b._id)} disabled={cancellingId === b._id} className="w-11 h-11 flex items-center justify-center text-zinc-400 hover:text-red-500 hover:bg-red-500/10 dark:hover:bg-red-500/20 rounded-xl transition-all active:scale-90" title="Cancel Trip">
                              <Trash2 className="w-5 h-5" />
                           </button>
                         )}
                     </div>
                  </div>

                   {/* Review Section if completed */}
                   {isCompleted && (
                      <div className="mt-8 p-6 bg-white dark:bg-black/40 rounded-[1.5rem] animate-fade-in ring-1 ring-black/5 dark:ring-white/10 shadow-xl relative overflow-hidden">
                         <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                               <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center text-black shadow-amber-glow-sm">
                                 <Star className="w-4 h-4 fill-current" />
                               </div>
                               <div>
                                  <h4 className="font-black text-base tracking-tight text-zinc-900 dark:text-white uppercase">Your Feedback</h4>
                                  <p className="text-[9px] font-black uppercase tracking-wider text-amber-500">Mission Debrief & Recon</p>
                               </div>
                            </div>
                            
                            {b.reviewStatus?.stayReviewed && !reviewDrafts[b._id]?.isEditing && (
                              <button 
                                onClick={() => updateDraft(b._id, { isEditing: true, stayRating: b.review?.stayRating, stayComment: b.review?.stayComment, hostRating: b.review?.hostRating, hostComment: b.review?.hostComment })}
                                className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-amber-500 hover:text-black transition-all"
                              >
                                Edit Review
                              </button>
                            )}
                         </div>

                         {/* Read-Only Summary Mode */}
                         {b.reviewStatus?.stayReviewed && !reviewDrafts[b._id]?.isEditing ? (
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                              <div className="p-4 rounded-2xl bg-zinc-50/50 dark:bg-zinc-900/30 border border-black/5 dark:border-white/5">
                                 <div className="flex justify-between items-center mb-2">
                                    <p className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Stay Experience</p>
                                    <div className="flex items-center gap-1">
                                       <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                       <span className="text-sm font-black dark:text-white">{b.review?.stayRating || "5.0"}</span>
                                    </div>
                                 </div>
                                 <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300 italic">"{b.review?.stayComment || "No comment provided."}"</p>
                              </div>
                              <div className="p-4 rounded-2xl bg-zinc-50/50 dark:bg-zinc-900/30 border border-black/5 dark:border-white/5">
                                 <div className="flex justify-between items-center mb-2">
                                    <p className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Host Experience</p>
                                    <div className="flex items-center gap-1">
                                       <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                       <span className="text-sm font-black dark:text-white">{b.review?.hostRating || "5.0"}</span>
                                    </div>
                                 </div>
                                 <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300 italic">"{b.review?.hostComment || "No comment provided."}"</p>
                              </div>
                              <div className="md:col-span-2 flex items-center gap-2 mt-2 px-4 py-2 bg-emerald-500/10 text-emerald-500 rounded-xl text-[10px] font-black uppercase tracking-widest ring-1 ring-emerald-500/20">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Feedback Synced & Secure
                              </div>
                           </div>
                         ) : (
                           /* Editable Form Mode */
                           <div className="animate-fade-in">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                                 {/* HQ Review */}
                                 <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                      <p className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Stay Experience</p>
                                      {reviewDrafts[b._id]?.stayRating && <span className="text-[9px] font-bold text-amber-500/60 uppercase tracking-widest italic">{reviewDrafts[b._id].stayRating}/5 Score</span>}
                                    </div>
                                    <div className="flex gap-1.5">
                                      {[1,2,3,4,5].map(s => (
                                        <button 
                                          key={s} 
                                          onClick={() => updateDraft(b._id, { stayRating: s })} 
                                          className="group/star transition-all duration-300 hover:scale-125 active:scale-90"
                                        >
                                            <Star 
                                             className={`w-8 h-8 transition-all ${reviewDrafts[b._id]?.stayRating >= s ? 'text-amber-500 fill-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)] scale-110' : 'text-zinc-200 dark:text-zinc-800 group-hover/star:text-amber-500/50'}`} 
                                           />
                                        </button>
                                      ))}
                                    </div>
                                    <textarea 
                                      value={reviewDrafts[b._id]?.stayComment || ""}
                                      onChange={(e) => updateDraft(b._id, { stayComment: e.target.value })}
                                      placeholder="How was the property and environment?"
                                      className="w-full h-20 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-black/5 dark:border-white/5 text-sm font-medium focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all outline-none resize-none"
                                    />
                                 </div>

                                 {/* Host Review */}
                                 <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                      <p className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Host Experience</p>
                                      {reviewDrafts[b._id]?.hostRating && <span className="text-[9px] font-bold text-amber-500/60 uppercase tracking-widest italic">{reviewDrafts[b._id].hostRating}/5 Score</span>}
                                    </div>
                                    <div className="flex gap-1.5">
                                      {[1,2,3,4,5].map(s => (
                                        <button 
                                          key={s} 
                                          onClick={() => updateDraft(b._id, { hostRating: s })} 
                                          className="group/star transition-all duration-300 hover:scale-125 active:scale-90"
                                        >
                                            <Star 
                                             className={`w-8 h-8 transition-all ${reviewDrafts[b._id]?.hostRating >= s ? 'text-amber-500 fill-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)] scale-110' : 'text-zinc-200 dark:text-zinc-800 group-hover/star:text-amber-500/50'}`} 
                                           />
                                        </button>
                                      ))}
                                    </div>
                                    <textarea 
                                      value={reviewDrafts[b._id]?.hostComment || ""}
                                      onChange={(e) => updateDraft(b._id, { hostComment: e.target.value })}
                                      placeholder="How was the communication with the host?"
                                      className="w-full h-20 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-black/5 dark:border-white/5 text-sm font-medium focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all outline-none resize-none"
                                    />
                                 </div>
                              </div>

                              <div className="flex flex-col sm:flex-row gap-3">
                                <button 
                                  onClick={() => submitReview(b._id)} 
                                  disabled={reviewDrafts[b._id]?.submitting || !reviewDrafts[b._id]?.stayRating || !reviewDrafts[b._id]?.hostRating}
                                  className="btn-primary flex-1 py-4 text-[10px] tracking-widest font-black group/submit disabled:opacity-40 disabled:cursor-not-allowed disabled:grayscale"
                                >
                                  <span className="flex items-center justify-center gap-2">
                                    {reviewDrafts[b._id]?.submitting ? (
                                      <>
                                        <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                                        SUBMITTING...
                                      </>
                                    ) : b.reviewStatus?.stayReviewed ? "UPDATE REVIEW" : "SUBMIT REVIEW"}
                                  </span>
                                </button>
                                
                                {b.reviewStatus?.stayReviewed && (
                                  <button 
                                    onClick={() => updateDraft(b._id, { isEditing: false })}
                                    className="px-6 py-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
                                  >
                                    Cancel Edit
                                  </button>
                                )}
                              </div>
                              
                              {reviewDrafts[b._id]?.success && (
                                <p className="mt-3 text-center text-[10px] font-black text-emerald-500 uppercase tracking-wider bg-emerald-500/10 py-1.5 rounded-lg">
                                   Review Updated Successfully
                                </p>
                              )}
                              {reviewDrafts[b._id]?.error && (
                                <p className="mt-3 text-center text-[10px] font-black text-red-500 uppercase tracking-wider bg-red-500/10 py-1.5 rounded-lg">
                                   Error: {reviewDrafts[b._id].error}
                                </p>
                              )}
                           </div>
                         )}
                      </div>
                   )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Chat Modal */}
      {activeChatBooking && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-neutral-950/80 backdrop-blur-md animate-fade-in" onClick={() => setActiveChatBooking(null)}></div>
          <div className="relative bg-white dark:bg-neutral-900 w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl flex flex-col h-[85vh] animate-slide-in-right">
            <div className="p-8 border-b dark:border-neutral-800 flex justify-between items-center bg-white dark:bg-neutral-900">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-tight dark:text-white uppercase leading-tight">{activeChatBooking.property?.title}</h3>
                  <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest">HQ Chat Link</p>
                </div>
              </div>
               <button 
                 onClick={() => setActiveChatBooking(null)} 
                 className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-amber-500 hover:text-black dark:hover:bg-amber-500 dark:hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm group"
               >
                 <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
               </button>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <ConciergeChat
                bookingId={activeChatBooking._id}
                propertyTitle={activeChatBooking.property?.title}
                inline
                defaultOpen
                showToggle={false}
                unreadState={dotStateByBooking[activeChatBooking._id] || null}
                onViewed={() => markChatRead(activeChatBooking._id)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
