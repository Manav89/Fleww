import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { BASE_URL } from "../config";
import { Users, Calendar, CreditCard, MessageCircle, ArrowLeft, ShieldCheck, Phone, Mail, MapPin, Search } from "lucide-react";

export default function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLog = async () => {
      try {
        const res = await api.get("/bookings/reservations");
        setReservations(res.data);
      } catch (err) {
        console.error("Mission Log Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLog();
  }, []);

  const getImageUrl = (path) => {
    if (!path) return "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200";
    if (path.startsWith("http")) return path;
    return `${BASE_URL}/${path.replace(/\\/g, "/")}`;
  };

  const getPaymentMeta = (booking) => {
    const total = Number(booking?.totalPrice || 0);
    const amountPaid = Number.isFinite(booking?.amountPaid) ? Number(booking.amountPaid) : booking?.isPaid ? total : 0;
    const amountDue = Number.isFinite(booking?.amountDue) ? Number(booking.amountDue) : Math.max(0, total - amountPaid);
    
    if (amountPaid <= 0) return { label: "Payment Pending", status: "pending", color: "text-amber-500", bg: "bg-amber-500/10" };
    if (amountDue > 0) return { label: "Deposit Secured", status: "partial", color: "text-primary", bg: "bg-primary/10" };
    return { label: "Fully Secured", status: "paid", color: "text-emerald-500", bg: "bg-emerald-500/10" };
  };

  const formatDate = (value) => new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const filteredReservations = reservations.filter(r => 
    r.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.property?.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto pt-28 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 animate-fade-in">
        <div>
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Users className="w-6 h-6" />
             </div>
             <span className="text-xs font-black uppercase tracking-[0.3em] text-primary">Guest Intelligence</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase mb-2">
            GUEST <span className="text-primary">LIST.</span>
          </h1>
          <p className="text-neutral-500 font-medium italic">Monitoring {reservations.length} incoming and active missions.</p>
        </div>

        {selectedReservation ? (
          <button onClick={() => setSelectedReservation(null)} className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-amber-500 hover:text-black dark:hover:bg-amber-500 dark:hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm group w-fit hover:shadow-amber-glow-sm">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to Intelligence
          </button>
        ) : (
          <div className="relative w-full md:w-80">
             <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
             <input 
               type="text" 
               placeholder="Search missions..." 
               className="w-full pl-11 pr-6 py-4 rounded-2xl bg-white dark:bg-neutral-900 border border-black/5 dark:border-white/5 shadow-sm outline-none focus:ring-2 focus:ring-primary transition-all dark:text-white hover:border-amber-300/40 hover:shadow-amber-glow-sm"
               onChange={(e) => setSearchTerm(e.target.value)}
             />
          </div>
        )}
      </div>

      {selectedReservation ? (
        <div className="animate-fade-in space-y-8">
          <div className="premium-card p-10 border-none ring-1 ring-black/5 dark:ring-white/5 overflow-hidden hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
            <div className="flex flex-col lg:flex-row gap-12">
              {/* Profile Side */}
              <div className="lg:w-1/3 space-y-8">
                <div className="flex flex-col items-center text-center">
                  <div className="relative mb-6">
                    <img src={getImageUrl(selectedReservation.user?.image)} alt="Guest" className="w-32 h-32 rounded-[2.5rem] object-cover ring-4 ring-primary/20 shadow-2xl" />
                    <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-500 rounded-2xl border-4 border-white dark:border-neutral-900 flex items-center justify-center text-white">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                  </div>
                  <h2 className="text-3xl font-black tracking-tight dark:text-white uppercase">{selectedReservation.user?.name}</h2>
                  <p className="text-primary font-bold text-xs uppercase tracking-widest mt-1">Verified Traveler</p>
                </div>

                <div className="space-y-4">
                   <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border border-black/5 dark:border-white/5">
                      <p className="text-[10px] font-black uppercase text-neutral-400 mb-3">Communication Chat</p>
                      <div className="space-y-3">
                         <div className="flex items-center gap-3 text-sm font-medium dark:text-neutral-200">
                            <Mail className="w-4 h-4 text-primary" /> {selectedReservation.user?.email}
                         </div>
                         <div className="flex items-center gap-3 text-sm font-medium dark:text-neutral-200">
                            <Phone className="w-4 h-4 text-primary" /> {selectedReservation.primaryGuestContact?.mobile || "Not specified"}
                         </div>
                      </div>
                   </div>

                   <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border border-black/5 dark:border-white/5">
                      <p className="text-[10px] font-black uppercase text-neutral-400 mb-3">Accompanying Personnel</p>
                      <div className="space-y-2">
                         {selectedReservation.guestDetails?.length > 0 ? selectedReservation.guestDetails.map((g, i) => (
                           <div key={i} className="flex justify-between items-center text-xs font-bold dark:text-neutral-300 py-1 border-b border-black/5 dark:border-white/5 last:border-0">
                              <span>{g.name}</span>
                              <span className="text-neutral-500">{g.age} yrs</span>
                           </div>
                         )) : <p className="text-xs font-bold text-neutral-500">Solo traveler</p>}
                      </div>
                   </div>
                </div>
              </div>

              {/* Mission Details Side */}
              <div className="flex-1 space-y-10">
                 <div>
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-neutral-400 mb-4 font-mono">Mission: {selectedReservation._id.slice(-8).toUpperCase()}</h3>
                    <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                       <div className="space-y-2">
                          <h4 className="text-4xl font-black tracking-tighter dark:text-white uppercase leading-none">{selectedReservation.property?.title}</h4>
                          <div className="flex items-center gap-2 text-neutral-500 font-medium">
                             <MapPin className="w-4 h-4" /> {selectedReservation.property?.location}
                          </div>
                       </div>
                       <div className="text-right">
                          <p className="text-xs font-black uppercase text-neutral-400 mb-1">Total Valuation</p>
                          <p className="text-4xl font-black text-primary italic">₹{selectedReservation.totalPrice.toLocaleString()}</p>
                       </div>
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="premium-card p-6 border-none ring-1 ring-black/5 dark:ring-white/5 bg-neutral-50 dark:bg-neutral-800/50">
                       <p className="text-[10px] font-black uppercase text-neutral-400 mb-2">Check - In Phase</p>
                       <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-primary" />
                          <span className="text-xl font-bold dark:text-white">{formatDate(selectedReservation.checkIn)}</span>
                       </div>
                    </div>
                    <div className="premium-card p-6 border-none ring-1 ring-black/5 dark:ring-white/5 bg-neutral-50 dark:bg-neutral-800/50">
                       <p className="text-[10px] font-black uppercase text-neutral-400 mb-2">Check - Out Phase</p>
                       <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-primary" />
                          <span className="text-xl font-bold dark:text-white">{formatDate(selectedReservation.checkOut)}</span>
                       </div>
                    </div>
                 </div>

                 <div className="flex flex-wrap gap-4 pt-4">
                    <button onClick={() => navigate(`/host/chat?id=${selectedReservation._id}`)} className="px-10 py-5 btn-primary flex items-center justify-center gap-3">
                       <MessageCircle className="w-5 h-5" /> Establish Real-time Chat
                    </button>
                    <div className={`px-8 py-5 rounded-2xl flex items-center gap-3 font-black uppercase text-xs tracking-widest ring-1 ring-black/5 dark:ring-white/5 ${getPaymentMeta(selectedReservation).bg} ${getPaymentMeta(selectedReservation).color}`}>
                       <CreditCard className="w-5 h-5" /> {getPaymentMeta(selectedReservation).label}
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 animate-fade-in">
          {filteredReservations.map((r, idx) => {
            const meta = getPaymentMeta(r);
            return (
              <div 
                key={r._id}
                onClick={() => setSelectedReservation(r)}
                className="premium-card p-6 sm:p-8 border-none ring-1 ring-black/5 dark:ring-white/5 flex flex-col lg:flex-row items-center gap-8 group cursor-pointer hover:shadow-2xl transition-all duration-500"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className="flex items-center gap-6 lg:w-1/3">
                  <div className="relative shrink-0">
                    <img src={getImageUrl(r.user?.image)} alt="Guest" className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary rounded-lg border-2 border-white dark:border-neutral-900" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black tracking-tight dark:text-white uppercase leading-tight group-hover:text-primary transition-colors">{r.user?.name}</h3>
                    <p className="text-neutral-500 text-[10px] font-bold uppercase tracking-widest mt-1">{r.user?.email}</p>
                  </div>
                </div>

                <div className="flex-1 lg:border-x border-black/5 dark:border-white/5 lg:px-10 w-full lg:w-auto">
                   <div className="flex justify-between items-start mb-4">
                      <div className="space-y-1">
                         <p className="text-[10px] font-black uppercase text-neutral-400">Target Asset</p>
                         <h4 className="font-bold dark:text-white uppercase text-sm sm:text-base">{r.property?.title}</h4>
                      </div>
                      <div className="text-right">
                         <p className="text-[10px] font-black uppercase text-neutral-400">Valuation</p>
                         <p className="font-black text-xl text-primary italic">₹{r.totalPrice.toLocaleString()}</p>
                      </div>
                   </div>
                   <div className="flex items-center gap-4 py-3 px-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                      <Calendar className="w-4 h-4 text-primary" />
                      <div className="flex items-center gap-2 text-xs font-bold dark:text-neutral-200">
                         <span>{formatDate(r.checkIn)}</span>
                         <span className="text-neutral-400">—</span>
                         <span>{formatDate(r.checkOut)}</span>
                      </div>
                   </div>
                </div>

                <div className="flex flex-col gap-3 w-full lg:w-48">
                   <button 
                     onClick={(e) => { e.stopPropagation(); navigate(`/host/chat?id=${r._id}`); }}
                     className="w-full py-3.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-black text-[10px] uppercase tracking-widest hover:bg-primary dark:hover:bg-primary dark:hover:text-white transition-all shadow-lg"
                   >
                     Chat
                   </button>
                   <div className={`w-full py-2 rounded-xl text-center text-[9px] font-black uppercase tracking-widest ring-1 ring-inset ${meta.color} ${meta.bg}`}>
                      {meta.label}
                   </div>
                </div>
              </div>
            );
          })}
          {filteredReservations.length === 0 && (
            <div className="py-24 text-center border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-[3rem]">
               <p className="text-neutral-400 font-black uppercase tracking-[0.2em]">No mission intelligence found matching your query.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
