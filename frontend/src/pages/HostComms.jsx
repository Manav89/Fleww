import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router-dom";
import io from "socket.io-client";
import api from "../api";
import { Send, Hash, Radio, MessageSquare, Mail, MapPin, ArrowLeft } from "lucide-react";

const socket = io("http://localhost:5000", { autoConnect: false });

export default function HostChat() {
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [message, setMessage] = useState("");
  const [chats, setChats] = useState({});
  const [messageStatus, setMessageStatus] = useState({});
  const scrollRef = useRef(null);
  const selectedBookingIdRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const res = await api.get("/bookings/reservations");
        setBookings(res.data);
      } catch (err) {
        console.error("Mission Log Fetch Error:", err);
      }
    };
    fetchReservations();

    socket.connect();
    socket.on("receive_message", (data) => {
      const bookingId = data.bookingId || data.booking;
      if (!bookingId) return;
      const isActive = selectedBookingIdRef.current === bookingId;
      setChats((prev) => ({
        ...prev,
        [bookingId]: [...(prev[bookingId] || []), { ...data, bookingId }],
      }));
      setMessageStatus((prev) => ({
        ...prev,
        [bookingId]: isActive ? "read" : "unread",
      }));
    });

    return () => {
      socket.off("receive_message");
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const autoSelectId = queryParams.get("id");
    if (autoSelectId && bookings.length > 0) {
      const found = bookings.find((b) => b._id === autoSelectId);
      if (found) selectAdventure(found);
    }
  }, [bookings, location.search]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, selectedBooking]);

  useEffect(() => {
    selectedBookingIdRef.current = selectedBooking?._id || null;
  }, [selectedBooking]);

  const selectAdventure = async (booking) => {
    setSelectedBooking(booking);
    socket.emit("join_adventure", booking._id);
    try {
      const res = await api.get(`/messages/${booking._id}`);
      setChats((prev) => ({
        ...prev,
        [booking._id]: res.data.map((m) => ({
          ...m,
          sender: m.sender || m.senderName || "Traveler",
          bookingId: m.bookingId || m.booking,
          time: m.time || new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        })),
      }));
      setMessageStatus((prev) => {
        if (res.data.length === 0) {
          const next = { ...prev };
          delete next[booking._id];
          return next;
        }
        return { ...prev, [booking._id]: "read" };
      });
    } catch (err) {
      console.error("Mission history sync failed", err);
    }
  };

  const sendReply = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || !selectedBooking) return;

    const msgData = {
      bookingId: selectedBooking._id,
      text: message,
      sender: "Concierge",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    socket.emit("send_message", msgData);
    try {
      await api.post("/messages", {
        bookingId: selectedBooking._id,
        text: message,
        sender: "Concierge",
      });
    } catch (err) {
      console.error("DB Sync Failure:", err);
    }
    setMessageStatus((prev) => ({
      ...prev,
      [selectedBooking._id]: "read",
    }));
    setMessage("");
  };

  return (
    <div className="w-full mx-auto pt-4 pb-2 px-4 md:px-10 h-screen flex flex-col overflow-hidden bg-gradient-to-br from-amber-50/70 via-white to-zinc-100 dark:from-black dark:via-zinc-950 dark:to-black">
      {/* ── Ultra Compact Header ── */}
      <div className="flex items-center justify-between gap-4 mb-2 animate-fade-in shrink-0">
        <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-amber-500/10 rounded flex items-center justify-center text-amber-500">
                  <Radio className="w-4 h-4 animate-pulse" />
              </div>
              <h1 className="text-lg md:text-xl font-black tracking-tighter uppercase italic leading-none">
                GUEST <span className="text-amber-500">CHAT.</span>
              </h1>
            </div>

            <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-zinc-100 dark:bg-zinc-800/50 rounded-full border border-zinc-200 dark:border-zinc-700">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[8px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                  Optimal
              </span>
            </div>
        </div>
        
        <div className="hidden sm:block text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest italic">
            Luxury Stays Concierge Interface
        </div>
      </div>

      <div className="flex-1 flex gap-10 min-h-0 animate-fade-in mb-0">
        
        {/* ── Sidebar: Active Channels ── */}
        <div className="w-[500px] flex flex-col shrink-0 hidden lg:flex">
          <div className="premium-card bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md flex-1 flex flex-col border border-zinc-200/70 dark:border-zinc-800/80 overflow-hidden shadow-2xl hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30 transition-all duration-300">
            <div className="px-6 py-3 border-b border-zinc-100/80 dark:border-zinc-800/80 shrink-0">
               <div className="flex items-center justify-between mb-2">
                 <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-600/80">Active Channels</h3>
                 <span className="text-[8px] font-bold px-2 py-0.5 bg-amber-50 dark:bg-amber-500/10 rounded-lg text-amber-600 dark:text-amber-300 border border-amber-200/60 dark:border-amber-500/20">
                   {bookings.length} Guests
                 </span>
               </div>
               <div className="relative">
                  <input
                    placeholder="Filter Guests..."
                    className="w-full bg-white/80 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-lg py-1.5 px-3 text-[10px] font-bold outline-none focus:ring-2 focus:ring-amber-500/40 dark:text-white transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                  />
               </div>
            </div>
            <div className="flex-1 overflow-y-auto comms-scroll px-6 py-4 space-y-4">
              {bookings.map((b) => (
                <button
                  key={b._id}
                  onClick={() => selectAdventure(b)}
                  className={`w-full text-left p-5 rounded-[1.5rem] transition-all duration-300 group relative overflow-hidden hover:-translate-y-0.5 hover:shadow-lg ${
                    selectedBooking?._id === b._id
                      ? "bg-amber-500 text-black shadow-lg shadow-amber-500/30 scale-[1.01]"
                      : "bg-white/90 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-amber-500/50"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1.5 relative z-10">
                    <span className={`text-[8px] font-black uppercase tracking-widest ${selectedBooking?._id === b._id ? "text-black/60" : "text-zinc-400 dark:text-zinc-500"}`}>
                      #{b._id.slice(-6).toUpperCase()}
                    </span>
                    {(() => {
                      const hasChat = (chats[b._id]?.length || 0) > 0;
                      const status = messageStatus[b._id];
                      if (!hasChat || !status) return null;
                      const dotTone = status === "unread" ? "bg-emerald-500" : "bg-black";
                      return <div className={`w-1.5 h-1.5 rounded-full ${dotTone}`} />;
                    })()}
                  </div>
                  <p className={`font-black text-sm uppercase italic truncate relative z-10 ${selectedBooking?._id === b._id ? "text-black" : "text-zinc-900 dark:text-white"}`}>
                    {b.property?.title}
                  </p>
                  <p className={`text-[10px] font-bold mt-1 relative z-10 ${selectedBooking?._id === b._id ? "text-black/80" : "text-zinc-500 dark:text-zinc-400"}`}>
                    {b.user?.name}
                  </p>
                </button>
              ))}
              <div className="h-[150px] shrink-0" />
            </div>
          </div>
        </div>

        {/* ── Main: Transmissions ── */}
        <div className="flex-1 min-w-0">
          <div className="premium-card h-full flex flex-col border border-zinc-200/70 dark:border-zinc-800 overflow-hidden shadow-2xl bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md hover:shadow-amber-glow-sm hover:ring-1 hover:ring-amber-400/30 transition-all duration-300">
            {selectedBooking ? (
              <>
                {/* Compact Chat Header */}
                <div className="px-6 py-3 border-b border-zinc-200/80 dark:border-zinc-800 shrink-0 bg-white/90 dark:bg-zinc-950/90">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shadow-inner">
                          <MessageSquare className="w-5 h-5 text-amber-500" />
                       </div>
                       <div>
                          <h2 className="text-lg font-black uppercase italic tracking-tighter text-zinc-900 dark:text-white leading-none">
                            {selectedBooking.user?.name}
                          </h2>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                              <div className="flex items-center gap-1 text-[9px] font-black uppercase text-amber-500">
                                 <MapPin className="w-2.5 h-2.5 text-amber-500" /> {selectedBooking.property?.title}
                              </div>
                             <div className="flex items-center gap-1 text-[9px] font-black uppercase text-zinc-400 dark:text-zinc-500">
                                <Mail className="w-2.5 h-2.5 text-zinc-400 dark:text-zinc-500" /> {selectedBooking.user?.email}
                             </div>
                          </div>
                       </div>
                    </div>
                    <Link to="/reservations" className="h-8 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:bg-amber-500 hover:text-black dark:hover:bg-amber-500 dark:hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm group hover:shadow-amber-glow-sm hover:ring-amber-400/30">
                       <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> Records
                    </Link>
                  </div>
                </div>

                {/* Feed (Matching ConciergeChat.jsx) */}
                <div className="flex-1 overflow-y-auto comms-scroll px-6 py-8 md:px-10 space-y-6 bg-gradient-to-b from-white via-amber-50/40 to-zinc-50 dark:from-zinc-950 dark:via-black dark:to-zinc-950">
                  {(chats[selectedBooking._id] || []).map((msg, i) => {
                    const isHost = msg.sender === "Concierge";
                    return (
                      <div
                        key={i}
                        className={`flex flex-col ${isHost ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[80%] px-6 py-4 rounded-2xl text-base font-medium leading-relaxed transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                            isHost
                              ? "bg-amber-500 text-black rounded-br-sm font-semibold shadow-md shadow-amber-500/10"
                              : "bg-white/95 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-bl-sm border border-zinc-200/80 dark:border-zinc-700 shadow-sm"
                          }`}
                        >
                          {msg.text}
                        </div>
                        <div className="flex items-center gap-1.5 mt-2 px-1">
                           <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                             {isHost ? "You" : msg.sender}
                           </span>
                           <span className="text-zinc-300 dark:text-zinc-700">·</span>
                           <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500">{msg.time}</span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="h-[150px] shrink-0" />
                  <div ref={scrollRef} />
                </div>

                {/* Input */}
                <form onSubmit={sendReply} className="p-4 md:p-6 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 shrink-0">
                  <div className="flex gap-3 max-w-4xl mx-auto">
                    <input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type your message to traveler..."
                      className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700
                        rounded-xl px-6 py-4 text-base text-zinc-900 dark:text-white
                        placeholder:text-zinc-400 dark:placeholder:text-zinc-500
                        outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500
                        transition-all"
                    />
                    <button
                      type="submit"
                      className="rounded-xl px-8 py-3.5 bg-amber-500 text-black font-black uppercase tracking-widest text-xs
                        flex items-center gap-2 hover:bg-amber-400 hover:scale-105 active:scale-95 transition-all shadow-md shadow-amber-500/20 shrink-0"
                    >
                       Send <Send className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center bg-zinc-50 dark:bg-zinc-950">
                <div className="w-20 h-20 bg-amber-500/10 dark:bg-amber-500/10 rounded-[2.5rem] flex items-center justify-center mb-8">
                   <Hash className="w-8 h-8 text-amber-500" />
                </div>
                <h3 className="text-xl font-black uppercase italic tracking-tighter text-zinc-900 dark:text-white mb-2">No Active Thread Selected</h3>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium italic max-w-xs">
                  Select a past or current guest from the active channels to begin correspondence.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
