import { useState, useEffect, useContext, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { BASE_URL } from "../api"; 
import { AuthContext } from "../context/AuthContext";
import { LayoutDashboard, Plus, Users, BarChart3, ShieldCheck, Edit, Trash2, ArrowRight, TrendingUp, DollarSign, Activity } from "lucide-react";

export default function HostDashboard() {
  const [myProperties, setMyProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, activeBookings: 0, revenue: 0 });
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHostData = async () => {
      setLoading(true);
      try {
        const [propertiesRes, bookingsRes] = await Promise.all([
          api.get("/properties/host"),
          api.get("/bookings/host"),
        ]);

        const properties = Array.isArray(propertiesRes.data) ? propertiesRes.data : [];
        const bookingsList = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
        
        const activeBookings = bookingsList.filter((b) => {
          const status = String(b?.status || "").toLowerCase();
          return status !== "cancelled" && status !== "completed";
        }).length;

        const completedRevenue = bookingsList
          .filter((b) => b?.isPaid || b?.status === "completed")
          .reduce((sum, b) => {
            const total = Number(b?.totalPrice || 0);
            const paid = Number.isFinite(b?.amountPaid) ? Number(b.amountPaid) : b?.isPaid ? total : 0;
            return sum + paid;
          }, 0);

        setMyProperties(properties);
        setBookings(bookingsList);
        setStats({ total: properties.length, activeBookings, revenue: completedRevenue });
      } catch (err) {
        console.error("Error fetching host data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHostData();
  }, []);

  const analytics = useMemo(() => {
    const now = new Date();
    const rangeDays = 30;
    const msPerDay = 24 * 60 * 60 * 1000;
    const rangeStart = new Date(now);
    rangeStart.setDate(rangeStart.getDate() - (rangeDays - 1));

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const validBookings = bookings.filter(b => String(b?.status || "").toLowerCase() !== "cancelled");

    const bookedNights = validBookings.reduce((sum, b) => {
      const checkIn = new Date(b?.checkIn);
      const checkOut = new Date(b?.checkOut);
      if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) return sum;
      const start = Math.max(checkIn.getTime(), rangeStart.getTime());
      const end = Math.min(checkOut.getTime(), now.getTime());
      const diff = Math.max(0, end - start);
      return sum + Math.ceil(diff / msPerDay);
    }, 0);

    const totalAvailableNights = myProperties.length * rangeDays;
    const occupancyRate = totalAvailableNights > 0 ? Math.min(100, (bookedNights / totalAvailableNights) * 100) : 0;

    const monthlyEarnings = validBookings.reduce((sum, b) => {
      const checkOut = new Date(b?.checkOut);
      if (isNaN(checkOut.getTime()) || checkOut < monthStart || checkOut >= monthEnd) return sum;
      return sum + (Number.isFinite(b?.amountPaid) ? b.amountPaid : (b?.isPaid ? b.totalPrice : 0));
    }, 0);

    const avgBookingValue = validBookings.length > 0 ? validBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0) / validBookings.length : 0;

    const topListings = Array.from(validBookings.reduce((acc, b) => {
        const pid = b.property?._id || b.propertyId;
        if (!pid) return acc;
        const entry = acc.get(pid) || { id: pid, title: b.property?.title || "Listing", revenue: 0, bookings: 0 };
        entry.revenue += (Number.isFinite(b?.amountPaid) ? b.amountPaid : (b?.isPaid ? b.totalPrice : 0));
        entry.bookings += 1;
        return acc.set(pid, entry);
    }, new Map()).values()).sort((a,b) => b.revenue - a.revenue).slice(0, 3);

    return { occupancyRate, monthlyEarnings, avgBookingValue, topListings, rangeDays };
  }, [bookings, myProperties]);

  const getImageUrl = (path) => {
    if (!path) return "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800";
    if (path.startsWith("http")) return path;
    return `${BASE_URL}/${path.replace(/\\/g, "/")}`;
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto pt-28 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* Host Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-16 animate-fade-in">
        <div>
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-500">
                <LayoutDashboard className="w-6 h-6" />
             </div>
             <span className="text-xs font-black uppercase tracking-[0.3em] text-amber-600 dark:text-amber-500">Control Hub</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase mb-2 text-zinc-900 dark:text-white">
            HOST <span className="text-amber-500">DASHBOARD.</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium italic">Welcome back, @{user?.name?.split(" ")[0]}. System status: Operational.</p>
        </div>

        <div className="flex flex-wrap gap-4">
           <Link to="/reservations" className="px-8 py-4 rounded-2xl bg-white dark:bg-black border border-black/5 dark:border-white/10 shadow-sm font-bold text-xs uppercase tracking-widest text-neutral-900 dark:text-white hover:border-primary transition-all flex items-center gap-2 hover:shadow-amber-glow-sm">
              <Users className="w-4 h-4" /> Guest List
           </Link>
           <Link to="/create-listing" className="btn-primary flex items-center gap-2 hover:shadow-amber-glow-sm">
              <Plus className="w-4 h-4" /> New Asset
           </Link>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
         <div className="premium-card p-10 border-none ring-1 ring-black/5 dark:ring-white/5 flex flex-col justify-between animate-fade-in group hover:bg-black/5 transition-colors hover:shadow-amber-glow-sm hover:ring-amber-400/30">
            <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Total Assets</p>
            <h2 className="text-5xl font-black tracking-tighter mt-4 text-black dark:text-white uppercase transition-transform group-hover:scale-[1.02]">{stats.total} <Activity className="inline w-8 h-8 text-black dark:text-white ml-2 mb-2" /></h2>
         </div>
         <div className="premium-card p-10 border-none ring-1 ring-black/5 dark:ring-white/5 flex flex-col justify-between animate-fade-in [animation-delay:100ms] group hover:bg-black/5 transition-colors hover:shadow-amber-glow-sm hover:ring-amber-400/30">
            <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Active Bookings</p>
            <h2 className="text-5xl font-black tracking-tighter mt-4 text-amber-500 uppercase transition-transform group-hover:scale-[1.02]">{stats.activeBookings}</h2>
         </div>
         <div className="premium-card p-10 border-none ring-1 ring-black/5 dark:ring-white/5 flex flex-col justify-between animate-fade-in [animation-delay:200ms] group hover:ring-black/20 hover:bg-black/5 transition-all hover:shadow-amber-glow-sm hover:ring-amber-400/30">
            <div className="flex justify-between items-start">
               <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Total Revenue</p>
               <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-12 transition-transform">
                  <span className="text-[13px] font-black">₹</span>
               </div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tighter mt-4 text-black dark:text-white transition-all group-hover:scale-[1.02] uppercase">
               ₹{stats.revenue.toLocaleString()}<span className="text-amber-500">.</span>
            </h2>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-16">
         {/* Analytics Panel */}
         <div className="lg:col-span-3 premium-card p-8 border-none ring-1 ring-black/5 dark:ring-white/5 animate-fade-in hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-2 text-neutral-900 dark:text-white">
                  <BarChart3 className="w-5 h-5 text-primary" /> Performance Analytics
               </h3>
               <span className="text-[10px] font-black uppercase text-neutral-400 px-3 py-1 bg-neutral-100 dark:bg-black rounded-full border dark:border-white/10">Last 30 Days</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase text-neutral-400">Occupancy Rate</p>
                  <p className="text-3xl font-black text-primary">{analytics.occupancyRate.toFixed(1)}%</p>
                  <div className="w-full h-1 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden mt-3">
                     <div className="h-full bg-primary" style={{ width: `${analytics.occupancyRate}%` }}></div>
                  </div>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase text-neutral-400">Monthly Yield</p>
                  <p className="text-3xl font-black text-neutral-900 dark:text-white flex items-center gap-1"><DollarSign className="w-6 h-6 text-primary" /> {analytics.monthlyEarnings.toLocaleString()}</p>
                  <p className="text-[10px] font-bold text-emerald-500 uppercase flex items-center gap-1 mt-2">
                     <TrendingUp className="w-3 h-3" /> Growth Stable
                  </p>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase text-neutral-400">Avg Ticket size</p>
                  <p className="text-3xl font-black text-neutral-900 dark:text-white">₹{Math.round(analytics.avgBookingValue).toLocaleString()}</p>
                  <p className="text-[10px] text-neutral-500 font-medium uppercase mt-2">Across all reservations</p>
               </div>
            </div>
         </div>

         {/* Trust Panel */}
         <div className="premium-card p-8 border-none ring-1 ring-amber-500/10 bg-amber-500/[0.02] animate-fade-in hover:shadow-amber-glow-sm transition-all">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500 mb-6 font-black">
               <ShieldCheck className="w-5 h-5" />
               <span className="text-[10px] font-black uppercase tracking-[0.2em]">Trust Matrix</span>
            </div>
            <div className="flex items-center gap-4 mb-6">
               <div className="relative group/avatar">
                  {/* Trust Border Halo — Redesigned for Black & Red */}
                  <div className="absolute -inset-1.5 bg-gradient-to-tr from-black to-zinc-800 rounded-[1.5rem] opacity-20 blur-sm group-hover/avatar:opacity-40 transition-all duration-500"></div>
                  <div className="absolute -inset-0.5 bg-gradient-to-tr from-amber-500 to-amber-200 rounded-[1.3rem] opacity-30 group-hover/avatar:rotate-45 transition-all duration-700"></div>
                  
                  <div className="relative w-14 h-14 rounded-2xl bg-black text-white flex items-center justify-center text-2xl font-black shadow-2xl shadow-black/30 ring-2 ring-white/20 overflow-hidden transition-transform group-hover/avatar:scale-105">
                     <span className="relative z-10 drop-shadow-lg italic uppercase">{user?.name?.[0]}</span>
                     {/* Designer Gold Flare */}
                     <div className="absolute bottom-0 right-0 w-6 h-6 bg-amber-500 opacity-20 blur-lg"></div>
                  </div>
               </div>
               <div>
                  <p className="font-bold text-sm text-black dark:text-white uppercase tracking-tighter">Verified Host</p>
                  <p className="text-[10px] text-amber-600 font-black uppercase tracking-[0.2em]">Elite Trust Tier</p>
               </div>
            </div>
            <div className="space-y-3">
               <div className="flex justify-between text-[10px] font-bold uppercase text-neutral-400">
                  <span>Rating</span>
                  <span className="text-primary">4.9 / 5.0</span>
               </div>
               <div className="w-full h-1 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-primary w-[98%]"></div>
               </div>
            </div>
         </div>
      </div>

      {/* Assets Section */}
      <div className="flex items-center justify-between mb-8 animate-fade-in">
         <h2 className="text-xl font-black uppercase tracking-tighter text-zinc-900 dark:text-white italic">Active Listings.</h2>
         <span className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Total: {myProperties.length}</span>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {myProperties.map((p, idx) => (
          <div 
            key={p._id}
            className="premium-card p-4 border-none ring-1 ring-black/5 dark:ring-white/5 flex flex-col md:flex-row items-center gap-8 group hover:shadow-2xl hover:ring-amber-400/30 transition-all duration-500 animate-fade-in"
            style={{ animationDelay: `${idx * 100}ms` }}
          >
            <div className="w-full md:w-64 h-44 rounded-3xl overflow-hidden shrink-0">
               <img src={getImageUrl(p.images[0])} alt={p.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
            </div>

            <div className="flex-1 text-center md:text-left">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white leading-tight uppercase transition-opacity group-hover:opacity-80">{p.title}</h3>
                    <p className="text-neutral-500 font-medium italic text-sm">{p.city || p.location}</p>
                  </div>
                  <div className="flex items-center justify-center md:justify-end gap-3">
                     <div className="px-4 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-800 text-xs font-bold text-neutral-900 dark:text-white border border-black/5 dark:border-white/5">
                        ₹{p.price} <span className="text-[10px] text-neutral-400 uppercase">/ Day</span>
                     </div>
                  </div>
               </div>
               
               <div className="mt-8 flex flex-wrap justify-center md:justify-start gap-3">
                  <button onClick={() => navigate(`/edit-property/${p._id}`)} className="px-6 py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-bold text-[10px] uppercase tracking-widest hover:bg-primary dark:hover:bg-primary transition-all flex items-center gap-2 shadow-lg">
                     <Edit className="w-3.5 h-3.5" /> Edit Asset
                  </button>
                  <button onClick={() => navigate(`/property/${p._id}`)} className="px-6 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 font-bold text-[10px] uppercase tracking-widest text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all flex items-center gap-2">
                     View Listing <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                   <button 
                    onClick={async (e) => {
                       if (window.confirm("Terminate this asset listing?")) {
                          await api.delete(`/properties/${p._id}`);
                          setMyProperties(prev => prev.filter(item => item._id !== p._id));
                       }
                    }}
                    className="p-2.5 rounded-xl text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all"
                  >
                     <Trash2 className="w-5 h-5" />
                  </button>
               </div>
            </div>
          </div>
        ))}
        {myProperties.length === 0 && (
          <div className="py-20 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-[3rem] animate-fade-in">
             <p className="text-zinc-400 dark:text-zinc-600 font-black uppercase tracking-[0.3em]">No active listings found.</p>
             <Link to="/create-listing" className="text-amber-500 font-black uppercase text-xs mt-4 inline-block hover:underline">Register your first listing →</Link>
          </div>
        )}
      </div>
    </div>
  );
}
