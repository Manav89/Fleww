import { useState, useEffect, useCallback, useContext } from "react";
import api, { BASE_URL } from "../api";
import { AuthContext } from "../context/AuthContext";
import {
  Shield, Users, Home, Calendar, CheckCircle, XCircle,
  Trash2, MapPin, Mail, ShieldAlert, ShieldCheck,
  UserX, UserCheck, Crown, ArrowDownCircle
} from "lucide-react";

export default function AdminPanel() {
  const { user } = useContext(AuthContext);
  const isSuperAdmin = user?.role === "superadmin";
  const isAdminOrSuper = user?.role === "admin" || isSuperAdmin;

  const [activeTab, setActiveTab] = useState(isAdminOrSuper ? "users" : "properties");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reservations, setReservations] = useState([]);

  const tabs = isAdminOrSuper
    ? ["users", "requests", "hosts", "properties", "reservations"]
    : ["properties", "reservations"];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let endpoint;
      if (["users", "requests", "hosts"].includes(activeTab)) {
        endpoint = "/admin/users";
      } else if (activeTab === "properties") {
        endpoint = "/properties";
      } else if (activeTab === "reservations") {
        endpoint = "/bookings/host";
      } else {
        endpoint = "/properties";
      }

      const res = await api.get(endpoint);
      let fetchedData = Array.isArray(res.data) ? res.data : [];

      if (activeTab === "requests") {
        fetchedData = fetchedData.filter((u) => u.role === "host" && !u.isHostApproved);
      } else if (activeTab === "hosts") {
        fetchedData = fetchedData.filter((u) => u.role === "host" && u.isHostApproved);
      } else if (activeTab === "users") {
        fetchedData = fetchedData.filter((u) => u._id !== user?._id);
      }

      if (activeTab === "reservations") {
        setReservations(fetchedData);
      } else {
        setData(fetchedData);
      }
    } catch (err) {
      console.error("Fetch error", err);
      setData([]);
      setReservations([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ── Action Handlers ── */
  const handleApproveHost = async (userId) => {
    try {
      await api.put(`/admin/approve-host/${userId}`);
      alert("Host credentials authorized.");
      fetchData();
    } catch {
      alert("Authorization failure.");
    }
  };

  const handleRoleUpdate = async (userId, newRole) => {
    try {
      await api.put("/auth/role", { userId, role: newRole });
      alert(`Role updated to ${newRole}.`);
      fetchData();
    } catch {
      alert("Update failed.");
    }
  };

  const handlePromoteToAdmin = async (userId) => {
    if (!(await window.flewwConfirm("Promote this user to Admin level?"))) return;
    try {
      await api.put(`/admin/promote-admin/${userId}`);
      alert("Promoted to Admin.");
      fetchData();
    } catch {
      alert("Promotion failed.");
    }
  };

  const handlePromoteToSuperAdmin = async (userId) => {
    if (!(await window.flewwConfirm("Promote this Admin to Supreme Commander (SuperAdmin)? This grants full system access."))) return;
    try {
      await api.put("/auth/role", { userId, role: "superadmin" });
      alert("Promoted to SuperAdmin.");
      fetchData();
    } catch {
      alert("Promotion failed.");
    }
  };

  const handleDemoteToUser = async (userId) => {
    if (!(await window.flewwConfirm("Revoke all privileges and demote to standard user?"))) return;
    try {
      await api.put(`/admin/demote-user/${userId}`);
      alert("Privileges revoked. User demoted.");
      fetchData();
    } catch {
      alert("Action failed.");
    }
  };

  const handleDemoteAdminToHost = async (userId) => {
    if (!(await window.flewwConfirm("Demote this Admin to Host level?"))) return;
    try {
      await api.put("/auth/role", { userId, role: "host" });
      alert("Demoted to Host.");
      fetchData();
    } catch {
      alert("Action failed.");
    }
  };

  const handleRevokeHost = async (userId) => {
    if (!(await window.flewwConfirm("Revoke host approval? User will return to standard user role."))) return;
    try {
      await api.put("/auth/role", { userId, role: "user" });
      alert("Host approval revoked.");
      fetchData();
    } catch {
      alert("Action failed.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await window.flewwConfirm("Permanently delete this entity from the Fleww network? This cannot be undone.");
    if (confirmed) {
      try {
        const endpoint = ["users", "requests", "hosts"].includes(activeTab)
          ? `/admin/user/${id}`
          : `/properties/${id}`;
        await api.delete(endpoint);
        alert("Deleted successfully.");
        fetchData();
      } catch {
        alert("Delete failed.");
      }
    }
  };

  const getPropertyImageUrl = (img) => {
    if (!img) return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=600";
    if (img.startsWith("http")) return img;
    return `${BASE_URL}/${img.replace(/\\/g, "/")}`;
  };

  const getTabIcon = (tab) => {
    switch (tab) {
      case "users": return <Users className="w-4 h-4" />;
      case "requests": return <ShieldAlert className="w-4 h-4" />;
      case "hosts": return <Shield className="w-4 h-4" />;
      case "properties": return <Home className="w-4 h-4" />;
      case "reservations": return <Calendar className="w-4 h-4" />;
      default: return null;
    }
  };

  /* ── Role badge helper ── */
  const RoleBadge = ({ item }) => {
    const role = item.role;
    const approved = item.isHostApproved;
    let bg, text, label;

    if (role === "superadmin") {
      bg = "bg-amber-500/15 ring-amber-500/30"; text = "text-amber-600 dark:text-amber-400"; label = "⚡ SuperAdmin";
    } else if (role === "admin") {
      bg = "bg-violet-500/10 ring-violet-500/20"; text = "text-violet-600 dark:text-violet-400"; label = "Admin";
    } else if (role === "host" && approved) {
      bg = "bg-emerald-500/10 ring-emerald-500/20"; text = "text-emerald-600 dark:text-emerald-400"; label = "Host ✓";
    } else if (role === "host" && !approved) {
      bg = "bg-amber-500/10 ring-amber-500/20"; text = "text-amber-600 dark:text-amber-400"; label = "Pending Host";
    } else {
      bg = "bg-zinc-100 dark:bg-zinc-800 ring-black/5 dark:ring-white/5"; text = "text-zinc-600 dark:text-zinc-300"; label = "User";
    }

    return (
      <span className={`px-3.5 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ring-1 ring-inset ${bg} ${text}`}>
        {label}
      </span>
    );
  };

  /* ── Compact Action Button ── */
  const ActionBtn = ({ onClick, icon, label, variant = "neutral", title }) => {
    const variants = {
      neutral: "bg-zinc-100/80 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100 active:bg-zinc-300 dark:active:bg-zinc-600",
      amber:   "bg-amber-500/10 text-amber-700 dark:text-amber-500 hover:bg-amber-500 hover:text-black dark:hover:text-black active:bg-amber-600",
      green:   "bg-emerald-500/10 text-emerald-700 dark:text-emerald-500 hover:bg-emerald-500 hover:text-white active:bg-emerald-600",
      red:     "bg-zinc-100/80 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:bg-red-500 hover:text-white dark:hover:bg-red-500 dark:hover:text-white active:bg-red-600",
      violet:  "bg-violet-500/10 text-violet-700 dark:text-violet-400 hover:bg-violet-500 hover:text-white active:bg-violet-600",
      gold:    "bg-amber-500 text-black hover:bg-amber-400 shadow-sm shadow-amber-500/30 active:bg-amber-600",
    };

    return (
      <button
        type="button"
        onClick={onClick}
        title={title || label}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-150 hover:scale-105 active:scale-95 ${variants[variant]}`}
      >
        {icon}
        {label && <span>{label}</span>}
      </button>
    );
  };

  return (
    <div className="max-w-7xl mx-auto pt-28 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60 shadow-sm">

      {/* ── Header ── */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 mb-16 animate-fade-in">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="text-xs font-black uppercase tracking-[0.3em] text-amber-600 dark:text-amber-500">System Administration</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase mb-2 dark:text-white">
            FLEWW <span className="text-amber-500">HQ.</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium italic">
            {isSuperAdmin ? "⚡ Access Level: Supreme Commander" : "Access Level: Global Grid Administrator"}
          </p>
        </div>

        {/* ── Tab pills ── */}
        <div className="flex bg-zinc-100 dark:bg-black p-1.5 rounded-2xl flex-wrap gap-1 ring-1 ring-black/05 dark:ring-white/10">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-200 flex items-center gap-2 ${
                activeTab === tab
                  ? "bg-black dark:bg-white text-white dark:text-black shadow-lg"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-black dark:hover:text-white hover:bg-black/06 dark:hover:bg-white/08"
              }`}
            >
              {getTabIcon(tab)} {tab}
            </button>
          ))}
        </div>
      </div>

      {/* ── Properties Grid ── */}
      {activeTab === "properties" ? (
        <div className="animate-fade-in">
          {loading ? (
            <LoadingSpinner />
          ) : data.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {data.map((item, idx) => (
                <div
                  key={item._id}
                  className="premium-card group border-none ring-1 ring-black/05 dark:ring-white/05 animate-fade-in hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <div className="aspect-[16/10] overflow-hidden rounded-t-[1.5rem]">
                    <img
                      src={getPropertyImageUrl(item.images?.[0])}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-black uppercase italic tracking-tighter text-zinc-900 dark:text-white truncate max-w-[180px]">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-[10px] font-bold uppercase mt-1">
                          <MapPin className="w-3 h-3" /> {item.location}
                        </div>
                      </div>
                      <p className="text-xl font-black text-amber-500 italic">₹{item.price}</p>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-black/05 dark:border-white/05">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                          <Users className="w-3 h-3 text-zinc-400" />
                        </div>
                        <span className="text-[10px] font-black uppercase text-zinc-500 dark:text-zinc-300">
                          {item.host?.name || "Unknown"}
                        </span>
                      </div>
                      <ActionBtn
                        onClick={() => handleDelete(item._id)}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        label="Delete"
                        variant="red"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── Table View ── */
        <div className="premium-card border-none ring-1 ring-black/05 dark:ring-white/05 overflow-hidden animate-fade-in shadow-2xl shadow-black/05 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-zinc-50 dark:bg-black border-b border-black/05 dark:border-white/10">
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-300">
                    Subject
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-300">
                    Access Level
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-300 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/04 dark:divide-white/04">
                {loading ? (
                  <tr>
                    <td colSpan="3" className="py-24 text-center">
                      <LoadingSpinner inline />
                    </td>
                  </tr>
                ) : activeTab === "reservations" ? (
                  reservations.map((res) => (
                    <tr key={res._id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                            <Users className="w-5 h-5 text-zinc-400" />
                          </div>
                          <div>
                            <p className="font-black text-base dark:text-white uppercase leading-none">
                              {res.user?.name || "Unknown"}
                            </p>
                            <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase mt-1 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {res.user?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-1">
                          <p className="font-bold text-xs dark:text-white uppercase">{res.property?.title}</p>
                          <p className="text-[9px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                            {new Date(res.checkIn).toLocaleDateString()} — {new Date(res.checkOut).toLocaleDateString()}
                          </p>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <span className="text-2xl font-black text-amber-500 italic">₹{res.totalPrice?.toLocaleString()}</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  data.map((item) => (
                    <tr key={item._id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                      {/* Subject column */}
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                            item.role === "superadmin" ? "bg-amber-500/15 text-amber-500" :
                            item.role === "admin" ? "bg-violet-500/10 text-violet-500" :
                            item.role === "host" ? "bg-emerald-500/10 text-emerald-500" :
                            "bg-zinc-100 dark:bg-zinc-800 text-zinc-400"
                          }`}>
                            {item.role === "superadmin" ? <Crown className="w-5 h-5" /> :
                             item.role === "admin" ? <ShieldCheck className="w-5 h-5" /> :
                             item.role === "host" ? <Shield className="w-5 h-5" /> :
                             <Users className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-black text-base dark:text-white uppercase leading-none">
                              {item.name || item.title}
                            </p>
                            <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase mt-0.5 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {item.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Role column */}
                      <td className="px-8 py-5">
                        <RoleBadge item={item} />
                      </td>

                      {/* Actions column */}
                      <td className="px-8 py-5">
                        <div className="flex justify-end flex-wrap gap-2">

                          {/* ── HOST REQUESTS: Approve / Reject ── */}
                          {activeTab === "requests" && (
                            <>
                              <ActionBtn
                                onClick={() => handleApproveHost(item._id)}
                                icon={<CheckCircle className="w-3.5 h-3.5" />}
                                label="Approve"
                                variant="green"
                              />
                              <ActionBtn
                                onClick={() => handleRoleUpdate(item._id, "user")}
                                icon={<XCircle className="w-3.5 h-3.5" />}
                                label="Reject"
                                variant="red"
                              />
                            </>
                          )}

                          {/* ── HOSTS: Revoke ── */}
                          {activeTab === "hosts" && (
                            <ActionBtn
                              onClick={() => handleRevokeHost(item._id)}
                              icon={<UserX className="w-3.5 h-3.5" />}
                              label="Revoke Host"
                              variant="amber"
                            />
                          )}

                          {/* ── USERS TAB: Promote to Host / Admin ── */}
                          {activeTab === "users" && item.role === "user" && (
                            <>
                              <ActionBtn
                                onClick={() => handleRoleUpdate(item._id, "host")}
                                icon={<UserCheck className="w-3.5 h-3.5" />}
                                label="Make Host"
                                variant="green"
                              />
                              {isAdminOrSuper && (
                                <ActionBtn
                                  onClick={() => handlePromoteToAdmin(item._id)}
                                  icon={<Shield className="w-3.5 h-3.5" />}
                                  label="Make Admin"
                                  variant="violet"
                                />
                              )}
                            </>
                          )}

                          {/* ── USERS TAB: Admin controls ── */}
                          {activeTab === "users" && item.role === "admin" && isSuperAdmin && (
                            <>
                              <ActionBtn
                                onClick={() => handlePromoteToSuperAdmin(item._id)}
                                icon={<Crown className="w-3.5 h-3.5" />}
                                label="SuperAdmin"
                                variant="gold"
                              />
                              <ActionBtn
                                onClick={() => handleDemoteAdminToHost(item._id)}
                                icon={<ArrowDownCircle className="w-3.5 h-3.5" />}
                                label="→ Host"
                                variant="amber"
                              />
                              <ActionBtn
                                onClick={() => handleDemoteToUser(item._id)}
                                icon={<ArrowDownCircle className="w-3.5 h-3.5" />}
                                label="→ User"
                                variant="neutral"
                              />
                            </>
                          )}

                          {/* ── USERS TAB: Host in users list ── */}
                          {activeTab === "users" && item.role === "host" && (
                            <>
                              {isAdminOrSuper && (
                                <ActionBtn
                                  onClick={() => handlePromoteToAdmin(item._id)}
                                  icon={<Shield className="w-3.5 h-3.5" />}
                                  label="Make Admin"
                                  variant="violet"
                                />
                              )}
                              <ActionBtn
                                onClick={() => handleRevokeHost(item._id)}
                                icon={<UserX className="w-3.5 h-3.5" />}
                                label="Revoke Host"
                                variant="amber"
                              />
                            </>
                          )}

                          {/* ── Delete (all non-superadmin) ── */}
                          {item.role !== "superadmin" && activeTab !== "reservations" && (
                            <ActionBtn
                              onClick={() => handleDelete(item._id)}
                              icon={<Trash2 className="w-3.5 h-3.5" />}
                              variant="red"
                              title="Delete user"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}

                {((activeTab === "reservations" && reservations.length === 0) ||
                  (activeTab !== "reservations" && data.length === 0)) &&
                  !loading && (
                    <tr>
                      <td colSpan="3" className="py-24 text-center">
                        <p className="text-zinc-300 dark:text-zinc-600 font-black uppercase tracking-widest italic">
                          No records found.
                        </p>
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Helpers ── */
function LoadingSpinner({ inline }) {
  return (
    <div className={`flex flex-col items-center gap-4 ${inline ? "py-16" : "py-24"}`}>
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 border-4 border-amber-500/20 rounded-full" />
        <div className="absolute inset-0 border-4 border-transparent border-t-amber-500 rounded-full animate-spin" />
      </div>
      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Loading...</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="py-24 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-[3rem] hover:border-amber-300/60 dark:hover:border-amber-500/30 transition-colors">
      <p className="text-zinc-400 dark:text-zinc-600 font-black uppercase tracking-widest">No records found.</p>
    </div>
  );
}
