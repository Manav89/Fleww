import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { BASE_URL } from "../config";
import { MoveLeft, MoveRight, Trash2, Save, ArrowLeft, Image as ImageIcon, MapPin, AlignLeft, DollarSign, Upload, Plus, AlertCircle, Edit } from "lucide-react";

export default function EditProperty() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imageTab, setImageTab] = useState("upload"); 
  const [urlInput, setUrlInput] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    price: "",
    description: "",
    images: [],
  });
  const [newFiles, setNewFiles] = useState([]);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const res = await api.get(`/properties/${id}`);
        setFormData({
          title: res.data.title,
          addressLine1: res.data.addressLine1 || res.data.location || "",
          addressLine2: res.data.addressLine2 || "",
          city: res.data.city || "",
          state: res.data.state || "",
          pincode: res.data.pincode || "",
          price: res.data.price,
          description: res.data.description,
          images: res.data.images || [],
        });
      } catch (err) {
        console.error("Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id]);

  const addImageUrl = () => {
    if (!urlInput.trim()) return;
    setFormData((prev) => ({ ...prev, images: [...prev.images, urlInput.trim()] }));
    setUrlInput("");
  };

  const removeImageAt = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const moveImage = (index, direction) => {
    setFormData((prev) => {
      const next = [...prev.images];
      const target = direction === "left" ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, images: next };
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = new FormData();
    data.append("title", formData.title);
    const location = [formData.addressLine1, formData.addressLine2, formData.city, formData.state, formData.pincode].filter(Boolean).join(", ");
    data.append("location", location);
    data.append("addressLine1", formData.addressLine1);
    data.append("addressLine2", formData.addressLine2);
    data.append("city", formData.city);
    data.append("state", formData.state);
    data.append("pincode", formData.pincode);
    data.append("price", formData.price);
    data.append("description", formData.description);
    data.append("remainingImages", JSON.stringify(formData.images));
    newFiles.forEach((file) => data.append("images", file));

    try {
      await api.put(`/properties/${id}`, data);
      alert("Listing updated successfully.");
      navigate("/host-dashboard");
    } catch (err) {
      alert("Transmission failure: " + (err.response?.data?.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!(await window.flewwConfirm("Permanently decommission this asset? This action is irreversible."))) return;
    setDeleting(true);
    try {
      await api.delete(`/properties/${id}`);
      alert("Asset removed from grid.");
      navigate("/host-dashboard");
    } catch (err) {
      alert("Action failed: " + (err.response?.data?.message || "Unknown error"));
    } finally {
      setDeleting(false);
    }
  };

  const getImageUrl = (img) => {
    if (img.startsWith("http")) return img;
    return `${BASE_URL}/${img.replace(/\\/g, "/")}`;
  };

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
                <Edit className="w-6 h-6" />
             </div>
             <span className="text-xs font-black uppercase tracking-[0.3em] text-primary">Modification Module</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase mb-2">
            MODIFY <span className="text-primary">ASSET.</span>
          </h1>
          <p className="text-neutral-500 font-medium italic">Refining HQ # {id.slice(-6).toUpperCase()} specifications.</p>
        </div>
        
        <div className="flex gap-4">
           <button onClick={handleDelete} disabled={deleting} className="px-6 py-3 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-500 border border-neutral-200 dark:border-neutral-700 shadow-sm font-bold text-xs uppercase tracking-widest hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all flex items-center gap-2 hover:shadow-amber-glow-sm">
             <Trash2 className="w-4 h-4" /> Decommission
           </button>
           <button onClick={() => navigate("/host-dashboard")} className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-amber-500 hover:text-black dark:hover:bg-amber-500 dark:hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm group w-fit">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Exit
           </button>
        </div>
      </div>

      <form onSubmit={handleUpdate} className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-8 animate-fade-in">
           {/* Section 1: Core Details */}
           <div className="premium-card p-8 sm:p-10 border-none ring-1 ring-black/5 dark:ring-white/5 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
               <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 mb-8 dark:text-white">
                  <AlignLeft className="w-5 h-5 text-primary" /> Listing Parameters
               </h2>
               <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Asset Title</label>
                    <input 
                      type="text" required value={formData.title} 
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Daily Rate (₹)</label>
                        <div className="relative">
                           <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                           <input 
                             type="number" required min="1" value={formData.price}
                             className="w-full pl-12 pr-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                             onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                           />
                        </div>
                     </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Description</label>
                    <textarea 
                      required rows={8} value={formData.description}
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold resize-none leading-relaxed"
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
               </div>
           </div>

           {/* Section 2: Location */}
           <div className="premium-card p-8 sm:p-10 border-none ring-1 ring-black/5 dark:ring-white/5">
               <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 mb-8 dark:text-white">
                  <MapPin className="w-5 h-5 text-primary" /> Sector Coordinates
               </h2>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Address Line 1</label>
                    <input 
                      type="text" required value={formData.addressLine1}
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Address Line 2</label>
                    <input 
                      type="text" value={formData.addressLine2} placeholder="Optional"
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">City</label>
                    <input 
                      type="text" required value={formData.city}
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">State</label>
                    <input 
                      type="text" required value={formData.state}
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Postal Code</label>
                    <input 
                      type="text" required maxLength={6} value={formData.pincode}
                      className="w-full px-6 py-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white font-semibold"
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    />
                  </div>
               </div>
           </div>
        </div>

        <div className="space-y-8 animate-fade-in [animation-delay:200ms]">
           <div className="premium-card p-8 border-none ring-1 ring-black/5 dark:ring-white/5">
              <div className="flex items-center justify-between mb-8">
                 <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 dark:text-white">
                    <ImageIcon className="w-5 h-5 text-primary" /> Visuals
                 </h2>
                 <div className="flex bg-neutral-100 dark:bg-neutral-950 p-1 rounded-xl">
                    <button type="button" onClick={() => setImageTab("upload")} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${imageTab === "upload" ? "bg-primary text-white shadow-lg" : "text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"}`}>Files</button>
                    <button type="button" onClick={() => setImageTab("url")} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${imageTab === "url" ? "bg-primary text-white shadow-lg" : "text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"}`}>URL</button>
                 </div>
              </div>

              <div className="space-y-6">
                 {imageTab === "upload" ? (
                   <div className="space-y-3">
                      <label className="flex flex-col items-center justify-center py-8 rounded-2xl border-2 border-dashed border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white transition-all cursor-pointer text-neutral-400">
                         <Upload className="w-8 h-8 mb-2" />
                         <span className="text-[10px] font-black uppercase tracking-widest">Select Files</span>
                         <input type="file" multiple onChange={(e) => setNewFiles([...e.target.files])} className="hidden" />
                      </label>
                      {newFiles.length > 0 && (
                        <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary rounded-xl border border-primary/10">
                           <ImageIcon className="w-4 h-4" />
                           <span className="text-[10px] font-black uppercase tracking-widest">{newFiles.length} files staged</span>
                        </div>
                      )}
                   </div>
                 ) : (
                   <div className="flex gap-2">
                      <input 
                        type="text" value={urlInput} placeholder="https://..."
                        className="flex-1 px-4 py-3 rounded-xl bg-neutral-50 dark:bg-neutral-800 border-none ring-1 ring-black/5 dark:ring-white/5 outline-none focus:ring-2 focus:ring-primary dark:text-white text-xs font-semibold"
                        onChange={(e) => setUrlInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addImageUrl())}
                      />
                      <button type="button" onClick={addImageUrl} className="p-3 bg-neutral-900 text-white dark:bg-white dark:text-black rounded-xl hover:bg-primary dark:hover:bg-primary dark:hover:text-white transition-all shadow-lg">
                         <Plus className="w-4 h-4" />
                      </button>
                   </div>
                 )}

                 <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-1">Rearrange Gallery</label>
                    <div className="grid grid-cols-2 gap-4">
                       {formData.images.map((img, idx) => (
                         <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden group ring-1 ring-black/5 dark:ring-white/5 border border-black/5 dark:border-white/5">
                            <img src={getImageUrl(img)} alt="Asset" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-all">
                               <div className="flex gap-2">
                                  <button type="button" onClick={() => moveImage(idx, "left")} disabled={idx === 0} className="p-2 bg-white/20 rounded-lg text-white hover:bg-primary transition-all disabled:opacity-30"><MoveLeft className="w-4 h-4" /></button>
                                  <button type="button" onClick={() => moveImage(idx, "right")} disabled={idx === formData.images.length - 1} className="p-2 bg-white/20 rounded-lg text-white hover:bg-primary transition-all disabled:opacity-30"><MoveRight className="w-4 h-4" /></button>
                               </div>
                               <button type="button" onClick={() => removeImageAt(idx)} className="text-neutral-400 font-black text-[10px] uppercase hover:text-white hover:bg-black/50 transition-all tracking-widest mt-2 px-3 py-1 bg-white/10 rounded-full border border-white/20">Remove</button>
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>
              </div>
           </div>

           <div className="premium-card p-6 bg-amber-500/5 border-none ring-1 ring-amber-500/20">
              <div className="flex items-center gap-3 text-amber-500 mb-3 text-center justify-center">
                 <AlertCircle className="w-5 h-5" />
                 <span className="text-xs font-black uppercase tracking-widest">Save Protocol</span>
              </div>
              <p className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 leading-relaxed text-center">
                Updating an asset will trigger a re-index of the grid. Ensure all information is accurate to maintain listing health.
              </p>
           </div>

           <button type="submit" disabled={saving} className="w-full py-5 btn-primary text-sm uppercase tracking-widest font-black transition-all shadow-primary/30 flex items-center justify-center gap-3 hover:shadow-amber-glow-sm hover:ring-amber-400/30">
              {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <>Push Updates <Save className="w-5 h-5" /></>}
           </button>
        </div>
      </form>
    </div>
  );
}
