import { useEffect, useMemo, useState, useContext } from "react";
import api from "../api";
import FeedbackPopup from "./FeedbackPopup";
import { Mail, Users, ShieldCheck } from "lucide-react";
import { AuthContext } from "../context/AuthContext";

const COUPON_RULES = [
  { code: "FLEWW10", type: "percent", value: 10, label: "10% off" },
  { code: "WELCOME15", type: "percent", value: 15, minTotal: 5000, label: "15% off 5k+" },
  { code: "SAVE500", type: "amount", value: 500, minTotal: 2500, label: "Rs 500 off" },
];

const DEPOSIT_PERCENT = 30;

const normalizeCoupon = (code = "") => code.trim().toUpperCase();

const computeDiscount = (subtotal, coupon) => {
  if (!coupon || !subtotal) return 0;
  if (coupon.minTotal && subtotal < coupon.minTotal) return 0;
  let amount = 0;
  if (coupon.type === "percent") {
    amount = Math.round((subtotal * coupon.value) / 100);
  } else if (coupon.type === "amount") {
    amount = coupon.value;
  }
  if (coupon.maxDiscount) amount = Math.min(amount, coupon.maxDiscount);
  return Math.min(amount, subtotal);
};

export default function BookingWidget({ property, setTriggerPay }) {
  const { user } = useContext(AuthContext);

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guestsInput, setGuestsInput] = useState("1");
  const [primaryEmail, setPrimaryEmail] = useState("");
  const [primaryMobile, setPrimaryMobile] = useState("");
  const [paymentPlan, setPaymentPlan] = useState("full");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [guestDetails, setGuestDetails] = useState([
    { name: "", age: "", govtIdNumber: "" },
  ]);
  const [loading, setLoading] = useState(false);
  const [availabilityRanges, setAvailabilityRanges] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [popup, setPopup] = useState(null);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const guestCount = Math.max(1, Number.parseInt(guestsInput, 10) || 1);
  const todayStart = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("fleww_search");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (parsed?.checkIn) setCheckIn(parsed.checkIn);
      if (parsed?.checkOut) setCheckOut(parsed.checkOut);
      if (parsed?.details) {
        const total = (parsed.details.adults || 0) + (parsed.details.children || 0);
        if (total > 0) setGuestsInput(String(total));
      } else if (parsed?.guests) {
        const parsedGuests = Number.parseInt(parsed.guests, 10);
        if (Number.isFinite(parsedGuests) && parsedGuests > 0) {
          setGuestsInput(String(parsedGuests));
        } else if (parsed.guests === "Family") {
          setGuestsInput("4");
        } else if (parsed.guests === "6") {
          setGuestsInput("6");
        }
      }
    } catch (err) {
      // Ignore invalid storage content
    }
  }, []);

  useEffect(() => {
    if (user) {
      if (!primaryEmail) setPrimaryEmail(user.email || "");
      if (!primaryMobile) setPrimaryMobile(user.mobile || "");
      
      setGuestDetails((prev) => {
        const newDetails = [...prev];
        if (!newDetails[0].name) {
          newDetails[0] = { ...newDetails[0], name: user.name || "" };
        }
        return newDetails;
      });
    }
  }, [user, primaryEmail, primaryMobile]);

  useEffect(() => {
    if (!property?._id) return;
    let isMounted = true;
    setAvailabilityLoading(true);
    api
      .get("/bookings/availability", { params: { propertyId: property._id } })
      .then((res) => {
        if (!isMounted) return;
        const ranges = res.data?.availability?.[property._id] || [];
        setAvailabilityRanges(ranges);
      })
      .catch((err) => {
        console.error("Availability fetch failed", err);
        if (!isMounted) return;
        setAvailabilityRanges([]);
      })
      .finally(() => {
        if (!isMounted) return;
        setAvailabilityLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [property?._id]);

  useEffect(() => {
    setGuestDetails((prev) => {
      if (prev.length === guestCount) return prev;
      if (prev.length > guestCount) return prev.slice(0, guestCount);

      const padded = [...prev];
      while (padded.length < guestCount) {
        padded.push({ name: "", age: "", govtIdNumber: "" });
      }
      return padded;
    });
  }, [guestCount]);

  const updateGuestField = (index, field, value) => {
    setGuestDetails((prev) =>
      prev.map((guest, i) => (i === index ? { ...guest, [field]: value } : guest)),
    );
  };

  const calculateTotal = () => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = end - start;
    const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));
    const effectiveNights = nights < 1 ? 0 : nights;
    return property.price * effectiveNights * guestCount;
  };

  const subtotal = calculateTotal();
  const discountAmount = computeDiscount(subtotal, appliedCoupon);
  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);
  const depositAmount =
    paymentPlan === "partial"
      ? Math.max(0, Math.round((totalAfterDiscount * DEPOSIT_PERCENT) / 100))
      : totalAfterDiscount;
  const amountDueLater = Math.max(0, totalAfterDiscount - depositAmount);

  const applyCoupon = () => {
    const code = normalizeCoupon(couponInput);
    if (!code) {
      setCouponMessage("Enter a coupon code to apply.");
      setAppliedCoupon(null);
      return;
    }
    const match = COUPON_RULES.find((rule) => rule.code === code);
    if (!match) {
      setCouponMessage("Invalid coupon code.");
      setAppliedCoupon(null);
      return;
    }
    const discount = computeDiscount(subtotal, match);
    if (discount <= 0) {
      setCouponMessage("Coupon not applicable for this total.");
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(match);
    setCouponMessage(`Applied ${match.code} (${match.label}).`);
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponMessage("");
    setCouponInput("");
  };

  const toDayStart = (value) => {
    const date = new Date(value);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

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

  const formatShortDate = (value) => {
    const date = parseYmd(value);
    if (!date) return "Select date";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const isRangeBlocked = (startValue, endValue) => {
    if (!startValue || !endValue) return false;
    const start = toDayStart(startValue);
    const end = toDayStart(endValue);
    return availabilityRanges.some((range) => {
      const rangeStart = toDayStart(range.checkIn);
      const rangeEnd = toDayStart(range.checkOut);
      return start < rangeEnd && end > rangeStart;
    });
  };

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
    while (slots.length % 7 !== 0) {
      slots.push(null);
    }
    while (slots.length < 42) {
      slots.push(null);
    }
    const weeks = [];
    for (let i = 0; i < slots.length; i += 7) {
      weeks.push(slots.slice(i, i + 7));
    }
    return {
      label: firstDay.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      weeks,
    };
  };

  const selectedStart = parseYmd(checkIn);
  const selectedEnd = parseYmd(checkOut);
  const leftCalendar = buildCalendar(monthCursor);
  const rightCalendar = buildCalendar(
    new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1),
  );

  const isBookedDay = (day) => {
    if (!day) return false;
    const normalized = toDayStart(day);
    return availabilityRanges.some((range) => {
      const rangeStart = toDayStart(range.checkIn);
      const rangeEnd = toDayStart(range.checkOut);
      return normalized >= rangeStart && normalized < rangeEnd;
    });
  };

  const handleDateSelect = (day) => {
    if (!day) return;
    if (day < todayStart) return;
    if (isBookedDay(day)) return;

    if (!selectedStart || selectedEnd) {
      setCheckIn(toYmd(day));
      setCheckOut("");
      return;
    }

    if (day <= selectedStart) {
      setCheckIn(toYmd(day));
      setCheckOut("");
      return;
    }

    const candidateEnd = toYmd(day);
    if (isRangeBlocked(checkIn, candidateEnd)) {
      setPopup({
        title: "Dates Unavailable",
        message: "Selected dates overlap a booked stay.",
      });
      return;
    }

    setCheckOut(candidateEnd);
  };

  const handleBooking = async () => {
    if (!checkIn || !checkOut) {
      setPopup({
        title: "Select Dates",
        message: "Please choose both check-in and check-out dates.",
      });
      return;
    }

    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = end - start;
    const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));

    if (nights < 1) {
      setPopup({
        title: "Minimum Stay",
        message: "Minimum stay requirement is 1 day.",
      });
      return;
    }

    if (isRangeBlocked(checkIn, checkOut)) {
      setPopup({
        title: "Dates Unavailable",
        message: "Selected dates overlap a booked stay.",
      });
      return;
    }

    if (!primaryEmail.trim() || !primaryMobile.trim()) {
      setPopup({
        title: "Contact Required",
        message: "Please provide primary guest email and mobile number.",
      });
      return;
    }

    const invalidGuestIndex = guestDetails.findIndex(
      (g) => !g.name.trim() || g.age === "" || Number(g.age) < 0 || !g.govtIdNumber.trim(),
    );

    if (invalidGuestIndex > -1) {
      setPopup({
        title: "Guest Details Missing",
        message: `Please complete details for Guest ${invalidGuestIndex + 1}.`,
      });
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/bookings/initiate", {
        propertyId: property._id,
        checkIn,
        checkOut,
        guests: guestCount,
        paymentPlan,
        couponCode: appliedCoupon?.code || "",
        subtotal,
        primaryContact: {
          email: primaryEmail.trim(),
          mobile: primaryMobile.trim(),
        },
        guestDetails: guestDetails.map((g) => ({
          name: g.name.trim(),
          age: Number(g.age),
          govtIdNumber: g.govtIdNumber.trim(),
        })),
        totalPrice: totalAfterDiscount,
      });

      // Redirect securely to Stripe checkout
      if (res.data.url) {
        window.location.href = res.data.url;
      } else {
        throw new Error("Stripe checkout URL not returned by server.");
      }
    } catch (err) {
      setPopup({
        title: "Booking Failed",
        message: err.response?.data?.message || "Booking failed.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <FeedbackPopup
        open={!!popup}
        title={popup?.title}
        message={popup?.message}
        onClose={() => setPopup(null)}
      />
      <div className="premium-card p-6 sm:p-8 shadow-[0_20px_40px_rgba(0,0,0,0.06)] dark:shadow-none hover:shadow-[0_30px_60px_rgba(0,0,0,0.12)] transition-shadow duration-500 rounded-[2.5rem] hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-1">
              Availability Calendar
            </p>
            <h3 className="text-xl font-black text-neutral-900 dark:text-white tracking-tight">
              Select your dates.
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-5 py-3 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/50 backdrop-blur-sm transition-all hover:border-neutral-300 dark:hover:border-neutral-700">
              <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Check-In</p>
              <p className="text-sm font-black text-neutral-900 dark:text-neutral-100">
                {formatShortDate(checkIn)}
              </p>
            </div>
            <div className="px-5 py-3 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/50 backdrop-blur-sm transition-all hover:border-neutral-300 dark:hover:border-neutral-700">
              <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Check-Out</p>
              <p className="text-sm font-black text-neutral-900 dark:text-neutral-100">
                {formatShortDate(checkOut)}
              </p>
            </div>
            {(checkIn || checkOut) && (
              <button
                type="button"
                onClick={() => {
                  setCheckIn("");
                  setCheckOut("");
                }}
                className="px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest text-neutral-500 hover:bg-amber-50 dark:hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-400 transition-all border border-transparent hover:border-amber-200 dark:hover:border-amber-500/20 hover:scale-105 active:scale-95"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() =>
              setMonthCursor(
                new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1),
              )
            }
            className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Previous month"
          >
            <svg viewBox="0 0 20 20" className="w-4 h-4 mx-auto" fill="currentColor">
              <path d="M12.78 15.53a.75.75 0 01-1.06 0l-4.5-4.5a.75.75 0 010-1.06l4.5-4.5a.75.75 0 111.06 1.06L8.31 10l4.47 4.47a.75.75 0 010 1.06z" />
            </svg>
          </button>

          <div className="flex items-center gap-6 text-center">
            <div className="text-xs md:text-sm font-black uppercase tracking-widest text-neutral-700 dark:text-neutral-200">
              {leftCalendar.label}
            </div>
            <div className="hidden md:block text-xs md:text-sm font-black uppercase tracking-widest text-neutral-700 dark:text-neutral-200">
              {rightCalendar.label}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setMonthCursor(
                new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1),
              )
            }
            className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Next month"
          >
            <svg viewBox="0 0 20 20" className="w-4 h-4 mx-auto" fill="currentColor">
              <path d="M7.22 4.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 010 1.06l-4.5 4.5a.75.75 0 11-1.06-1.06L11.69 10 7.22 5.53a.75.75 0 010-1.06z" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[leftCalendar, rightCalendar].map((calendar, index) => (
            <div key={calendar.label} className={index === 1 ? "hidden md:block" : ""}>
              <div className="grid grid-cols-7 place-items-center text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <span key={day} className="text-center py-2">
                    {day}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 place-items-center">
                {calendar.weeks.flat().map((day, idx) => {
                  if (!day) {
                    return <span key={`empty-${idx}`} className="h-10 w-10" />;
                  }

                  const isPast = day < todayStart;
                  const booked = isBookedDay(day);
                  const dayYmd = toYmd(day);
                  const isStart = selectedStart && dayYmd === toYmd(selectedStart);
                  const isEnd = selectedEnd && dayYmd === toYmd(selectedEnd);
                  const isInRange =
                    selectedStart &&
                    selectedEnd &&
                    day > selectedStart &&
                    day < selectedEnd;

                  const isDisabled = isPast || booked || availabilityLoading;

                  return (
                    <button
                      key={dayYmd}
                      type="button"
                      onClick={() => handleDateSelect(day)}
                      disabled={isDisabled}
                      className={`h-11 w-11 rounded-full text-sm font-black transition-all ${
                        isDisabled
                          ? "text-neutral-300 dark:text-neutral-700 cursor-not-allowed bg-amber-500"
                          : "hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/20"
                      } ${
                        booked
                          ? "bg-amber-500 text-neutral-700 dark:text-neutral-200"
                          : isStart || isEnd
                            ? "bg-amber-400 text-white shadow-lg shadow-amber-400/30 scale-110"
                            : isInRange
                              ? "bg-primary/10 text-primary dark:text-primary/80"
                              : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70"
                      }`}
                      title={
                        booked
                          ? "Booked"
                          : day.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })
                      }
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-primary/40 border border-primary/60"></span>
            Selected
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-neutral-200 dark:bg-neutral-800"></span>
            Booked
          </div>
        </div>
      </div>
      <div className="premium-card p-4 md:p-3 shadow-[0_20px_40px_rgba(0,0,0,0.06)] dark:shadow-none flex flex-col md:flex-row items-stretch md:items-center gap-4 md:gap-2 transition-all duration-500 hover:shadow-[0_40px_80px_rgba(0,0,0,0.12)] hover:-translate-y-1 rounded-[2.5rem] md:rounded-[4rem] relative overflow-hidden group border-none ring-1 ring-black/5 dark:ring-white/5 hover:shadow-amber-glow-sm hover:ring-amber-400/30">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/5 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out pointer-events-none"></div>
        <div className="flex-1 px-4 sm:px-8 py-3 md:py-0 border-r-0 md:border-r border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors rounded-3xl md:rounded-none">
          <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 block mb-1">
            Check-In <span className="text-primary">*</span>
          </label>
          <p className="text-sm font-black text-neutral-900 dark:text-white">
            {formatShortDate(checkIn)}
          </p>
        </div>

        <div className="flex-1 px-4 sm:px-8 py-3 md:py-0 border-r-0 md:border-r border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors rounded-3xl md:rounded-none">
          <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 block mb-1">
            Check-Out <span className="text-primary">*</span>
          </label>
          <p className="text-sm font-black text-neutral-900 dark:text-white">
            {formatShortDate(checkOut)}
          </p>
        </div>

        <div className="flex-1 px-4 sm:px-8 py-3 md:py-0 border-r-0 md:border-r border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors rounded-3xl md:rounded-none">
          <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 block mb-1">
            Guests <span className="text-primary">*</span>
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={guestsInput}
            onChange={(e) => setGuestsInput(e.target.value)}
            onBlur={() => {
              const parsed = Number.parseInt(guestsInput, 10);
              if (!Number.isInteger(parsed) || parsed < 1) {
                setGuestsInput("1");
              }
            }}
            className="bg-transparent text-sm font-black text-neutral-900 dark:text-white outline-none w-full"
          />
        </div>

        <div className="flex-[1.2] min-w-[280px] px-4 sm:px-10 py-6 md:py-0">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Grand Total</p>
          <div className="flex items-baseline gap-3">
            <span className="text-5xl font-black text-neutral-900 dark:text-white tracking-tighter">
              ₹{totalAfterDiscount.toLocaleString()}
            </span>
            <div className="flex flex-col">
              <span className="text-[10px] text-primary font-black uppercase tracking-widest">
                Final Total
              </span>
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest leading-none">All Taxes Incl.</span>
            </div>
          </div>
          <div className="mt-3 text-[10px] font-black uppercase tracking-widest text-neutral-400 flex flex-wrap gap-x-6 gap-y-1">
            <p>Subtotal: ₹{subtotal.toLocaleString()}</p>
            {discountAmount > 0 && (
              <p className="text-emerald-500 animate-pulse">
                Special Discount: -₹{discountAmount.toLocaleString()}
              </p>
            )}
            <p className="text-neutral-500">Payable Now: ₹{depositAmount.toLocaleString()}</p>
          </div>
        </div>

        <button
          onClick={handleBooking}
          disabled={loading}
        className="btn-primary md:h-[90px] px-12 sm:px-16 rounded-2xl md:rounded-[3rem] text-sm flex-shrink-0 group overflow-hidden relative hover:shadow-amber-glow-sm"
        >
          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
          <span className="relative z-10">{loading ? "Processing..." : "Reserve Your HQ"}</span>
        </button>
      </div>

      <div className="premium-card p-6 sm:p-8 shadow-[0_20px_40px_rgba(0,0,0,0.06)] dark:shadow-none space-y-8 rounded-[2.5rem] hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-4">
            Payment Options
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setPaymentPlan("full")}
              className={`rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                paymentPlan === "full"
                  ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-[0_10px_20px_rgba(255,56,92,0.1)] ring-1 ring-primary/20"
                  : "border-neutral-200/60 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 hover:border-neutral-300 dark:hover:border-neutral-700"
              }`}
            >
              <p className="text-xs font-black uppercase tracking-widest text-neutral-700 dark:text-neutral-200">
                Pay in full
              </p>
              <p className="text-sm font-bold text-neutral-500 dark:text-neutral-300 mt-2">
                Rs {totalAfterDiscount} due now.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setPaymentPlan("partial")}
              className={`rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                paymentPlan === "partial"
                  ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-[0_10px_20px_rgba(255,56,92,0.1)] ring-1 ring-primary/20"
                  : "border-neutral-200/60 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 hover:border-neutral-300 dark:hover:border-neutral-700"
              }`}
            >
              <p className="text-xs font-black uppercase tracking-widest text-neutral-700 dark:text-neutral-200">
                Pay {DEPOSIT_PERCENT}% now
              </p>
              <p className="text-sm font-bold text-neutral-500 dark:text-neutral-300 mt-2">
                Rs {depositAmount} now, Rs {amountDueLater} later.
              </p>
            </button>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-4">
            Coupon Code
          </p>
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Enter code (e.g. FLEWW10)"
              className="flex-1 rounded-xl px-4 py-3 bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 text-xs font-semibold outline-none focus:border-amber-500 dark:text-white uppercase tracking-widest"
            />
            {appliedCoupon ? (
              <button
                type="button"
                onClick={removeCoupon}
                className="px-6 py-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black text-[10px] font-black uppercase tracking-widest"
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={applyCoupon}
                className="btn-primary px-8 rounded-xl text-[10px] tracking-widest shadow-lg"
              >
                Apply
              </button>
            )}
          </div>
          <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            {couponMessage ||
              "Available: FLEWW10, WELCOME15, SAVE500"}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/60 dark:border-neutral-800 p-5 bg-neutral-50/50 dark:bg-neutral-900/50 flex items-start gap-4 transition-all hover:bg-neutral-100/50 dark:hover:bg-neutral-800/50">
          <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-500/10 flex items-center justify-center flex-shrink-0 text-orange-500">
             <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-neutral-900 dark:text-white mb-1">
              Cancellation Policy
            </p>
            <p className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase leading-relaxed">
              Moderate: 50% refund up to 5 days before check-in. Non-refundable thereafter.
            </p>
          </div>
        </div>
      </div>

      <div className="premium-card p-6 sm:p-8 shadow-[0_20px_40px_rgba(0,0,0,0.06)] dark:shadow-none space-y-8 rounded-[2.5rem] hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
        {/* Primary Guest Details */}
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shadow-lg shadow-black/20">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-neutral-900 dark:text-white">Primary Guest</h3>
                <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-tighter">Reservation Lead Contact</p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase tracking-widest">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></div> Verified ID Required
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             {/* Contact Info Card */}
             <div className="premium-card p-6 border-none ring-1 ring-black/5 dark:ring-white/5 bg-white/50 dark:bg-black/20 space-y-6 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
                <div className="flex items-center gap-2 mb-2">
                   <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                      <Mail className="w-3.5 h-3.5" />
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Contact Channels</span>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-2 block">Email Address <span className="text-amber-500">*</span></label>
                    <input
                      type="email"
                      placeholder="e.g. jensi@fleww.com"
                      value={guestDetails[0]?.email || ""}
                      onChange={(e) => updateGuestField(0, "email", e.target.value)}
                      required
                      className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-xs font-bold outline-none focus:border-amber-500/30 focus:ring-4 focus:ring-amber-500/5 dark:text-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Mobile Number <span className="text-primary">*</span></label>
                    <input
                      type="tel"
                      placeholder="+91 00000 00000"
                      value={guestDetails[0]?.phone || ""}
                      onChange={(e) => updateGuestField(0, "phone", e.target.value)}
                      required
                      className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-xs font-bold outline-none focus:border-amber-500/30 focus:ring-4 focus:ring-amber-500/5 dark:text-white transition-all"
                    />
                  </div>
                </div>
             </div>

             {/* Personal Details Card */}
             <div className="premium-card p-6 border-none ring-1 ring-black/5 dark:ring-white/5 bg-white/50 dark:bg-black/20 space-y-6 hover:shadow-amber-glow-sm hover:ring-amber-400/30 transition-all">
                <div className="flex items-center gap-2 mb-2">
                   <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
                      <ShieldCheck className="w-3.5 h-3.5" />
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Identity Details</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Full Legal Name <span className="text-primary">*</span></label>
                    <input
                      type="text"
                      placeholder="As per Government ID"
                      value={guestDetails[0]?.name || ""}
                      onChange={(e) => updateGuestField(0, "name", e.target.value)}
                      required
                      className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-xs font-bold outline-none focus:border-amber-500/30 focus:ring-4 focus:ring-amber-500/5 dark:text-white transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Age <span className="text-primary">*</span></label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Yrs"
                        value={guestDetails[0]?.age || ""}
                        onChange={(e) => updateGuestField(0, "age", e.target.value)}
                        required
                        className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-xs font-bold outline-none focus:border-primary/30 focus:ring-4 focus:ring-primary/5 dark:text-white transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">Govt ID No. <span className="text-primary">*</span></label>
                      <input
                        type="text"
                        placeholder="ID number"
                        value={guestDetails[0]?.govtIdNumber || ""}
                        onChange={(e) => updateGuestField(0, "govtIdNumber", e.target.value)}
                        required
                        className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-xs font-bold outline-none focus:border-primary/30 focus:ring-4 focus:ring-primary/5 dark:text-white transition-all"
                      />
                    </div>
                  </div>
                </div>
             </div>
          </div>
        </div>

        {/* Additional Guests */}
        {guestCount > 1 && (
          <div className="pt-6 border-t border-neutral-100 dark:border-neutral-800">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-1">
              Additional Guests ({guestCount - 1})
            </p>
            <p className="text-xs font-bold text-neutral-400 mb-6">
              <span className="text-amber-500">*</span> Required fields
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar p-1">
              {guestDetails.slice(1).map((guest, idx) => {
                const actualIndex = idx + 1;
                return (
                  <div
                    key={actualIndex}
                    className="premium-card p-6 border-none ring-1 ring-black/5 dark:ring-white/5 bg-white/55 dark:bg-black/25 hover:bg-white dark:hover:bg-black/40 transition-all duration-300 group/guest hover:shadow-amber-glow-sm hover:ring-amber-400/30"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-[10px] font-black italic shadow-sm">
                          G{actualIndex + 1}
                        </div>
                        <div>
                           <p className="text-[11px] font-black uppercase tracking-widest text-neutral-900 dark:text-white">
                             Guest {actualIndex + 1}
                           </p>
                           <p className="text-[8px] font-bold text-neutral-400 uppercase tracking-widest">Co-occupant</p>
                        </div>
                      </div>
                      <div className="h-[1px] flex-1 bg-neutral-100 dark:bg-neutral-800 mx-4"></div>
                      <div className="w-2 h-2 rounded-full bg-primary/20"></div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center gap-1.5 mb-2">
                           <Users className="w-3 h-3 text-neutral-400" />
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-neutral-400 block">
                             Legal Full Name
                           </label>
                        </div>
                        <input
                          type="text"
                          placeholder="Full Name"
                          value={guest.name}
                          onChange={(e) => updateGuestField(actualIndex, "name", e.target.value)}
                          required
                          className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-[11px] font-bold outline-none focus:border-primary/40 focus:ring-4 focus:ring-primary/5 dark:text-white transition-all placeholder:text-neutral-300"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[9px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-2 block">
                            Age
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="Yrs"
                            value={guest.age}
                            onChange={(e) => updateGuestField(actualIndex, "age", e.target.value)}
                            required
                            className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-[11px] font-bold outline-none focus:border-primary/40 focus:ring-4 focus:ring-primary/5 dark:text-white transition-all placeholder:text-neutral-300"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-2 block">
                            Govt ID
                          </label>
                          <input
                            type="text"
                            placeholder="ID No."
                            value={guest.govtIdNumber}
                            onChange={(e) =>
                              updateGuestField(actualIndex, "govtIdNumber", e.target.value)
                            }
                            required
                            className="w-full rounded-xl px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-[11px] font-bold outline-none focus:border-primary/40 focus:ring-4 focus:ring-primary/5 dark:text-white transition-all placeholder:text-neutral-300"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
