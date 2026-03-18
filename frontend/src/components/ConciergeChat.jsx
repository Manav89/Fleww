import { useState, useEffect, useRef, useContext } from "react";
import io from "socket.io-client";
import { AuthContext } from "../context/AuthContext";
import api from "../api";
import { Send, X, MessageSquare, Sparkles } from "lucide-react";

const socket = io("http://localhost:5000", { autoConnect: false });

export default function ConciergeChat({
  bookingId,
  propertyTitle,
  inline = true,
  defaultOpen = false,
  showToggle = true,
  unreadState = null,
  onViewed,
}) {
  const { user } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [chatLog, setChatLog] = useState([]);
  const scrollRef = useRef(null);

  useEffect(() => {
    setIsOpen(defaultOpen);
  }, [bookingId, defaultOpen]);

  useEffect(() => {
    if (isOpen && bookingId) {
      socket.connect();
      socket.emit("join_adventure", bookingId);

      const fetchHistory = async () => {
        try {
          const { data } = await api.get(`/messages/${bookingId}`);
          setChatLog(data.map(m => ({
            text: m.text,
            sender: m.senderName || m.sender || "Guest",
            time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            bookingId: m.booking,
          })));
        } catch (err) {
          console.error("History fetch failed", err);
        }
      };

      fetchHistory();

      const handleReceive = (data) => {
        if (data.bookingId === bookingId) {
          setChatLog((prev) => [...prev, data]);
        }
      };

      socket.on("receive_message", handleReceive);

      return () => {
        socket.off("receive_message", handleReceive);
        socket.emit("leave_adventure", bookingId);
      };
    }
  }, [isOpen, bookingId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog]);

  useEffect(() => {
    if (isOpen && unreadState === "unread" && onViewed) {
      onViewed();
    }
  }, [isOpen, unreadState, onViewed]);

  const sendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim()) return;

    const msgData = {
      bookingId,
      text: message,
      sender: user?.name || "Guest",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    socket.emit("send_message", msgData);

    try {
      await api.post("/messages", {
        bookingId,
        text: message,
        sender: user?.name || "Guest",
      });
    } catch (err) {
      console.error("Persistence failed:", err);
    }
    setMessage("");
  };

  return (
    <div className={inline ? "w-full h-full flex flex-col" : "fixed bottom-8 right-8 z-[200]"}>
      {isOpen && (
        <div className={`${inline ? "w-full flex-1" : "w-80 h-[520px] mb-4"} flex flex-col overflow-hidden animate-fade-in
          bg-white/95 dark:bg-zinc-950/95
          border border-zinc-200/80 dark:border-zinc-800
          rounded-[2rem] shadow-2xl shadow-black/10 dark:shadow-black/50 hover:shadow-amber-glow-sm transition-all`}>
          
          {/* ── Header ── */}
          <div className="flex items-center justify-between px-5 py-4 bg-amber-500 dark:bg-amber-500 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-black/15 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-black" />
              </div>
              <div>
                <h3 className="text-black font-black uppercase text-xs tracking-widest leading-none">FLEWW Concierge</h3>
                <p className="text-black/60 text-[10px] font-bold uppercase truncate max-w-[140px] mt-0.5">
                  {propertyTitle || "Luxury Assistance"}
                </p>
              </div>
            </div>
            {!inline && (
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-black/15 flex items-center justify-center text-black hover:bg-black/25 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* ── Messages Feed ── */}
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 bg-zinc-50 dark:bg-zinc-950 comms-scroll">
            
            {chatLog.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-10 gap-3">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 dark:bg-amber-500/10 flex items-center justify-center">
                  <Sparkles className="w-7 h-7 text-amber-500" />
                </div>
                <p className="text-xs font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 max-w-[180px]">
                  Your concierge is ready. How can we assist you?
                </p>
              </div>
            )}

            {chatLog.map((msg, i) => {
              const isMe = msg.sender === user?.name;
              return (
                <div key={i} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                  {/* Bubble */}
                  <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm font-medium leading-relaxed transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                    isMe
                      /* Sent: Amber on both light and dark */
                      ? "bg-amber-500 text-black rounded-br-sm font-semibold"
                      /* Received: Distinct surface on both modes */
                      : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-bl-sm border border-zinc-100 dark:border-zinc-700"
                  }`}>
                    {msg.text}
                  </div>
                  {/* Meta */}
                  <div className="flex items-center gap-1.5 mt-1 px-1">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                      {isMe ? "You" : "Concierge"}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500">{msg.time}</span>
                  </div>
                </div>
              );
            })}
            <div ref={scrollRef} />
          </div>

          {/* ── Input Bar ── */}
          <form
            onSubmit={sendMessage}
            className="flex gap-2 p-3 bg-white dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800 shrink-0"
          >
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Message your concierge..."
              className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700
                rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white
                placeholder:text-zinc-400 dark:placeholder:text-zinc-500
                outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 hover:border-amber-300/50
                transition-all"
            />
            <button
              type="submit"
              className="w-11 h-11 rounded-xl bg-amber-500 text-black flex items-center justify-center
                hover:bg-amber-400 hover:scale-105 active:scale-95 transition-all shadow-md shadow-amber-500/20 shrink-0 hover:shadow-amber-glow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {showToggle && !inline && (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-16 h-16 rounded-[2rem] shadow-2xl flex items-center justify-center
            hover:scale-110 hover:-rotate-6 transition-all active:scale-95
            bg-amber-500 text-black group relative hover:shadow-amber-glow-sm"
        >
          {isOpen ? (
            <X className="w-7 h-7" />
          ) : (
            <div className="relative">
              <MessageSquare className="w-7 h-7" />
              {unreadState === "unread" && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full border-4 border-amber-500 animate-pulse shadow-lg" />
              )}
            </div>
          )}
          <div className="absolute inset-0 bg-white/20 rounded-[2rem] scale-0 group-hover:scale-100 transition-transform" />
        </button>
      )}
    </div>
  );
}
