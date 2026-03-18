import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function BecomeHost() {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    location: "",
    images: null,
  });
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append("title", formData.title);
    data.append("description", formData.description);
    data.append("price", formData.price);
    data.append("location", formData.location);

    if (formData.images) {
      for (let i = 0; i < formData.images.length; i++) {
        data.append("images", formData.images[i]);
      }
    }

    try {
      await api.post("/properties", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Property Listed Successfully!");
      navigate("/host/dashboard");
    } catch (err) {
      alert("Listing failed. Ensure you have Host permissions.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12 sm:py-16 px-4 sm:px-6 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      <header className="mb-10 sm:mb-12">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter uppercase italic text-neutral-900 dark:text-white leading-none">
          Host Your{" "}
          <span className="text-amber-500 underline decoration-4 underline-offset-8">
            Space.
          </span>
        </h1>
        <p className="mt-6 text-neutral-400 font-bold uppercase text-[9px] sm:text-[10px] tracking-[0.3em]">
          Share your architectural masterpiece with the world.
        </p>
      </header>

      <div className="bg-neutral-50 dark:bg-neutral-900 p-6 sm:p-8 md:p-12 rounded-[2.5rem] sm:rounded-[3rem] border border-neutral-200 dark:border-neutral-800 shadow-sm hover:shadow-amber-glow-sm hover:border-amber-200/60 transition-all">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 ml-4">
                Listing Title
              </label>
              <input
                type="text"
                placeholder="e.g. The Glass Pavilion"
                className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 outline-none focus:border-amber-500 transition-colors font-bold text-sm hover:shadow-amber-glow-sm"
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 ml-4">
                Price / Day (₹)
              </label>
              <input
                type="number"
                placeholder="0.00"
                className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 outline-none focus:border-amber-500 transition-colors font-bold text-sm"
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 ml-4">
              Exact Location
            </label>
            <input
              type="text"
              placeholder="City, Country"
              className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 outline-none focus:border-amber-500 transition-colors font-bold text-sm"
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 ml-4">
              The Experience (Description)
            </label>
            <textarea
              placeholder="Describe the vibes, architecture, and amenities..."
              rows="5"
              className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 outline-none focus:border-amber-500 transition-colors font-bold text-sm resize-none"
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              required
            />
          </div>

          <div className="border-2 border-dashed border-neutral-200 dark:border-neutral-800 p-10 rounded-[2.5rem] text-center bg-white/50 dark:bg-black/50 transition-all hover:border-amber-500/50 hover:shadow-amber-glow-sm">
            <p className="text-neutral-400 mb-4 font-black uppercase text-[10px] tracking-widest">
              Asset Upload (Images)
            </p>
            <input
              type="file"
              multiple
              className="text-xs text-neutral-500 file:mr-4 file:py-2 file:px-6 file:rounded-full file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-amber-500 file:text-black cursor-pointer"
              onChange={(e) =>
                setFormData({ ...formData, images: e.target.files })
              }
            />
          </div>

          <button className="w-full py-6 bg-neutral-950 dark:bg-white text-white dark:text-black rounded-[2rem] font-black uppercase italic tracking-widest hover:bg-amber-500 hover:text-black transition-all shadow-2xl hover:shadow-amber-glow-sm">
            Publish Mission
          </button>
        </form>
      </div>
    </div>
  );
}
