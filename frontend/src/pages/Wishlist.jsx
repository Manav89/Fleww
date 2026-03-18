import { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { BASE_URL } from "../config";
import { AuthContext } from "../context/AuthContext";
import { Heart, MapPin, Star, ArrowLeft } from "lucide-react";

export default function Wishlist() {
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

  const wishlistIds = useMemo(
    () => new Set((user?.wishlist || []).map((id) => id.toString())),
    [user?.wishlist],
  );

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await api.get("/properties");
        setProperties(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Wishlist fetch failed", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, []);

  const getImageUrl = (path) => {
    if (!path)
      return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=800";
    if (path.startsWith("http")) return path;
    return `${BASE_URL}/${path.replace(/\\/g, "/")}`;
  };

  const toggleWishlist = async (e, propertyId) => {
    e.stopPropagation();
    if (busy[propertyId]) return;

    try {
      setBusy((prev) => ({ ...prev, [propertyId]: true }));
      const res = await api.post("/auth/wishlist", { propertyId });
      const updated = Array.isArray(res.data) ? res.data.map(String) : [];
      setUser((prev) => (prev ? { ...prev, wishlist: updated } : prev));
    } catch (err) {
      console.error("Wishlist toggle failed", err);
    } finally {
      setBusy((prev) => ({ ...prev, [propertyId]: false }));
    }
  };

  const wishlistProperties = properties.filter((p) =>
    wishlistIds.has(p._id.toString()),
  );

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );

  return (
    <div className="w-full pt-28 pb-20 px-10 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 animate-fade-in relative">
        {/* Ambient page glow */}
        <div className="absolute -top-20 left-0 w-80 h-80 bg-amber-500/06 dark:bg-amber-500/08 rounded-full blur-3xl pointer-events-none -z-10" />

        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500">
              <Heart className="w-6 h-6 fill-current" />
            </div>
            <span className="text-xs font-black uppercase tracking-[0.20em] text-amber-600 dark:text-amber-400">
              Saved Favorites
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-2 leading-none">
            MY <span className="text-shimmer inline-block">WISHLIST.</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-base md:text-lg italic">
            {wishlistProperties.length} dream stays secured.
          </p>
        </div>

        {wishlistProperties.length > 0 && (
          <button
            onClick={() => navigate("/")}
            className="h-10 px-4 rounded-xl bg-black dark:bg-white flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white dark:text-black hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white hover:scale-105 active:scale-95 transition-all shadow-md group w-fit hover:shadow-amber-glow-sm"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />{" "}
            Explore More
          </button>
        )}
      </div>

      {wishlistProperties.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center animate-fade-in border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-[3rem] hover:border-amber-300/60 dark:hover:border-amber-500/30 transition-colors">
          <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-6 text-zinc-300">
            <Heart className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold dark:text-white uppercase tracking-tight">
            Your wishlist is empty
          </h2>
          <p className="text-zinc-500 mt-2 mb-8 text-center px-4 max-w-sm">
            Tap the heart on any property to save it here for later.
          </p>
          <button onClick={() => navigate("/")} className="btn-primary hover:shadow-amber-glow-sm">
            Start Exploring
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
          {wishlistProperties.map((property, idx) => (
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

                {/* Overlay Controls */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400" />

                <button
                  type="button"
                  onClick={(e) => toggleWishlist(e, property._id)}
                  className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full backdrop-blur-md bg-amber-500 text-white scale-110 shadow-amber-glow-sm animate-heartbeat transition-all duration-300"
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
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
                  <span className="truncate">{property.city || property.location}</span>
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
      )}
    </div>
  );
}
