import { useState, useEffect, useContext, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api";
import { BASE_URL } from "../config";
import { AuthContext } from "../context/AuthContext";
import { Heart, MapPin, Star, Sparkles } from "lucide-react";

export default function Home() {
  const { user, setUser } = useContext(AuthContext);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [wishlist, setWishlist] = useState([]);
  const [wishlistBusy, setWishlistBusy] = useState({});
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setError("");
        const params = new URLSearchParams(location.search);
        const where = params.get("where")?.trim();
        const guestCount = params.get("guests")?.trim();
        const res = await api.get("/properties", { 
          params: { 
            ...(where && { where }),
            ...(guestCount && { guestCount }) 
          } 
        });
        setProperties(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Error fetching properties", err);
        setError("Failed to load listings.");
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, [location.search]);

  useEffect(() => {
    const ids = Array.isArray(user?.wishlist) ? user.wishlist.map(String) : [];
    setWishlist(ids);
  }, [user?.wishlist]);

  const getImageUrl = (path) => {
    if (!path) return "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&q=80&w=800";
    if (path.startsWith("http")) return path;
    return `${BASE_URL}/${path.replace(/\\/g, "/")}`;
  };

  const getCityWithPincode = (prop) => {
    return prop?.city?.trim() || prop?.location?.split(",")[0] || "Hidden Gem";
  };

  const wishlistSet = useMemo(() => new Set(wishlist.map(String)), [wishlist]);

  const toggleWishlist = async (e, propertyId) => {
    e.stopPropagation();
    if (!user) { navigate("/login"); return; }
    if (wishlistBusy[propertyId]) return;
    try {
      setWishlistBusy((prev) => ({ ...prev, [propertyId]: true }));
      const res = await api.post("/auth/wishlist", { propertyId });
      const updatedWishlist = Array.isArray(res.data) ? res.data.map(String) : [];
      setWishlist(updatedWishlist);
      setUser((prev) => (prev ? { ...prev, wishlist: updatedWishlist } : prev));
    } catch (err) {
      console.error("Wishlist toggle failed", err);
    } finally {
      setWishlistBusy((prev) => ({ ...prev, [propertyId]: false }));
    }
  };

  /* ── Loading screen ── */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-5">
          {/* Multi-ring spinner */}
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-4 border-amber-500/20 rounded-full" />
            <div className="absolute inset-0 border-4 border-transparent border-t-amber-500 rounded-full animate-spin" />
            <div className="absolute inset-2 border-2 border-transparent border-t-amber-300/60 rounded-full animate-spin" style={{ animationDuration: '0.5s', animationDirection: 'reverse' }} />
            <div className="absolute inset-[30%] bg-amber-500/20 rounded-full animate-pulse" />
          </div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500 animate-pulse">
            Finding your next stay…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-12 px-10 page-enter bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">

      {/* ── Hero Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 px-4 animate-fade-in relative">
        {/* Ambient page glow */}
        <div className="absolute -top-20 left-0 w-80 h-80 bg-amber-500/06 dark:bg-amber-500/08 rounded-full blur-3xl pointer-events-none -z-10" />

        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-[0.20em] text-amber-600 dark:text-amber-400">
              Curated Luxury
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-3 leading-none">
            STAYS NEAR{" "}
            <span className="text-shimmer inline-block">YOU.</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-base md:text-lg">
            Discover extraordinary places to stay, work, or relax.
          </p>
        </div>

        {/* Property count pill */}
        {properties.length > 0 && (
          <div className="shrink-0 animate-scale-in stagger-2">
              <div className="flex items-center gap-2 px-4 py-2.5 bg-black dark:bg-white rounded-2xl shadow-md hover:shadow-amber-glow-sm transition-all">
              <span className="text-2xl font-black text-amber-500">{properties.length}</span>
              <span className="text-xs font-black uppercase tracking-widest text-white dark:text-black">
                Stays
              </span>
            </div>
          </div>
        )}

        {error && (
          <p className="px-4 py-2 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-xl text-xs font-bold ring-1 ring-amber-500/20">
            {error}
          </p>
        )}
      </div>

      {/* ── Property Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
        {properties.map((property, idx) => (
          <div
            key={property._id}
            onClick={() => navigate(`/property/${property._id}`)}
            className="premium-card group cursor-pointer animate-card-entrance rounded-2xl overflow-hidden hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30 transition-all"
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            {/* Image Container */}
            <div className="relative aspect-square overflow-hidden rounded-2xl">
              <img
                src={getImageUrl(property.images?.[0])}
                alt={property.title}
                className="object-cover w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-112"
              />

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400" />

              {/* Gold corner sheen */}
              <div className="absolute inset-0 bg-gradient-to-br from-amber-400/0 via-transparent to-transparent opacity-0 group-hover:opacity-20 transition-opacity duration-500" />

              {/* Wishlist button */}
              <button
                type="button"
                onClick={(e) => toggleWishlist(e, property._id)}
                className={`absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full backdrop-blur-md transition-all duration-300 shadow-lg ${
                  wishlistSet.has(String(property._id))
                    ? "bg-amber-500 text-white scale-110 shadow-amber-glow-sm animate-heartbeat"
                    : "bg-white/85 dark:bg-black/80 text-zinc-600 dark:text-zinc-300 hover:bg-amber-500 hover:text-white hover:scale-115"
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 transition-all duration-200 ${
                    wishlistSet.has(String(property._id)) ? "fill-current" : ""
                  }`}
                />
              </button>
            </div>

            {/* Content */}
            <div className="px-3 pb-4 pt-1.5 bg-zinc-50/70 dark:bg-zinc-900/40 backdrop-blur-sm rounded-b-2xl">
              <div className="flex justify-between items-start mb-1.5">
                <h3 className="font-bold text-xs leading-tight truncate dark:text-white flex-1 mr-1">
                  {property.title}
                </h3>
              </div>

              <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400 text-[9px] mb-2 font-medium">
                <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
                <span className="truncate">{getCityWithPincode(property)}</span>
                <span className="mx-0.5 text-amber-500/40">•</span>
                <Star className="w-2 h-2 fill-amber-500 text-amber-500" />
                <span>{property.rating?.toFixed(1) || "0.0"}</span>
              </div>

              {/* Price display - Rs / Day */}
              <div className="flex items-center gap-1 pt-2 border-t border-black/5 dark:border-white/5">
                <span className="text-sm font-black text-amber-500 italic">Rs</span>
                <span className="text-sm font-black dark:text-white">{property.price.toLocaleString()}</span>
                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400">/ Day</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Empty State ── */}
      {properties.length === 0 && (
        <div className="mt-24 flex flex-col items-center animate-fade-in">
          {/* Blob behind icon */}
          <div className="relative mb-6">
            <div className="absolute inset-0 w-24 h-24 bg-amber-500/12 rounded-full blur-xl animate-morph" style={{ transform: 'scale(1.8)' }} />
            <div className="relative w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-3xl flex items-center justify-center border border-black/05 dark:border-white/05 shadow-sm">
              <MapPin className="w-8 h-8 text-zinc-300 dark:text-zinc-600" />
            </div>
          </div>
          <h2 className="text-xl font-black mb-2 dark:text-white tracking-tight">No stays found</h2>
          <p className="text-zinc-500 dark:text-zinc-400 max-w-xs text-center text-sm mb-8">
            We couldn't find any stays matching your criteria. Try adjusting your filters.
          </p>
          <button
            onClick={() => navigate("/")}
            className="btn-primary hover:shadow-btn-hover transition-all"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
