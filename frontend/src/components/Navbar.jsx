import { Link, useLocation, useNavigate } from "react-router-dom";
import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import io from "socket.io-client";
import api from "../api";
import SearchBar from "./SearchBar";
import {
  Menu,
  X,
  Sun,
  Moon,
  Heart,
  LogOut,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  UserPlus,
  LogIn,
} from "lucide-react";

const socket = io("http://localhost:5000");

export default function Navbar() {
  const { user, logout, setUser } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(
    localStorage.getItem("theme") === "dark",
  );
  const [unreadCount, setUnreadCount] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  /* ── Dark mode toggle ── */
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  /* ── Sync user ── */
  useEffect(() => {
    if (!user?._id) return;
    const syncUser = async () => {
      try {
        const { data } = await api.get("/auth/me");
        setUser(data);
      } catch {}
    };
    syncUser();
  }, [user?._id, setUser]);

  /* ── Unread messages ── */
  useEffect(() => {
    const canReceive =
      user &&
      (user.role === "host" ||
        user.role === "admin" ||
        user.role === "superadmin");
    if (canReceive) {
      socket.on("receive_message", () => {
        if (location.pathname !== "/host/chat") setUnreadCount((p) => p + 1);
      });
    }
    return () => socket.off("receive_message");
  }, [user, location.pathname]);

  useEffect(() => {
    if (location.pathname === "/host/chat") setUnreadCount(0);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  /* ── Scroll shrink ── */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHost = user?.role === "host";
  const isAdminOrSuper = user?.role === "admin" || user?.role === "superadmin";
  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  /* ── Active tab pill style ── */
  const tabActive = `bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/30`;
  const tabInactive = `text-zinc-500 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5`;

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 glass nav-elite h-20 ${
        scrolled ? "shadow-lg" : ""
      }`}
    >
      <div
        className={`w-full px-6 h-full transition-all duration-500`}
      >
        <div className="flex justify-between items-center h-full">
          {/* ── Logo + Theme ── */}
          <div className="flex items-center gap-3.5 flex-shrink-0">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative flex items-center justify-center">
                <img
                  src="/F Logo.png"
                  alt="FLEWW"
                  className="object-contain transition-all duration-500 group-hover:scale-110 w-9 h-9 drop-shadow-[0_6px_16px_rgba(245,158,11,0.35)]"
                />
                {/* Gold aura on hover */}
                <div className="absolute inset-0 bg-amber-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 scale-150" />
              </div>
              <div className="flex flex-col transition-all duration-500 hidden sm:flex -gap-0.5">
                <span className="font-black tracking-[0.12em] text-amber-500 leading-none transition-all duration-500 text-lg">
                  FLEWW<span className="text-amber-400">.</span>
                </span>
                <span className="text-[8px] font-black uppercase tracking-[0.3em] text-black/35 dark:text-white/35 animate-fade-in">
                  Luxury Stays
                </span>
              </div>
            </Link>

            {/* Dark / Light toggle */}
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-3 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-amber-500 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 transition-all duration-200 hover:scale-110 active:scale-95 hover:rotate-12 hover:shadow-amber-glow-sm"
              title="Toggle theme"
            >
              {isDark ? (
                <Sun className="w-[22px] h-[22px]" />
              ) : (
                <Moon className="w-[22px] h-[22px]" />
              )}
            </button>
          </div>

          {/* ── Desktop Search ── */}
          <div className="hidden md:flex flex-1 justify-center items-center h-full px-2">
            {location.pathname !== "/login" &&
              location.pathname !== "/register" && <SearchBar inNavbar />}
          </div>

          {/* ── Right Actions — Desktop ── */}
          <div className="hidden lg:flex items-center gap-3.5">
            {/* Wishlist icon */}
            <button
              onClick={() => navigate("/wishlist")}
              className="p-3 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 transition-all duration-200 hover:scale-110 active:scale-95 group hover:shadow-amber-glow-sm"
              title="Wishlist"
            >
              <Heart className="w-6 h-6 transition-all duration-200 group-hover:fill-amber-400 group-hover:text-amber-500" />
            </button>

            {!user ? (
              <div className="flex items-center gap-3 ml-1">
                <Link
                  to="/login"
                  className="px-5 py-2.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:text-black dark:hover:text-white hover:bg-black/05 dark:hover:bg-white/05 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary py-3 px-6 text-sm hover:shadow-amber-glow transition-all duration-200"
                >
                  Join Free
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-3 ml-1">
                {/* Tab pill group */}
                <div className="flex items-center gap-0.5 p-1.5 bg-black/05 dark:bg-white/05 rounded-2xl border border-black/06 dark:border-white/06">
                  <Link
                    to="/my-bookings"
                    className={`px-5 py-2 rounded-xl text-[13px] font-bold uppercase tracking-wide transition-all duration-200 ${
                      location.pathname === "/my-bookings"
                        ? tabActive
                        : tabInactive
                    }`}
                  >
                    Stays
                  </Link>
                  {(isAdminOrSuper || (isHost && user.isHostApproved)) && (
                    <Link
                      to="/host/chat"
                      className={`relative px-5 py-2 rounded-xl text-[13px] font-bold uppercase tracking-wide transition-all duration-200 ${
                        location.pathname === "/host/chat"
                          ? tabActive
                          : tabInactive
                      } ${unreadCount > 0 ? "comms-blink" : ""}`}
                    >
                      Chat
                      {unreadCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] text-black font-black animate-bounce ring-2 ring-white dark:ring-black">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  )}
                </div>

                {/* Admin panel button */}
                {isAdminOrSuper && (
                  <Link
                    to="/admin"
                    className="p-3 bg-black dark:bg-white text-white dark:text-black rounded-xl hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-amber-glow-sm shadow-sm group"
                    title="Admin Panel"
                  >
                    <ShieldCheck className="w-[20px] h-[20px]" />
                  </Link>
                )}

                {/* Host dashboard button */}
                {isHost && user.isHostApproved && (
                  <Link
                    to="/host-dashboard"
                    className="p-3 bg-black dark:bg-white text-white dark:text-black rounded-xl hover:bg-amber-500 dark:hover:bg-amber-500 dark:hover:text-white transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-amber-glow-sm shadow-sm"
                    title="Host Dashboard"
                  >
                    <LayoutDashboard className="w-[20px] h-[20px]" />
                  </Link>
                )}

                {/* Logout */}
                <button
                  onClick={logout}
                  className="p-3 text-zinc-500 dark:text-zinc-400 bg-black/05 dark:bg-white/06 rounded-xl hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-amber-glow-sm"
                  title="Logout"
                >
                  <LogOut className="w-[20px] h-[20px]" />
                </button>
              </div>
            )}
          </div>

          {/* ── Mobile Controls ── */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-amber-500 rounded-xl transition-all duration-200 hover:rotate-12 hover:shadow-amber-glow-sm"
            >
              {isDark ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
            <button
              onClick={toggleMobileMenu}
              className="p-2 text-zinc-900 dark:text-white hover:text-amber-500 dark:hover:text-amber-400 rounded-xl transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-amber-glow-sm"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Drawer ── */}
      <div
        className={`fixed inset-0 z-[110] lg:hidden transition-all duration-500 ${
          isMobileMenuOpen
            ? "opacity-100 visible"
            : "opacity-0 invisible pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          onClick={toggleMobileMenu}
        />

        {/* Drawer panel */}
        <div
          className={`absolute right-0 top-0 h-full w-[82%] max-w-xs bg-white dark:bg-black border-l-2 border-amber-500/25 shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Header */}
          <div className="flex justify-between items-center px-6 py-5 border-b border-black/06 dark:border-white/06">
            <span className="text-xl font-black dark:text-white tracking-tight">
              FLEWW<span className="text-amber-500">.</span>
            </span>
            <button
              onClick={toggleMobileMenu}
              className="p-2 rounded-xl hover:bg-black/05 dark:hover:bg-white/06 transition-all dark:text-white hover:scale-110 active:scale-90"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 flex flex-col h-[calc(100%-73px)]">
            <div className="flex-1 space-y-1 overflow-y-auto">
              {location.pathname !== "/login" &&
                location.pathname !== "/register" && <SearchBar inNavbar />}
              <div className="pt-4 space-y-0.5">
                {/* Nav items */}
                {[{ to: "/", label: "Home Stays", icon: null }].map(
                  ({ to, label }) => (
                    <Link
                      key={to}
                      to={to}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold dark:text-white transition-all duration-200 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:translate-x-1 ${
                        location.pathname === to
                          ? "bg-amber-500/08 text-amber-600 dark:text-amber-400"
                          : ""
                      }`}
                    >
                      {label}
                    </Link>
                  ),
                )}

                <Link
                  to="/wishlist"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold dark:text-white transition-all duration-200 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:translate-x-1"
                >
                  <Heart className="w-4.5 h-4.5 w-[18px] h-[18px]" /> Wishlist
                </Link>

                {user && (
                  <>
                    <Link
                      to="/my-bookings"
                      className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold dark:text-white transition-all duration-200 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:translate-x-1"
                    >
                      My Bookings
                    </Link>

                    {(isAdminOrSuper || (isHost && user.isHostApproved)) && (
                      <Link
                        to="/host/chat"
                        className={`flex items-center justify-between px-4 py-3 rounded-xl font-semibold dark:text-white transition-all duration-200 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:translate-x-1 ${unreadCount > 0 ? "comms-blink" : ""}`}
                      >
                        <div className="flex items-center gap-3">
                          <MessageSquare className="w-[18px] h-[18px]" /> Chat
                        </div>
                        {unreadCount > 0 && (
                          <span className="bg-amber-500 text-black text-[10px] px-2 py-0.5 rounded-full font-black">
                            {unreadCount}
                          </span>
                        )}
                      </Link>
                    )}

                    {isAdminOrSuper && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold dark:text-white transition-all duration-200 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:translate-x-1"
                      >
                        <ShieldCheck className="w-[18px] h-[18px]" /> Admin HQ
                      </Link>
                    )}

                    {isHost && user.isHostApproved && (
                      <Link
                        to="/host-dashboard"
                        className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold dark:text-white transition-all duration-200 hover:bg-amber-500/08 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:translate-x-1"
                      >
                        <LayoutDashboard className="w-[18px] h-[18px]" /> Host
                        HQ
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Footer buttons */}
            <div className="pt-4 border-t border-black/06 dark:border-white/06 space-y-2.5">
              {!user ? (
                <>
                  <Link
                    to="/login"
                    className="flex items-center justify-center gap-2 w-full p-3.5 rounded-xl border border-black/10 dark:border-white/10 font-bold dark:text-white hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400 transition-all duration-200"
                  >
                    <LogIn className="w-4 h-4" /> Login
                  </Link>
                  <Link
                    to="/register"
                    className="flex items-center justify-center gap-2 w-full p-3.5 rounded-xl btn-primary font-bold"
                  >
                    <UserPlus className="w-4 h-4" /> Join Fleww
                  </Link>
                </>
              ) : (
                <button
                  onClick={logout}
                  className="flex items-center justify-center gap-2 w-full p-3.5 rounded-xl bg-black/05 dark:bg-white/05 text-zinc-700 dark:text-zinc-300 font-bold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all duration-200"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
