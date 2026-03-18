import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { BASE_URL } from "../config";
import BookingWidget from "../components/BookingWidget";
import { ArrowLeft, Share2, Star, MessageSquare, MapPin, ChevronLeft, ChevronRight, Maximize2, ShieldCheck, X, Zap } from "lucide-react";

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shareStatus, setShareStatus] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showReviews, setShowReviews] = useState(false);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    const getDetails = async () => {
      try {
        const res = await api.get(`/properties/${id}`);
        setProperty(res.data);
      } catch (err) {
        console.error("Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };

    const getReviews = async () => {
      try {
        const res = await api.get(`/reviews/property/${id}`);
        setReviews(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch Reviews Error:", err);
      }
    };

    getDetails();
    getReviews();
  }, [id]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const getImageUrl = (path) => {
    if (!path) return "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&q=80&w=1200";
    if (path.startsWith("http")) return path;
    return `${BASE_URL}/${path.replace(/\\/g, "/")}`;
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareStatus("Link copied!");
      setTimeout(() => setShareStatus(""), 3000);
    } catch (err) {
      setShareStatus("Failed to copy");
    }
  };

  const openReviews = () => {
    setShowReviews(true);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
  
  if (!property) return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <h2 className="text-2xl font-bold mb-4">Property not found</h2>
      <button onClick={() => navigate("/")} className="btn-primary">Back to Home</button>
    </div>
  );

  const galleryImages = property.images?.length > 0 ? property.images : [null];

  return (
    <div className="w-full pt-24 pb-20 px-6 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* Back & Title Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 animate-fade-in">
        <div className="flex-1">
          <button onClick={() => navigate(-1)} className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-amber-500 hover:text-black dark:hover:bg-amber-500 dark:hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm mb-6 group w-fit hover:shadow-amber-glow-sm">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back
          </button>
          <h1 className="text-3xl md:text-5xl font-black tracking-tighter mb-4 leading-tight">
            {property.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            <div className="flex items-center gap-2 px-4 py-2 bg-neutral-50 dark:bg-neutral-800/50 rounded-2xl border border-black/5 dark:border-white/5 hover:border-primary/30 transition-all cursor-pointer group" onClick={openReviews}>
              <Star className="fill-amber-500 text-amber-500 w-4 h-4 group-hover:scale-110 transition-transform" />
              <span className="font-bold text-base">{property.rating?.toFixed(1) || "0.0"}</span>
              <span className="text-neutral-300 dark:text-neutral-700 mx-1">|</span>
              <span className="text-neutral-500 group-hover:opacity-70 transition-opacity">({property.totalReviews || 0}) {property.totalReviews === 1 ? 'review' : 'reviews'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-neutral-500">
              <MapPin className="w-4 h-4" />
              <span>{property.city || property.location || "Somewhere beautiful"}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={handleShare} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all font-bold text-xs uppercase tracking-widest relative hover:shadow-amber-glow-sm">
            <Share2 className="w-4 h-4" />
            {shareStatus || "Share"}
          </button>
          <button onClick={openReviews} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all font-bold text-xs uppercase tracking-widest hover:shadow-amber-glow-sm">
            <MessageSquare className="w-4 h-4" /> Reviews
          </button>
        </div>
      </div>

      {/* Hero Image Section */}
      <div className="relative aspect-video sm:aspect-[21/9] rounded-[2rem] sm:rounded-[3rem] overflow-hidden mb-8 shadow-2xl animate-fade-in group">
        <img
          src={getImageUrl(galleryImages[activeImageIndex])}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
        />
        
        {galleryImages.length > 1 && (
          <>
            <button onClick={() => setActiveImageIndex(prev => prev === 0 ? galleryImages.length - 1 : prev - 1)} className="absolute left-6 top-1/2 -translate-y-1/2 p-3 rounded-full glass hover:bg-white transition-all shadow-xl hover:shadow-amber-glow-sm">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button onClick={() => setActiveImageIndex(prev => prev === galleryImages.length - 1 ? 0 : prev + 1)} className="absolute right-6 top-1/2 -translate-y-1/2 p-3 rounded-full glass hover:bg-white transition-all shadow-xl hover:shadow-amber-glow-sm">
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
        
        <div className="absolute bottom-6 right-6 bg-black/60 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2 select-none">
          <Maximize2 className="w-4 h-4" />
          {activeImageIndex + 1} / {galleryImages.length}
        </div>
      </div>

      {/* Thumbnails */}
      {galleryImages.length > 1 && (
        <div className="flex gap-4 mb-12 overflow-x-auto pb-4 no-scrollbar">
          {galleryImages.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setActiveImageIndex(idx)}
              className={`flex-shrink-0 w-24 h-16 sm:w-32 sm:h-20 rounded-2xl overflow-hidden border-2 transition-all ${activeImageIndex === idx ? "border-primary shadow-lg scale-105" : "border-transparent opacity-60 hover:opacity-100"}`}
            >
              <img src={getImageUrl(img)} alt="Thumbnail" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Main Content Sections */}
      <div className="space-y-20">
        {/* About & Amenities Section */}
        <div className="animate-fade-in" style={{ animationDelay: '100ms' }}>
          <div className="max-w-4xl">
            <h2 className="text-2xl font-black tracking-tight mb-6 flex items-center gap-4">
              ABOUT THIS HQ
              <span className="h-[2px] flex-1 bg-neutral-100 dark:bg-neutral-800"></span>
            </h2>
            <p className="text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed font-medium">
              {property.description}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 mt-12">
            <div className="premium-card p-8 flex flex-col items-center text-center gap-4 hover:-translate-y-2 transition-transform duration-500 hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30">
               <div className="w-16 h-16 bg-amber-50 dark:bg-amber-500/10 rounded-[2rem] flex items-center justify-center text-amber-500 shadow-sm">
                 <Star className="w-8 h-8 fill-current" />
               </div>
               <div>
                 <span className="font-black text-base block mb-1">Top Rated</span>
                 <span className="text-xs text-neutral-400 font-bold uppercase tracking-widest">Loved by travelers</span>
               </div>
            </div>
            <div className="premium-card p-8 flex flex-col items-center text-center gap-4 hover:-translate-y-2 transition-transform duration-500 hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30">
               <div className="w-16 h-16 bg-sky-50 dark:bg-sky-500/10 rounded-[2rem] flex items-center justify-center text-sky-500 shadow-sm">
                 <ShieldCheck className="w-8 h-8" />
               </div>
               <div>
                 <span className="font-bold text-base block mb-1">Verified HQ</span>
                 <span className="text-xs text-neutral-400 font-bold uppercase tracking-widest">Strict safety audit</span>
               </div>
            </div>
            <div className="premium-card p-8 flex flex-col items-center text-center gap-4 hover:-translate-y-2 transition-transform duration-500 hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30">
               <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/10 rounded-[2rem] flex items-center justify-center text-emerald-500 shadow-sm">
                 <MessageSquare className="w-8 h-8" />
               </div>
               <div>
                  <span className="font-bold text-base block mb-1">Instant Chat</span>
                 <span className="text-xs text-neutral-400 font-bold uppercase tracking-widest">Fast host response</span>
               </div>
            </div>
            <div className="premium-card p-8 flex flex-col items-center text-center gap-4 hover:-translate-y-2 transition-transform duration-500 group hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30">
               <div className="w-16 h-16 bg-amber-50 dark:bg-amber-500/10 rounded-[2rem] flex items-center justify-center text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                 <Zap className="w-8 h-8 fill-current" />
               </div>
               <div>
                 <span className="font-bold text-base block mb-1">Elite Stay</span>
                 <span className="text-xs text-neutral-400 font-bold uppercase tracking-widest">Premium experience</span>
               </div>
            </div>
          </div>
        </div>

        {/* Booking Section — Now Full Width at Bottom */}
        <div className="animate-fade-in" style={{ animationDelay: '200ms' }}>
          <div className="mb-10">
            <h2 className="text-2xl font-black tracking-tight mb-2 flex items-center gap-4">
              SECURE YOUR STAY
              <span className="h-[2px] flex-1 bg-neutral-100 dark:bg-neutral-800"></span>
            </h2>
            <p className="text-neutral-500 font-bold uppercase tracking-[0.2em] text-xs">Confirm your dates and guest details below</p>
          </div>
          
          <div className="relative">
             {/* Decorative element */}
             <div className="absolute -top-10 -right-10 w-64 h-64 bg-primary/5 dark:bg-primary/10 rounded-full blur-[100px] pointer-events-none"></div>
             <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-sky-500/5 dark:bg-sky-500/10 rounded-full blur-[100px] pointer-events-none"></div>
             
             <BookingWidget property={property} />
          </div>
        </div>
      </div>

      {/* Reviews Modal Appears via state */}
      {showReviews && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-8">
            <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-md" onClick={() => setShowReviews(false)}></div>
          <div className="relative bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl flex flex-col max-h-[85vh] border border-white/20 dark:border-white/10 animate-scale-in">
            <div className="p-8 border-b border-black/5 dark:border-white/5 flex justify-between items-center bg-white/50 dark:bg-black/20">
              <div>
                <h3 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">GUEST REVIEWS</h3>
                <p className="text-neutral-500 text-sm font-semibold mt-1">For {property.title}</p>
              </div>
              <button onClick={() => setShowReviews(false)} className="p-3 bg-neutral-100 dark:bg-neutral-800 rounded-full hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              {reviews.length === 0 ? (
                <div className="text-center py-20 px-8 bg-neutral-50/50 dark:bg-neutral-800/20 rounded-3xl border border-neutral-100 dark:border-neutral-800">
                  <MessageSquare className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" />
                  <p className="text-neutral-500 font-bold uppercase tracking-widest text-sm">No reviews yet.</p>
                  <p className="text-neutral-400 text-xs mt-2 font-medium">Be the first to leave a review after your stay!</p>
                </div>
              ) : (
                reviews.map(r => (
                  <div key={r._id} className="p-6 bg-white dark:bg-neutral-800/80 rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.04)] dark:shadow-none border border-neutral-100/50 dark:border-neutral-700/50 hover:-translate-y-1 transition-transform duration-300">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-4">
                         <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center font-black text-primary text-lg ring-4 ring-primary/5">
                           {r.user?.name?.[0] || 'G'}
                         </div>
                         <div>
                           <span className="font-bold text-neutral-900 dark:text-white block">{r.user?.name || 'Guest'}</span>
                           <span className="text-[10px] text-neutral-400 font-black uppercase tracking-widest block mt-0.5">Verified Stay</span>
                         </div>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-500/10 rounded-xl text-amber-500">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="font-black text-sm">{r.rating}.0</span>
                      </div>
                    </div>
                    <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed font-medium">"{r.comment}"</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
