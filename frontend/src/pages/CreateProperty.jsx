import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";
import { Plus, Upload, Globe, DollarSign, MapPin, AlignLeft, ArrowLeft, Image as ImageIcon } from "lucide-react";

export default function CreateProperty() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [currentImages, setCurrentImages] = useState([]); 
  const [selectedFiles, setSelectedFiles] = useState([]); 
  const [previews, setPreviews] = useState([]); 
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [previews]);

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    setCurrentImages([...currentImages, urlInput.trim()]);
    setUrlInput("");
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles((prev) => [...prev, ...files]);
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeLocalFile = (index) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
    URL.revokeObjectURL(previews[index]);
    setPreviews(previews.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append("title", form.title);
    formData.append("description", form.description);
    formData.append("price", form.price);
    const location = [form.addressLine1, form.addressLine2, form.city, form.state, form.pincode].filter(Boolean).join(", ");
    formData.append("location", location);
    formData.append("addressLine1", form.addressLine1);
    formData.append("addressLine2", form.addressLine2);
    formData.append("city", form.city);
    formData.append("state", form.state);
    formData.append("pincode", form.pincode);
    formData.append("remainingImages", JSON.stringify(currentImages));
    selectedFiles.forEach((file) => formData.append("images", file));

    try {
      await api.post("/properties", formData, { headers: { "Content-Type": "multipart/form-data" } });
      navigate("/host-dashboard");
    } catch (err) {
      alert("Transmission failure: " + (err.response?.data?.message || "Check network configuration."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto pt-28 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 animate-fade-in">
        <div>
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Plus className="w-6 h-6" />
             </div>
             <span className="text-xs font-black uppercase tracking-[0.3em] text-primary">Deployment Module</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase mb-2">
            NEW <span className="text-primary">ASSET.</span>
          </h1>
          <p className="text-neutral-500 font-medium italic">Registering a new HQ to the Fleww network.</p>
        </div>
        
        <Link to="/host-dashboard" className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-amber-500 hover:text-black dark:hover:bg-amber-500 dark:hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm group w-fit hover:shadow-amber-glow-sm">
           <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Cancel Deployment
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-8">
          <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
            <div className="premium-card p-8 sm:p-10 border-none ring-1 ring-black/5 dark:ring-white/5 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
               <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 mb-8 dark:text-white">
                  <AlignLeft className="w-5 h-5 text-primary" /> Core Information
               </h2>
               <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Asset Title</label>
                    <input 
                      type="text" required value={form.title} placeholder="Enter premium title..."
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Daily Rate (₹)</label>
                        <div className="relative">
                           <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                           <input 
                             type="number" required min="1" value={form.price} placeholder="0.00"
                             className="w-full pl-12 pr-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                             onChange={(e) => setForm({ ...form, price: e.target.value })}
                           />
                        </div>
                     </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Description</label>
                    <textarea 
                      required rows={6} value={form.description} placeholder="Detail the features, amenities, and surroundings..."
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold resize-none"
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
               </div>
            </div>

            <div className="premium-card p-8 sm:p-10 border-none ring-1 ring-black/5 dark:ring-white/5 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
               <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 mb-8 dark:text-white">
                  <MapPin className="w-5 h-5 text-primary" /> Geolocation
               </h2>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Sector Address</label>
                    <input 
                      type="text" required value={form.addressLine1} placeholder="Address Line 1"
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <input 
                      type="text" value={form.addressLine2} placeholder="Address Line 2 (Optional)"
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">City</label>
                    <input 
                      type="text" required value={form.city} placeholder="Mumbai"
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">State</label>
                    <input 
                      type="text" required value={form.state} placeholder="Maharashtra"
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Postal Code</label>
                    <input 
                      type="text" required maxLength={6} value={form.pincode} placeholder="400001"
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    />
                  </div>
               </div>
            </div>

            <button type="submit" disabled={loading} className="w-full py-5 btn-primary text-sm uppercase tracking-widest font-black transition-all shadow-primary/30 flex items-center justify-center gap-3 hover:shadow-amber-glow-sm hover:ring-amber-400/30">
               {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <>Initiate Deployment <Plus className="w-5 h-5" /></>}
            </button>
          </form>
        </div>

        <div className="space-y-8 animate-fade-in [animation-delay:200ms]">
          <div className="premium-card p-8 border-none ring-1 ring-black/5 dark:ring-white/5">
             <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 mb-8 dark:text-white">
                <ImageIcon className="w-5 h-5 text-primary" /> Visual Assets
             </h2>

             <div className="space-y-6">
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Add by URL</label>
                   <div className="flex gap-2">
                      <input 
                        type="text" value={urlInput} placeholder="Paste image link..."
                        className="flex-1 px-4 py-3 rounded-xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 outline-none focus:ring-2 focus:ring-primary dark:text-white text-xs font-semibold"
                        onChange={(e) => setUrlInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddUrl())}
                      />
                      <button onClick={handleAddUrl} className="p-3 bg-neutral-900 text-white dark:bg-white dark:text-black rounded-xl hover:bg-primary dark:hover:bg-primary dark:hover:text-white transition-all">
                         <Plus className="w-4 h-4" />
                      </button>
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Gallery</label>
                   <div className="grid grid-cols-2 gap-4">
                      {currentImages.map((img, idx) => (
                        <div key={`idx-${idx}`} className="relative aspect-square rounded-2xl overflow-hidden group border border-black/5 dark:border-white/5">
                           <img src={img} alt="Asset" className="w-full h-full object-cover" />
                           <button onClick={() => setCurrentImages(currentImages.filter((_, i) => i !== idx))} className="absolute inset-0 bg-neutral-950/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity font-black text-[10px] uppercase">Remove</button>
                        </div>
                      ))}
                      {previews.map((src, idx) => (
                        <div key={`file-${idx}`} className="relative aspect-square rounded-2xl overflow-hidden group border-2 border-primary/20">
                           <img src={src} alt="Local" className="w-full h-full object-cover" />
                           <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-primary text-[8px] font-black text-white rounded-md uppercase">Local</div>
                           <button onClick={() => removeLocalFile(idx)} className="absolute inset-0 bg-neutral-950/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity font-black text-[10px] uppercase">Remove</button>
                        </div>
                      ))}
                      <label className="aspect-square rounded-2xl border-2 border-dashed border-neutral-200 dark:border-neutral-800 flex flex-col items-center justify-center cursor-pointer hover:border-black dark:hover:border-white text-neutral-400 transition-all">
                         <Upload className="w-6 h-6 mb-2" />
                         <span className="text-[10px] font-black uppercase tracking-widest">Upload Image</span>
                         <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
                      </label>
                   </div>
                </div>
             </div>
          </div>

          <div className="premium-card p-6 bg-primary/5 border-none ring-1 ring-primary/20">
             <div className="flex items-center gap-3 text-primary mb-3">
                <Globe className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-widest">Network Protocol</span>
             </div>
             <p className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 leading-relaxed">
               All new assets undergo automated scanning before being visible on the Fleww global grid. Ensure your imagery meets our premium standards.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
