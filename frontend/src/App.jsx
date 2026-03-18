import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useContext, useEffect, useState } from "react";
import AuthProvider, { AuthContext } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import PropertyDetails from "./pages/PropertyDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminPanel from "./pages/AdminPanel";
import ProtectedRoute from "./components/ProtectedRoute";
import MyBookings from "./pages/MyBookings";
import Reservations from "./pages/Reservations";
import HostChat from "./pages/HostChat";
import HostDashboard from "./pages/HostDashboard";
import CreateProperty from "./pages/CreateProperty";
import EditProperty from "./pages/EditProperty"; // <-- ADD THIS IMPORT
import Wishlist from "./pages/Wishlist";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentCancel from "./pages/PaymentCancel";

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function RoleGuard({ children, allowedRoles, requireApprovedHost = false }) {
  const { user, loading } = useContext(AuthContext);
  if (loading) return null;
  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  if (requireApprovedHost && user.role === "host" && !user.isHostApproved) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AppContent() {
  const { user, loading } = useContext(AuthContext);
  const [alertState, setAlertState] = useState({ open: false, message: "" });
  const [confirmState, setConfirmState] = useState({
    open: false,
    message: "",
    resolve: null,
  });

  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (message) => {
      setAlertState({
        open: true,
        message: typeof message === "string" ? message : String(message),
      });
    };
    const originalConfirm = window.confirm;
    window.confirm = (message) =>
      new Promise((resolve) => {
        setConfirmState({
          open: true,
          message: typeof message === "string" ? message : String(message),
          resolve,
        });
      });
    window.flewwConfirm = window.confirm;
    return () => {
      window.alert = originalAlert;
      window.confirm = originalConfirm;
      delete window.flewwConfirm;
    };
  }, []);

  const closeAlert = () => {
    setAlertState({ open: false, message: "" });
  };
  const closeConfirm = (result) => {
    if (confirmState.resolve) confirmState.resolve(result);
    setConfirmState({ open: false, message: "", resolve: null });
  };

  if (loading) return null;

  return (
    <BrowserRouter>
      <Navbar />
      <main className="pt-24 md:pt-20 min-h-screen">
        <Routes>
          {/* ── PUBLIC ───────────────────────────────────── */}
          <Route path="/" element={<Home />} />
          <Route path="/property/:id" element={<PropertyDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/payment-success" element={<PaymentSuccess />} />
          <Route path="/payment-cancel" element={<PaymentCancel />} />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <Wishlist />
              </ProtectedRoute>
            }
          />

          {/* ── HOST ONLY ────────────────────────────────── */}
          <Route
            path="/host-dashboard"
            element={
              <RoleGuard allowedRoles={["host"]} requireApprovedHost>
                <HostDashboard />
              </RoleGuard>
            }
          />
          <Route
            path="/create-listing"
            element={
              <RoleGuard allowedRoles={["host"]} requireApprovedHost>
                <CreateProperty />
              </RoleGuard>
            }
          />
          
          {/* FIXED: Added the Modify Route here */}
          <Route
            path="/edit-property/:id"
            element={
              <RoleGuard allowedRoles={["host"]} requireApprovedHost>
                <EditProperty />
              </RoleGuard>
            }
          />

          {/* Host comms */}
          <Route
            path="/host/chat"
            element={
              (user?.role === "host" && user?.isHostApproved) ||
              user?.role === "admin" ||
              user?.role === "superadmin" ? (
                <ProtectedRoute>
                  <HostChat />
                </ProtectedRoute>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* Host reservations */}
          <Route
            path="/reservations"
            element={
              (user?.role === "host" && user?.isHostApproved) ||
              user?.role === "admin" ||
              user?.role === "superadmin" ? (
                <Reservations />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* ── ADMIN & SUPERADMIN ────────────────────────── */}
          <Route
            path="/admin"
            element={
              <RoleGuard allowedRoles={["admin", "superadmin"]}>
                <AdminPanel />
              </RoleGuard>
            }
          />
        </Routes>
      </main>
      {alertState.open && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md animate-fade-in"
            onClick={closeAlert}
          />
          <div className="relative w-full max-w-sm animate-scale-in">
            {/* Spinning amber border */}
            <div className="relative p-[2px] rounded-[2rem] overflow-hidden">
              <div
                className="absolute inset-0 rounded-[2rem]"
                style={{
                  background: "conic-gradient(from 0deg, transparent 0deg, #F59E0B 60deg, #FCD34D 120deg, transparent 180deg)",
                  animation: "rotateBorder 3s linear infinite",
                  opacity: 0.5,
                }}
              />
              <div className="relative rounded-[1.9rem] bg-white dark:bg-black p-8 shadow-2xl border dark:border-white/10">
                {/* Icon */}
                <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                  <svg className="w-7 h-7 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-base font-bold text-zinc-900 dark:text-white leading-relaxed text-center mb-8">
                  {alertState.message}
                </p>
                <button
                  type="button"
                  onClick={closeAlert}
                  className="w-full py-4 rounded-2xl bg-amber-500 text-black font-black uppercase tracking-widest hover:bg-amber-400 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-glow-sm"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {confirmState.open && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-md animate-fade-in"
            onClick={() => closeConfirm(false)}
          />
          <div className="relative w-full max-w-sm animate-scale-in">
            {/* Spinning amber border */}
            <div className="relative p-[2px] rounded-[2rem] overflow-hidden">
              <div
                className="absolute inset-0 rounded-[2rem]"
                style={{
                  background: "conic-gradient(from 0deg, transparent 0deg, #F59E0B 80deg, #FCD34D 140deg, transparent 200deg)",
                  animation: "rotateBorder 3s linear infinite",
                  opacity: 0.55,
                }}
              />
              <div className="relative rounded-[1.9rem] bg-white dark:bg-black p-8 shadow-2xl border dark:border-white/10">
                {/* Icon */}
                <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                  <svg className="w-7 h-7 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <p className="text-base font-bold text-zinc-900 dark:text-white leading-relaxed text-center mb-8">
                  {confirmState.message}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => closeConfirm(false)}
                    className="flex-1 py-4 rounded-2xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-black uppercase tracking-widest hover:bg-zinc-700 dark:hover:bg-zinc-200 active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => closeConfirm(true)}
                    className="flex-1 py-4 rounded-2xl bg-amber-500 text-black font-black uppercase tracking-widest hover:bg-amber-400 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-glow-sm"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </BrowserRouter>
  );
}
