import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import api from "../api";

const socket = io("http://localhost:5000");

export default function HostConcierge() {
  const [activeBookings, setActiveBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [message, setMessage] = useState("");
  const [chats, setChats] = useState({}); 
  const scrollRef = useRef(null);

  useEffect(() => {
    api.get("/properties/host-reservations").then((res) => {
      setActiveBookings(res.data);
    });

    socket.on("receive_message", (data) => {
      setChats((prev) => ({
        ...prev,
        [data.bookingId]: [...(prev[data.bookingId] || []), data],
      }));
    });

    return () => socket.off("receive_message");
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, selectedBooking]);

  const selectRoom = async (booking) => {
    setSelectedBooking(booking);
    socket.emit("join_adventure", booking._id);

    if (!chats[booking._id]) {
      try {
        const { data } = await api.get(`/messages/${booking._id}`);
        setChats(prev => ({
          ...prev,
          [booking._id]: data.map(m => ({
            text: m.text,
            sender: m.senderName || m.sender || "Guest",
            time: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            bookingId: m.booking
          }))
        }));
      } catch (err) {
        console.error("Failed to load room history", err);
      }
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!message.trim() || !selectedBooking) return;

    const msgData = {
      bookingId: selectedBooking._id,
      text: message,
      sender: "Host",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    socket.emit("send_message", msgData);
    
    try {
      await api.post("/messages", {
        bookingId: selectedBooking._id,
        text: message,
        sender: "Host"
      });
    } catch (err) {
      console.error("Database save failed");
    }

    setMessage("");
  };

  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-160px)] bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md rounded-[3rem] overflow-hidden border border-neutral-200/80 dark:border-neutral-800 shadow-2xl hover:shadow-amber-glow-sm transition-all">
      <div className="w-full lg:w-1/3 border-b lg:border-b-0 lg:border-r border-neutral-100 dark:border-neutral-800 p-6 sm:p-8 overflow-y-auto max-h-64 lg:max-h-none comms-scroll">
        <h2 className="text-xl sm:text-2xl font-black uppercase italic mb-6 sm:mb-8">Active <span className="text-amber-500">Chat</span></h2>
        <div className="space-y-4">
          {activeBookings.map((b) => (
            <button
              key={b._id}
              onClick={() => selectRoom(b)}
              className={`w-full text-left p-5 rounded-[2rem] transition-all border hover:-translate-y-0.5 hover:shadow-lg ${
                selectedBooking?._id === b._id 
                  ? "bg-amber-500 border-amber-500 text-black shadow-lg" 
                  : "bg-neutral-50 dark:bg-black border-transparent hover:border-amber-300/60 dark:hover:border-amber-500/30"
              }`}
            >
              <p className="text-[10px] font-black uppercase opacity-60">Stay #{b._id.slice(-5)}</p>
              <p className="font-bold text-sm truncate">{b.property?.title}</p>
              <p className="text-[9px] font-bold mt-1 uppercase opacity-50">{b.user?.name}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-neutral-50/50 dark:bg-black/20 min-h-[420px]">
        {selectedBooking ? (
          <>
            <div className="p-8 border-b border-neutral-100 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <h3 className="font-black uppercase italic text-sm">Chatting with {selectedBooking.user?.name}</h3>
              <p className="text-[10px] font-bold text-neutral-500 uppercase">{selectedBooking.property?.location}</p>
            </div>

            <div className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-6 comms-scroll">
              {(chats[selectedBooking._id] || []).map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.sender === "Host" ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[70%] p-4 rounded-3xl text-xs font-bold shadow-sm ${
                    msg.sender === "Host" ? "bg-neutral-900 text-white dark:bg-white dark:text-black rounded-tr-none" : "bg-amber-500 text-black rounded-tl-none"
                  }`}>
                    {msg.text}
                  </div>
                  <span className="text-[8px] font-black uppercase text-neutral-400 mt-2 px-2">{msg.time}</span>
                </div>
              ))}
              <div ref={scrollRef} />
            </div>

            <form onSubmit={sendReply} className="p-5 sm:p-8 bg-white dark:bg-neutral-900 flex gap-3">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your reply..."
                className="flex-1 bg-neutral-100 dark:bg-black border-none rounded-full px-8 py-4 text-xs outline-none focus:ring-2 ring-amber-500 dark:text-white"
              />
              <button className="bg-amber-500 text-black px-10 py-4 rounded-full font-black uppercase text-[10px] tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg hover:shadow-amber-glow-sm">
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-neutral-400 font-black uppercase italic tracking-tighter text-xl opacity-20">
            Select a mission to open comms
          </div>
        )}
      </div>
    </div>
  );
}
