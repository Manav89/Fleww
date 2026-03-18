import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function SearchBar({ inNavbar = false }) {
  const navigate = useNavigate();
  const [activeSegment, setActiveSegment] = useState(null);
  const [searchWhere, setSearchWhere] = useState("");
  const [guests, setGuests] = useState({
    adults: 1,
    children: 0,
    infants: 0,
    pets: 0,
  });
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const [whenMode, setWhenMode] = useState("dates");
  const [flexDurations, setFlexDurations] = useState([]);
  const [flexMonths, setFlexMonths] = useState([]);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const searchBarRef = useRef(null);
  const monthScrollRef = useRef(null);

  const toYmd = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const parseYmd = (value) => {
    if (!value) return null;
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };

  const clearIfEmpty = (value) => (value ? value : "");

  const applySearch = () => {
    const totalGuests = guests.adults + guests.children;
    const payload = {
      where: clearIfEmpty(searchWhere),
      checkIn: clearIfEmpty(dateRange.start),
      checkOut: clearIfEmpty(dateRange.end),
      guests: totalGuests,
      details: guests,
      flexible: {
        durations: flexDurations,
        months: flexMonths,
      },
    };

    localStorage.setItem("fleww_search", JSON.stringify(payload));
    setActiveSegment(null);

    const params = new URLSearchParams();
    if (payload.where) params.set("where", payload.where);
    if (payload.checkIn) params.set("checkIn", payload.checkIn);
    if (payload.checkOut) params.set("checkOut", payload.checkOut);
    if (totalGuests > 0) params.set("guests", totalGuests);

    const queryString = params.toString();
    navigate(queryString ? `/?${queryString}` : "/");
  };

  const toggleSegment = (segment) => {
    if (segment === "when") {
      setWhenMode("dates");
    }
    setActiveSegment((prev) => (prev === segment ? null : segment));
  };
  useEffect(() => {
    const saved = localStorage.getItem("fleww_search");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (parsed?.where) setSearchWhere(parsed.where);
      if (parsed?.details) {
        setGuests(parsed.details);
      } else if (parsed?.guests) {
        setGuests({
          adults: Number(parsed.guests),
          children: 0,
          infants: 0,
          pets: 0,
        });
      }
      if (parsed?.checkIn || parsed?.checkOut) {
        setDateRange({
          start: parsed?.checkIn || "",
          end: parsed?.checkOut || "",
        });
      }
      if (parsed?.flexible?.durations) {
        setFlexDurations(parsed.flexible.durations);
      }
      if (parsed?.flexible?.months) {
        setFlexMonths(parsed.flexible.months);
      }
    } catch (err) {
      // Ignore invalid storage content
    }
  }, []);

  useEffect(() => {
    if (!activeSegment) return;

    const handleOutsideClick = (event) => {
      if (
        searchBarRef.current &&
        !searchBarRef.current.contains(event.target)
      ) {
        setActiveSegment(null);
      }
    };

    const handleScroll = () => {
      setActiveSegment(null);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [activeSegment]);

  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const buildCalendar = (monthDate) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const firstWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const slots = [];
    for (let i = 0; i < firstWeekday; i += 1) slots.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      slots.push(new Date(year, month, day));
    }
    const weeks = [];
    for (let i = 0; i < slots.length; i += 7) {
      weeks.push(slots.slice(i, i + 7));
    }
    return {
      label: firstDay.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      weeks,
    };
  };

  const handleDateSelect = (date) => {
    if (!date) return;
    if (date < todayStart) return;
    const selected = toYmd(date);
    const startDate = parseYmd(dateRange.start);
    const endDate = parseYmd(dateRange.end);

    if (!startDate || (startDate && endDate)) {
      setDateRange({ start: selected, end: "" });
      return;
    }

    if (date < startDate) {
      setDateRange({ start: selected, end: "" });
      return;
    }

    if (date.getTime() === startDate.getTime()) {
      setDateRange({ start: selected, end: "" });
      return;
    }

    setDateRange({ start: dateRange.start, end: selected });
  };

  const applyQuickRange = (startDate, endDate) => {
    setDateRange({
      start: startDate ? toYmd(startDate) : "",
      end: endDate ? toYmd(endDate) : "",
    });
  };

  const getWeekendRange = (offsetWeeks = 0) => {
    const base = new Date(todayStart);
    const day = base.getDay();
    const daysUntilSaturday = (6 - day + 7) % 7;
    const start = new Date(base);
    start.setDate(base.getDate() + daysUntilSaturday + offsetWeeks * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 2);
    return { start, end };
  };

  const getNextWeekRange = () => {
    const base = new Date(todayStart);
    const day = base.getDay();
    const daysUntilMonday = (8 - day) % 7;
    const start = new Date(base);
    start.setDate(
      base.getDate() + (daysUntilMonday === 0 ? 7 : daysUntilMonday),
    );
    const end = new Date(start);
    end.setDate(start.getDate() + 7);
    return { start, end };
  };

  const getMonthRange = (offsetMonths = 0) => {
    const base = new Date(
      todayStart.getFullYear(),
      todayStart.getMonth() + offsetMonths,
      1,
    );
    const start = new Date(base);
    const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    if (offsetMonths === 0) start.setDate(todayStart.getDate());
    return { start, end };
  };

  const toggleValue = (list, value) =>
    list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];

  const upcomingMonths = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(
      todayStart.getFullYear(),
      todayStart.getMonth() + index,
      1,
    );
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      month: date.toLocaleDateString("en-US", { month: "long" }),
      year: date.getFullYear(),
    };
  });

  const leftCalendar = buildCalendar(monthCursor);
  const rightCalendar = buildCalendar(
    new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1),
  );
  const selectedStart = parseYmd(dateRange.start);
  const selectedEnd = parseYmd(dateRange.end);

  const updateMonthScrollState = () => {
    const node = monthScrollRef.current;
    if (!node) return;
    const { scrollLeft, scrollWidth, clientWidth } = node;
    setCanScrollLeft(scrollLeft > 2);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2);
  };

  const scrollMonthsBy = (delta) => {
    const node = monthScrollRef.current;
    if (!node) return;
    node.scrollBy({ left: delta, behavior: "smooth" });
  };

  useEffect(() => {
    if (activeSegment !== "when" || whenMode !== "flexible") return;
    requestAnimationFrame(updateMonthScrollState);
  }, [activeSegment, whenMode, flexMonths]);

  const formatShortDate = (value) => {
    const date = parseYmd(value);
    if (!date) return "";
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };

  const formatWhenLine = () => {
    if (dateRange.start || dateRange.end) {
      const start = formatShortDate(dateRange.start);
      const end = formatShortDate(dateRange.end);
      return start && end ? `${start} - ${end}` : start || end;
    }
    if (flexDurations.length || flexMonths.length) {
      const duration = flexDurations[0];
      const months = flexMonths.slice(0, 2).map((key) => {
        const [year, month] = key.split("-").map(Number);
        if (!year || !month) return key;
        return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
          month: "short",
        });
      });
      if (duration && months.length)
        return `${duration} · ${months.join(", ")}`;
      if (duration) return duration;
      if (months.length) return months.join(", ");
      return "Flexible";
    }
    return "Add dates";
  };

  const whereLine = searchWhere || "Anywhere";
  const totalGuests = guests.adults + guests.children;
  const whoLine =
    totalGuests > 0
      ? `${totalGuests} Guest${totalGuests > 1 ? "s" : ""}${guests.infants > 0 ? `, ${guests.infants} Infant${guests.infants > 1 ? "s" : ""}` : ""}${guests.pets > 0 ? `, ${guests.pets} Pet${guests.pets > 1 ? "s" : ""}` : ""}`
      : "Add guests";
  const whenLine = formatWhenLine();
  return (
    <div
      className={
        inNavbar
          ? "w-full h-full flex items-center justify-center"
          : "flex w-full justify-center"
      }
    >
      <style>{`
        @keyframes tap {
          0% { transform: scale(1); }
          50% { transform: scale(1.03); }
          100% { transform: scale(1); }
        }
        .seg-active {
          color: #111827;
          background: rgba(245,158,11,0.18);
          box-shadow: inset 0 0 0 1px rgba(245,158,11,0.45), 0 18px 40px rgba(245,158,11,0.35);
        }
        .dark .seg-active {
          color: #ffffff;
          background: rgba(245,158,11,0.28);
          box-shadow: inset 0 0 0 1px rgba(245,158,11,0.55), 0 18px 40px rgba(245,158,11,0.4);
        }
        .seg-tap {
          animation: tap 0.35s ease;
        }
        .seg-box {
          border-radius: 9999px;
          padding: 0 1.25rem;
          height: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 240ms ease, box-shadow 240ms ease, background-color 240ms ease;
        }
        .seg-box:hover:not(.seg-active) {
          transform: translateY(-1px) scale(1.04);
          background-color: rgba(59,130,246,0.12);
          box-shadow: 0 20px 44px rgba(59,130,246,0.35);
        }
        .seg-box:has(.seg-active) {
          color: #111827;
          background: rgba(245,158,11,0.18);
          box-shadow: inset 0 0 0 1px rgba(245,158,11,0.45), 0 18px 40px rgba(245,158,11,0.35);
        }
        .dark .seg-box:has(.seg-active) {
          color: #ffffff;
          background: rgba(245,158,11,0.28);
          box-shadow: inset 0 0 0 1px rgba(245,158,11,0.55), 0 18px 40px rgba(245,158,11,0.4);
        }
        .dark .seg-box:hover:not(.seg-active) {
          background-color: rgba(59,130,246,0.2);
        }
        .seg-box:hover {
          transform-origin: center;
        }
        .seg-row:hover .seg-sep {
          opacity: 0;
        }
        .seg-has-active .seg-sep {
          opacity: 0;
        }
        .when-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(245,158,11,0.65) transparent;
          overscroll-behavior: contain;
        }
        .when-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .when-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .when-scroll::-webkit-scrollbar-button {
          display: none;
          height: 0;
          width: 0;
        }
        .when-scroll::-webkit-scrollbar-thumb {
          background: rgba(245,158,11,0.45);
          border-radius: 9999px;
          border: 0;
          background-clip: padding-box;
        }
        .when-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(245,158,11,0.75);
          background-clip: padding-box;
        }
        .month-scroll {
          scroll-snap-type: x mandatory;
          scroll-padding: 8px;
        }
        .month-card {
          scroll-snap-align: center;
        }
      `}</style>
      <div className="flex flex-col md:flex-row items-stretch md:items-center w-full gap-0 md:gap-0 h-[56px]">
        <div
          ref={searchBarRef}
          className="relative w-full h-full max-w-[1280px]"
        >
          <div
            className={`group w-full rounded-[2rem] md:rounded-full bg-white dark:bg-neutral-950 shadow-[0_16px_50px_rgba(0,0,0,0.16)] transition-all duration-300 overflow-hidden hover:shadow-amber-glow-sm ${
              "h-[56px]"
            }`}
          >
            <div className="w-full h-full rounded-[1.8rem] md:rounded-full flex flex-col md:flex-row items-stretch md:items-center p-0">
              <div
                className={`seg-row flex-1 h-full flex items-stretch justify-center text-[13px] sm:text-[15px] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.15em] text-neutral-600 dark:text-neutral-300 ${
                  activeSegment ? "seg-has-active" : ""
                }`}
              >
                <div className="seg-options grid grid-cols-3 items-stretch gap-0 w-full h-full max-w-[1120px]">
                  <span className="seg-wrap relative inline-flex items-stretch w-full">
                    <button
                      type="button"
                      onClick={() => toggleSegment("where")}
                      className={`seg-box w-full transition-colors ${activeSegment === "where" ? "seg-active seg-tap" : "hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <span className="flex flex-col items-center leading-tight">
                        <span>Where</span>
                        <span className="text-[10px] sm:text-[11px] font-bold normal-case tracking-normal text-neutral-500 dark:text-neutral-300">
                          {whereLine}
                        </span>
                      </span>
                    </button>
                  </span>
                  <span className="seg-wrap relative inline-flex items-stretch w-full">
                    <button
                      type="button"
                      onClick={() => toggleSegment("when")}
                      className={`seg-box w-full transition-colors ${activeSegment === "when" ? "seg-active seg-tap" : "hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <span className="flex flex-col items-center leading-tight">
                        <span>When</span>
                        <span className="text-[10px] sm:text-[11px] font-bold normal-case tracking-normal text-neutral-500 dark:text-neutral-300">
                          {whenLine}
                        </span>
                      </span>
                    </button>
                  </span>
                  <span className="seg-wrap inline-flex items-stretch justify-center w-full">
                    <span
                      className={`seg-box w-full inline-flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 hover:text-neutral-900 dark:hover:text-white ${
                        activeSegment === "who" ? "seg-active" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSegment("who")}
                        className={`flex-1 text-center ${activeSegment === "who" ? "seg-tap" : ""}`}
                      >
                        <span className="flex flex-col items-center leading-tight">
                          <span>Who</span>
                          <span className="text-[10px] sm:text-[11px] font-bold normal-case tracking-normal text-neutral-500 dark:text-neutral-300">
                            {whoLine}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={applySearch}
                        className="h-[36px] w-[36px] ml-1 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 flex items-center justify-center transition-all shadow-[0_12px_26px_rgba(0,0,0,0.2)] ring-1 ring-neutral-900/10 dark:ring-white/20 hover:shadow-amber-glow-sm"
                        aria-label="Search"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-[18px] h-[18px]"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M21 21l-4.35-4.35m1.85-5.4a7.25 7.25 0 11-14.5 0 7.25 7.25 0 0114.5 0z"
                          />
                        </svg>
                      </button>
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {activeSegment === "where" && (
            <div className="absolute left-0 right-0 mt-3 rounded-3xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-[0_25px_70px_rgba(0,0,0,0.28)] p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-black uppercase tracking-wider text-neutral-500">
                  Destinations
                </p>
                <button
                  type="button"
                  onClick={() => setSearchWhere("")}
                  className="text-[10px] font-black uppercase tracking-widest text-neutral-500 hover:text-amber-500 transition-colors"
                >
                  Clear
                </button>
              </div>
              <div className="mb-3">
                <input
                  type="text"
                  value={searchWhere}
                  onChange={(e) => setSearchWhere(e.target.value)}
                  placeholder="Anywhere"
                  className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-4 py-3 text-sm font-semibold text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  "Goa",
                  "Mumbai",
                  "Delhi",
                  "Bangalore",
                  "Jaipur",
                  "Hyderabad",
                ].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSearchWhere(city)}
                    className={`text-left px-4 py-2 rounded-xl border text-sm font-semibold transition-all hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.18)] ${
                      searchWhere === city
                        ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white shadow-[0_12px_26px_rgba(0,0,0,0.18)]"
                        : "border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800"
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSegment === "when" && (
            <div className="when-scroll absolute left-0 right-0 mt-3 rounded-3xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-[0_28px_80px_rgba(0,0,0,0.3)] p-4 sm:p-6 min-h-[420px] max-h-[74vh] overflow-y-auto">
              <div className="flex flex-col sm:flex-row items-center justify-between mb-5 gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWhenMode("dates")}
                    className={`px-6 py-3 rounded-full text-[12px] font-black uppercase tracking-widest transition-all duration-300 ease-out ${
                      whenMode === "dates"
                        ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-[0_12px_28px_rgba(0,0,0,0.22)]"
                        : "border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white hover:shadow-[0_10px_22px_rgba(0,0,0,0.14)]"
                    }`}
                  >
                    Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => setWhenMode("flexible")}
                    className={`px-6 py-3 rounded-full text-[12px] font-black uppercase tracking-widest transition-all duration-300 ease-out ${
                      whenMode === "flexible"
                        ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-[0_12px_28px_rgba(0,0,0,0.22)]"
                        : "border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white hover:shadow-[0_10px_22px_rgba(0,0,0,0.14)]"
                    }`}
                  >
                    Flexible
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDateRange({ start: "", end: "" });
                    setFlexDurations([]);
                    setFlexMonths([]);
                  }}
                  className="text-[10px] font-black uppercase tracking-widest text-neutral-500 hover:text-amber-500 transition-colors"
                >
                  Clear
                </button>
              </div>
              {whenMode === "dates" ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <button
                      type="button"
                      onClick={() =>
                        setMonthCursor(
                          new Date(
                            monthCursor.getFullYear(),
                            monthCursor.getMonth() - 1,
                            1,
                          ),
                        )
                      }
                      className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      aria-label="Previous month"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        className="w-4 h-4 mx-auto"
                        fill="currentColor"
                      >
                        <path d="M12.78 15.53a.75.75 0 01-1.06 0l-4.5-4.5a.75.75 0 010-1.06l4.5-4.5a.75.75 0 111.06 1.06L8.31 10l4.47 4.47a.75.75 0 010 1.06z" />
                      </svg>
                    </button>

                    <div className="flex items-center gap-8 text-center">
                      <div className="text-sm font-black uppercase tracking-widest text-neutral-700 dark:text-neutral-200">
                        {leftCalendar.label}
                      </div>
                      <div className="text-sm font-black uppercase tracking-widest text-neutral-700 dark:text-neutral-200">
                        {rightCalendar.label}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setMonthCursor(
                          new Date(
                            monthCursor.getFullYear(),
                            monthCursor.getMonth() + 1,
                            1,
                          ),
                        )
                      }
                      className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      aria-label="Next month"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        className="w-4 h-4 mx-auto"
                        fill="currentColor"
                      >
                        <path d="M7.22 4.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 010 1.06l-4.5 4.5a.75.75 0 11-1.06-1.06L11.69 10 7.22 5.53a.75.75 0 010-1.06z" />
                      </svg>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-5 place-items-center">
                    {[leftCalendar, rightCalendar].map((calendar) => (
                      <div key={calendar.label} className="space-y-3">
                        <div className="grid grid-cols-7 text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                          {[
                            "Sun",
                            "Mon",
                            "Tue",
                            "Wed",
                            "Thu",
                            "Fri",
                            "Sat",
                          ].map((day) => (
                            <span key={day} className="text-center py-1">
                              {day}
                            </span>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {calendar.weeks.flat().map((day, index) => {
                            if (!day) {
                              return (
                                <span key={`empty-${index}`} className="h-10" />
                              );
                            }

                            const isDisabled = day < todayStart;
                            const dayYmd = toYmd(day);
                            const isStart =
                              selectedStart && dayYmd === toYmd(selectedStart);
                            const isEnd =
                              selectedEnd && dayYmd === toYmd(selectedEnd);
                            const isInRange =
                              selectedStart &&
                              selectedEnd &&
                              day > selectedStart &&
                              day < selectedEnd;

                            return (
                              <button
                                key={dayYmd}
                                type="button"
                                onClick={() => handleDateSelect(day)}
                                disabled={isDisabled}
                                className={`h-10 w-10 rounded-full text-sm font-semibold transition-all ${
                                  isDisabled
                                    ? "text-neutral-300 dark:text-neutral-700 cursor-not-allowed"
                                    : "hover:-translate-y-1 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                                } ${
                                  isStart || isEnd
                                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-[0_12px_28px_rgba(0,0,0,0.22)]"
                                    : isInRange
                                      ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200"
                                      : "text-neutral-700 dark:text-neutral-200 hover:bg-amber-50 dark:hover:bg-neutral-800/70"
                                }`}
                              >
                                {day.getDate()}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[11px] font-black uppercase tracking-wider text-neutral-500">
                      Quick Picks
                    </p>
                    {dateRange.start && (
                      <button
                        type="button"
                        onClick={() => setDateRange({ start: "", end: "" })}
                        className="text-[10px] font-black uppercase tracking-widest text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 place-items-center">
                    <button
                      type="button"
                      onClick={() => {
                        const { start, end } = getWeekendRange(0);
                        applyQuickRange(start, end);
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 transition-all hover:-translate-y-1 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                    >
                      This weekend
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const { start, end } = getWeekendRange(1);
                        applyQuickRange(start, end);
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 transition-all hover:-translate-y-1 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                    >
                      Next weekend
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const { start, end } = getNextWeekRange();
                        applyQuickRange(start, end);
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 transition-all hover:-translate-y-1 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                    >
                      Next week
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const { start, end } = getMonthRange(0);
                        applyQuickRange(start, end);
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 transition-all hover:-translate-y-1 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                    >
                      This month
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const { start, end } = getMonthRange(1);
                        applyQuickRange(start, end);
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 transition-all hover:-translate-y-1 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                    >
                      Next month
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickRange(null, null)}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)]"
                    >
                      Anytime
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col items-center text-center">
                    <p className="text-[12px] font-black uppercase tracking-wider text-neutral-500 mb-4">
                      How long would you like to stay?
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      {["Weekend", "Week", "Month"].map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() =>
                            setFlexDurations((prev) =>
                              prev.includes(option) ? [] : [option],
                            )
                          }
                          className={`px-6 py-2 rounded-full border text-[12px] font-bold transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_12px_26px_rgba(0,0,0,0.16)] ${
                            flexDurations.includes(option)
                              ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white"
                              : "border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800"
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[12px] font-black uppercase tracking-wider text-neutral-500 mb-4">
                      When do you want to go?
                    </p>
                    <div className="relative">
                      {canScrollLeft && (
                        <button
                          type="button"
                          onClick={() => scrollMonthsBy(-320)}
                          className="absolute -left-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 shadow-lg hover:bg-amber-50 dark:hover:bg-neutral-800 transition-colors"
                          aria-label="Scroll months left"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="w-4 h-4 mx-auto"
                            fill="currentColor"
                          >
                            <path d="M12.78 15.53a.75.75 0 01-1.06 0l-4.5-4.5a.75.75 0 010-1.06l4.5-4.5a.75.75 0 111.06 1.06L8.31 10l4.47 4.47a.75.75 0 010 1.06z" />
                          </svg>
                        </button>
                      )}
                      {canScrollRight && (
                        <button
                          type="button"
                          onClick={() => scrollMonthsBy(320)}
                          className="absolute -right-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 shadow-lg hover:bg-amber-50 dark:hover:bg-neutral-800 transition-colors"
                          aria-label="Scroll months right"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="w-4 h-4 mx-auto"
                            fill="currentColor"
                          >
                            <path d="M7.22 4.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 010 1.06l-4.5 4.5a.75.75 0 11-1.06-1.06L11.69 10 7.22 5.53a.75.75 0 010-1.06z" />
                          </svg>
                        </button>
                      )}
                      <div
                        ref={monthScrollRef}
                        onScroll={updateMonthScrollState}
                        className="month-scroll overflow-x-auto no-scrollbar pb-4 px-2"
                      >
                        <div className="flex gap-4">
                          {upcomingMonths.map((month) => (
                            <button
                              key={month.key}
                              type="button"
                              onClick={() =>
                                setFlexMonths((prev) =>
                                  toggleValue(prev, month.key),
                                )
                              }
                              className={`month-card shrink-0 w-[170px] px-4 py-4 rounded-2xl border text-[12px] font-bold transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.18)] ${
                                flexMonths.includes(month.key)
                                  ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white"
                                  : "border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-amber-300 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800"
                              }`}
                            >
                              <div className="flex flex-col items-center text-center gap-2">
                                <svg
                                  viewBox="0 0 24 24"
                                  className="w-10 h-10"
                                  fill="currentColor"
                                >
                                  <path d="M7 2a1 1 0 011 1v1h8V3a1 1 0 112 0v1h1.5A2.5 2.5 0 0122 6.5v12A2.5 2.5 0 0119.5 21h-15A2.5 2.5 0 012 18.5v-12A2.5 2.5 0 014.5 4H6V3a1 1 0 011-1zm12.5 6h-15a.5.5 0 00-.5.5V18.5a.5.5 0 00.5.5h15a.5.5 0 00.5-.5V8.5a.5.5 0 00-.5-.5z" />
                                </svg>
                                <span className="text-sm font-black uppercase tracking-widest">
                                  {month.month}
                                </span>
                                <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                                  {month.year}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSegment === "who" && (
            <div className="absolute left-0 right-0 mt-3 rounded-3xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-[0_25px_70px_rgba(0,0,0,0.28)] p-4 sm:p-5">
              <div className="flex flex-col items-center justify-between mb-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-neutral-500 w-full text-left">
                  Guests
                </p>
              </div>

              <div className="space-y-6 pt-2">
                {/* Adults */}
                <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
                  <div className="flex flex-col">
                    <span className="text-sm font-black dark:text-white">
                      Adults
                    </span>
                    <span className="text-[11px] font-bold text-neutral-400">
                      Ages 13 or above
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          adults: Math.max(1, prev.adults - 1),
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-30"
                      disabled={guests.adults <= 1}
                    >
                      <span className="text-xl font-light leading-none">−</span>
                    </button>
                    <span className="w-4 text-center text-sm font-black dark:text-white">
                      {guests.adults}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          adults: prev.adults + 1,
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <span className="text-xl font-light leading-none">+</span>
                    </button>
                  </div>
                </div>

                {/* Children */}
                <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
                  <div className="flex flex-col">
                    <span className="text-sm font-black dark:text-white">
                      Children
                    </span>
                    <span className="text-[11px] font-bold text-neutral-400">
                      Ages 2–12
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          children: Math.max(0, prev.children - 1),
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-30"
                      disabled={guests.children <= 0}
                    >
                      <span className="text-xl font-light leading-none">−</span>
                    </button>
                    <span className="w-4 text-center text-sm font-black dark:text-white">
                      {guests.children}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          children: prev.children + 1,
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <span className="text-xl font-light leading-none">+</span>
                    </button>
                  </div>
                </div>

                {/* Infants */}
                <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
                  <div className="flex flex-col">
                    <span className="text-sm font-black dark:text-white">
                      Infants
                    </span>
                    <span className="text-[11px] font-bold text-neutral-400">
                      Under 2
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          infants: Math.max(0, prev.infants - 1),
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-30"
                      disabled={guests.infants <= 0}
                    >
                      <span className="text-xl font-light leading-none">−</span>
                    </button>
                    <span className="w-4 text-center text-sm font-black dark:text-white">
                      {guests.infants}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          infants: prev.infants + 1,
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <span className="text-xl font-light leading-none">+</span>
                    </button>
                  </div>
                </div>

                {/* Pets */}
                <div className="flex items-center justify-between pb-2">
                  <div className="flex flex-col">
                    <span className="text-sm font-black dark:text-white">
                      Pets
                    </span>
                    <span className="text-[11px] font-bold text-amber-500/80 underline cursor-help">
                      Bringing a service animal?
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({
                          ...prev,
                          pets: Math.max(0, prev.pets - 1),
                        }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-30"
                      disabled={guests.pets <= 0}
                    >
                      <span className="text-xl font-light leading-none">−</span>
                    </button>
                    <span className="w-4 text-center text-sm font-black dark:text-white">
                      {guests.pets}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((prev) => ({ ...prev, pets: prev.pets + 1 }))
                      }
                      className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition-all hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <span className="text-xl font-light leading-none">+</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setGuests({ adults: 1, children: 0, infants: 0, pets: 0 })
                    }
                    className="text-[10px] font-black uppercase tracking-widest text-neutral-500 hover:text-amber-500 transition-colors"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
