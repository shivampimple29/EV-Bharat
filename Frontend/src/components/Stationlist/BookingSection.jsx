import { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays, faClock, faBolt, faIndianRupeeSign,
  faTicket, faXmark, faCheckCircle, faQrcode, faSpinner,
  faChevronRight, faChevronLeft, faCircleCheck, faLock, faCopy, faCheck, faRoute,
} from "@fortawesome/free-solid-svg-icons";
import {
  GPayLogo, PhonePeLogo, PaytmLogo, BhimLogo, AmazonPayLogo,
  VisaLogo, MastercardLogo, RuPayLogo, CardGroupLogo, RuPayBadgeLogo, NetBankingLogo,
  HdfcLogo, IciciLogo, SbiLogo, AxisLogo, KotakLogo, PnbLogo,
  detectCardNetwork, formatCardNumber, formatExpiry, luhnCheck, isExpiryValid,
} from "./PaymentLogos";

// ── Rate card ──────────────────────────────────────────────────────────────────
const RATES = { CCS: 30, CCS2: 30, CHAdeMO: 28, Type2: 20, AC: 15, DC: 25 };
const defaultRate = 20;

// ── UPI payment apps (official multi-color brand marks) ────────────────────────
const UPI_APPS = [
  { id: "gpay", label: "Google Pay", upi: "evbharat@okicici", Logo: GPayLogo },
  { id: "phonepe", label: "PhonePe", upi: "evbharat@ybl", Logo: PhonePeLogo },
  { id: "paytm", label: "Paytm", upi: "evbharat@paytm", Logo: PaytmLogo },
  { id: "bhim", label: "BHIM UPI", upi: "evbharat@upi", Logo: BhimLogo },
  { id: "amazonpay", label: "Amazon Pay", upi: "evbharat@apl", Logo: AmazonPayLogo },
];

// ── Popular Indian banks for Net Banking (official SVG logos) ────────────────
const NET_BANKS = [
  { id: "hdfc", name: "HDFC Bank", Logo: HdfcLogo },
  { id: "icici", name: "ICICI Bank", Logo: IciciLogo },
  { id: "sbi", name: "State Bank of India", Logo: SbiLogo },
  { id: "axis", name: "Axis Bank", Logo: AxisLogo },
  { id: "kotak", name: "Kotak Mahindra", Logo: KotakLogo },
  { id: "pnb", name: "PNB", Logo: PnbLogo },
];

// ── Time slots — full 24/7 schedule (00:00 / 12:00 AM .. 23:00 / 11:00 PM) ──
const TIME_SLOTS = Array.from({ length: 24 }, (_, hour) => {
  const suffix = hour < 12 ? "AM" : "PM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return { hour, label: `${String(display).padStart(2, "0")}:00 ${suffix}` };
});

// ── Helpers (local timezone so IST midnight–5:30 AM never shifts to yesterday) ──
const formatLocalDate = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getDefaultBookingDate = (now) => {
  const hasSlotsLeftToday = TIME_SLOTS.some((s) => s.hour > now.getHours());
  if (hasSlotsLeftToday) return formatLocalDate(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return formatLocalDate(tomorrow);
};

const formatDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });

function QRCode({ upiHandle, amount, ticketId }) {
  const upiDeep = `upi://pay?pa=${upiHandle}&pn=EV+Bharat&am=${amount}&cu=INR&tn=Ticket-${ticketId}`;
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiDeep)}`;
  return (
    <div className="flex flex-col items-center gap-2.5 py-3">
      <div className="p-3 bg-white rounded-2xl shadow-md border border-slate-100">
        <img src={url} alt="UPI QR Code" width={160} height={160} className="rounded-lg" />
      </div>
      <p className="text-xs text-slate-500 text-center">
        Scan with any UPI app · <span className="font-semibold text-slate-800">₹{amount}</span>
      </p>
      <p className="text-[11px] font-mono text-slate-400">{upiHandle}</p>
    </div>
  );
}

function PaymentMethodMiniBadge({ method }) {
  const m = (method || "").toLowerCase();
  if (m.includes("google pay")) return <GPayLogo className="h-6 px-1.5" />;
  if (m.includes("phonepe")) return <PhonePeLogo className="h-6 px-1.5" />;
  if (m.includes("paytm")) return <PaytmLogo className="h-6 px-1.5" />;
  if (m.includes("bhim")) return <BhimLogo className="h-6 px-1.5" />;
  if (m.includes("amazon")) return <AmazonPayLogo className="h-6 px-1.5" />;
  if (m.includes("rupay")) return <RuPayLogo className="h-6 px-2" />;
  if (m.includes("visa")) return <VisaLogo className="h-6 px-2" />;
  if (m.includes("mastercard")) return <MastercardLogo className="h-6 px-2" />;
  if (m.includes("hdfc")) return <span className="inline-flex items-center h-6 px-1.5 rounded bg-white border border-slate-200/80"><HdfcLogo /></span>;
  if (m.includes("icici")) return <span className="inline-flex items-center h-6 px-1.5 rounded bg-white border border-slate-200/80"><IciciLogo /></span>;
  if (m.includes("state bank") || m.includes("sbi")) return <span className="inline-flex items-center h-6 px-1.5 rounded bg-white border border-slate-200/80"><SbiLogo /></span>;
  if (m.includes("axis")) return <span className="inline-flex items-center h-6 px-1.5 rounded bg-white border border-slate-200/80"><AxisLogo /></span>;
  if (m.includes("kotak")) return <span className="inline-flex items-center h-6 px-1.5 rounded bg-white border border-slate-200/80"><KotakLogo /></span>;
  if (m.includes("pnb")) return <span className="inline-flex items-center h-6 px-1.5 rounded bg-white border border-slate-200/80"><PnbLogo /></span>;
  return (
    <span className="text-[11px] font-medium text-slate-600 truncate max-w-[110px]">
      {method || "Paid"}
    </span>
  );
}

function TicketBarcodeStrip({ ticketId = "" }) {
  // Deterministic decorative boarding-pass barcode derived from ticketId
  const bars = useMemo(() => {
    const seedStr = ticketId || "EV-BHARAT";
    const result = [];
    for (let i = 0; i < 42; i++) {
      const ch = seedStr.charCodeAt(i % seedStr.length);
      const val = (ch * (i + 3) + i * 7) % 10;
      const width = val > 7 ? 3 : val > 4 ? 2 : 1;
      const gap = val % 3 === 0 ? 3 : 2;
      result.push({ width, gap, tall: i % 9 === 0 || i === 0 || i === 41 });
    }
    return result;
  }, [ticketId]);

  return (
    <div className="pt-3.5 mt-3.5 border-t border-dashed border-slate-200/80 flex flex-col items-center gap-1.5">
      <div className="flex items-stretch justify-center h-7 w-full overflow-hidden opacity-75" aria-hidden="true">
        {bars.map((bar, idx) => (
          <span
            key={idx}
            className="bg-slate-900 rounded-[0.5px] shrink-0"
            style={{
              width: `${bar.width}px`,
              marginRight: idx === bars.length - 1 ? 0 : `${bar.gap}px`,
              height: bar.tall ? "100%" : "82%",
              alignSelf: "center",
            }}
          />
        ))}
      </div>
      <p className="font-mono text-[9px] font-medium tracking-[0.26em] text-slate-400 uppercase">
        {ticketId}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function BookingSection({ station, embedded = false, onClose = null, onGetDirections = null }) {
  const navigate = useNavigate();
  // Live clock — ticks every 30s so past slots disappear automatically
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const todayStr = formatLocalDate(now);
  const tomorrowDateObj = useMemo(() => {
    const t = new Date(now);
    t.setDate(t.getDate() + 1);
    return t;
  }, [todayStr]); // eslint-disable-line react-hooks/exhaustive-deps
  const tomorrowStr = formatLocalDate(tomorrowDateObj);

  const todaySlotsCount = useMemo(
    () => TIME_SLOTS.filter((s) => s.hour > now.getHours()).length,
    [now]
  );

  const dateOptions = useMemo(() => {
    const fmt = (dateObj, opts) => dateObj.toLocaleDateString("en-IN", opts);
    return [
      {
        value: todayStr,
        label: "Today",
        dayNum: String(now.getDate()),
        weekdayShort: fmt(now, { weekday: "short" }),
        monthShort: fmt(now, { month: "short" }),
        slotsCount: todaySlotsCount,
      },
      {
        value: tomorrowStr,
        label: "Tomorrow",
        dayNum: String(tomorrowDateObj.getDate()),
        weekdayShort: fmt(tomorrowDateObj, { weekday: "short" }),
        monthShort: fmt(tomorrowDateObj, { month: "short" }),
        slotsCount: TIME_SLOTS.length,
      },
    ];
  }, [todayStr, tomorrowStr, todaySlotsCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthHeader = useMemo(() => {
    const m1 = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    const m2 = tomorrowDateObj.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    if (m1 === m2) return m1;
    const s1 = now.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    const s2 = tomorrowDateObj.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    return `${s1} – ${s2}`;
  }, [todayStr, tomorrowStr]); // eslint-disable-line react-hooks/exhaustive-deps

  // Form state — strictly limited to Today & Tomorrow only
  const [slotDate, setSlotDate] = useState(() => getDefaultBookingDate(new Date()));
  const availableSlots = useMemo(() => {
    if (slotDate === todayStr) {
      return TIME_SLOTS.filter((s) => s.hour > now.getHours());
    }
    if (slotDate === tomorrowStr) {
      return TIME_SLOTS;
    }
    return [];
  }, [slotDate, todayStr, tomorrowStr, now]);

  // Clamp selected date if day rolls over or date falls outside Today / Tomorrow
  useEffect(() => {
    if (slotDate !== todayStr && slotDate !== tomorrowStr) {
      setSlotDate(getDefaultBookingDate(now));
    } else if (slotDate === todayStr && todaySlotsCount === 0) {
      setSlotDate(tomorrowStr);
    }
  }, [slotDate, todayStr, tomorrowStr, todaySlotsCount, now]);

  const [slotTime, setSlotTime] = useState(() => {
    const initialDate = getDefaultBookingDate(new Date());
    const initialNow = new Date();
    const initialSlots =
      initialDate === formatLocalDate(initialNow)
        ? TIME_SLOTS.filter((s) => s.hour > initialNow.getHours())
        : TIME_SLOTS;
    return initialSlots[0]?.label || "";
  });

  useEffect(() => {
    if (availableSlots.length === 0) {
      if (slotTime !== "") setSlotTime("");
      return;
    }
    if (!availableSlots.some((s) => s.label === slotTime)) {
      setSlotTime(availableSlots[0].label);
    }
  }, [availableSlots, slotTime]);

  const [charger, setCharger] = useState(station?.chargers?.[0]?.type || "AC");
  const [duration, setDuration] = useState(1);
  const [booking, setBooking] = useState(null);
  const [formError, setFormError] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Single unified modal flow: "ticket" | "methods" | "upi_qr" | "card_form" | "netbanking"
  const [modalStep, setModalStep] = useState("ticket");
  const [selectedUpi, setSelectedUpi] = useState(null);
  const [cardPreset, setCardPreset] = useState("card"); // "card" | "rupay"
  const [selectedBank, setSelectedBank] = useState(null);

  // Card inputs
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardError, setCardError] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState(null);
  const [paid, setPaid] = useState(false);

  // Interactive post-payment ticket pass state
  const [ticketView, setTicketView] = useState("details"); // "details" | "qr"
  const [copiedTicketId, setCopiedTicketId] = useState(false);

  // Cancel confirmation banner
  const [cancelNotice, setCancelNotice] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  useEffect(() => {
    if (!cancelNotice) return;
    const t = setTimeout(() => setCancelNotice(null), 4000);
    return () => clearTimeout(t);
  }, [cancelNotice]);

  const chargerTypes = station?.chargers?.length
    ? [...new Set(station.chargers.map((c) => c.type))]
    : ["AC", "DC"];

  const rate = RATES[charger] || defaultRate;
  const amount = rate * duration;
  const isPaid = booking?.paymentStatus === "paid" || paid;

  const rawCardDigits = cardNumber.replace(/\D/g, "");
  const detectedNetwork = detectCardNetwork(rawCardDigits) || (cardPreset === "rupay" ? "RuPay" : null);

  // Live digit-by-digit visual card number (dots replaced one by one as user types)
  const maskedLiveCardNumber = (() => {
    const padded = rawCardDigits.padEnd(16, "•");
    return [0, 4, 8, 12].map((i) => padded.slice(i, i + 4));
  })();

  // Dynamic visual card gradient keyed to detected network
  const cardSurfaceGradient =
    detectedNetwork === "Visa"
      ? "from-[#0f2557] via-[#1a3c8b] to-[#1e3a5f]"
      : detectedNetwork === "Mastercard"
        ? "from-[#1c1917] via-[#292524] to-[#7c2d12]"
        : detectedNetwork === "RuPay"
          ? "from-[#064e3b] via-[#0f766e] to-[#0f172a]"
          : "from-slate-900 via-slate-800 to-teal-900";

  const handleCopyUpi = async (upiId) => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard API unavailable — ignore silently
    }
  };

  const handleCopyTicketId = async (ticketId) => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopiedTicketId(true);
      setTimeout(() => setCopiedTicketId(false), 2000);
    } catch {
      // Clipboard API unavailable — ignore silently
    }
  };

  // ── Submit booking ──────────────────────────────────────────────────────────
  const handleBook = async () => {
    setFormError(null);

    const freshNow = new Date();
    const freshToday = formatLocalDate(freshNow);
    const freshTomorrowDate = new Date(freshNow);
    freshTomorrowDate.setDate(freshTomorrowDate.getDate() + 1);
    const freshTomorrow = formatLocalDate(freshTomorrowDate);
    const chosenSlot = TIME_SLOTS.find((s) => s.label === slotTime);
    if (
      !chosenSlot ||
      (slotDate !== freshToday && slotDate !== freshTomorrow) ||
      (slotDate === freshToday && chosenSlot.hour <= freshNow.getHours())
    ) {
      setNow(freshNow);
      setFormError("You can only book upcoming slots for today or tomorrow.");
      return;
    }

    setBookingLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setFormError("Please log in to book a slot.");
        return;
      }

      const res = await fetch("https://ev-bharat-backend-j5s4.onrender.com/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          stationId: station._id,
          stationName: station.name,
          stationCity: station.address?.city,
          stationState: station.address?.state,
          chargerType: charger,
          slotDate,
          slotTime,
          duration,
          amount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || "Booking failed.");
        return;
      }
      setCancelNotice(null);
      setPayError(null);
      setTicketView("details");
      setCopiedTicketId(false);
      setModalStep("ticket");
      setBooking(data.booking);
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setBookingLoading(false);
    }
  };

  // ── Close / cancel booking modal ───────────────────────────────────────────
  const handleCloseModal = useCallback(async () => {
    if (!booking) return;
    const isCurrentlyPaid = booking.paymentStatus === "paid" || paid;

    if (!isCurrentlyPaid) {
      setCancelLoading(true);
      try {
        const token = localStorage.getItem("token");
        if (token && booking._id) {
          await fetch(`https://ev-bharat-backend-j5s4.onrender.com/api/bookings/${booking._id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      } catch {
        // Still close cleanly even if network call fails
      } finally {
        setCancelLoading(false);
      }
      setCancelNotice("Your booking has been cancelled.");
    }

    setBooking(null);
    setPaid(false);
    setTicketView("details");
    setCopiedTicketId(false);
    setModalStep("ticket");
    setSelectedUpi(null);
    setSelectedBank(null);
    setCardNumber("");
    setCardName("");
    setCardExpiry("");
    setCardCvv("");
    setCardFlipped(false);
    setCardError(null);
    setPayError(null);
    setNow(new Date());
  }, [booking, paid]);

  // Escape key closes modal
  useEffect(() => {
    if (!booking) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleCloseModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booking, handleCloseModal]);

  // ── Complete payment via backend ────────────────────────────────────────────
  const submitPayment = async (methodLabel) => {
    if (!booking?._id) return;
    setPayError(null);
    setPayLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`https://ev-bharat-backend-j5s4.onrender.com/api/bookings/${booking._id}/pay`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ paymentMethod: methodLabel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.message || "Payment failed. Please try again.");
        return;
      }
      setBooking(data.booking);
      setPaid(true);
      setModalStep("ticket");
    } catch {
      setPayError("Network error during payment. Please try again.");
    } finally {
      setPayLoading(false);
    }
  };

  // ── Validate & submit Card payment ──────────────────────────────────────────
  const handleCardPay = async (e) => {
    e.preventDefault();
    setCardError(null);

    if (!luhnCheck(rawCardDigits)) {
      setCardError("Please enter a valid card number.");
      return;
    }
    if (cardName.trim().length < 2) {
      setCardError("Please enter the name printed on the card.");
      return;
    }
    if (!isExpiryValid(cardExpiry)) {
      setCardError("Please enter a valid future expiry date (MM/YY).");
      return;
    }
    if (!/^\d{3}$/.test(cardCvv)) {
      setCardError("Please enter a valid 3-digit CVV.");
      return;
    }

    const last4 = rawCardDigits.slice(-4);
    const label = `${detectedNetwork || "Card"} •••• ${last4}`;
    await submitPayment(label);
  };

  const resetForNewBooking = () => {
    setBooking(null);
    setPaid(false);
    setTicketView("details");
    setCopiedTicketId(false);
    setModalStep("ticket");
    setSelectedUpi(null);
    setSelectedBank(null);
    setCardNumber("");
    setCardName("");
    setCardExpiry("");
    setCardCvv("");
    setCardFlipped(false);
    setCardError(null);
    setPayError(null);
    setSlotDate(getDefaultBookingDate(new Date()));
    setNow(new Date());
  };

  const handleOpenDirectionsFromTicket = () => {
    setBooking(null);
    setPaid(false);
    setTicketView("details");
    setCopiedTicketId(false);
    setModalStep("ticket");
    setSelectedUpi(null);
    setSelectedBank(null);
    setCardNumber("");
    setCardName("");
    setCardExpiry("");
    setCardCvv("");
    setCardFlipped(false);
    setCardError(null);
    setPayError(null);
    onGetDirections?.();
  };

  const handleViewMyTickets = () => {
    setBooking(null);
    setPaid(false);
    setTicketView("details");
    setCopiedTicketId(false);
    setModalStep("ticket");
    navigate("/my-tickets");
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className={embedded ? "" : "mt-6 border-t border-gray-100 pt-6"}>
      {/* ── Section header ── */}
      <div className="flex items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-400 flex items-center justify-center flex-shrink-0">
            <FontAwesomeIcon icon={faTicket} className="text-white text-sm" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-gray-900 text-[15px] leading-tight">Book a Charging Slot</h3>
            <p className="text-xs text-gray-400">Reserve your spot in advance</p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <FontAwesomeIcon icon={faXmark} className="text-xs" />
          </button>
        )}
      </div>

      {/* ── BOOKING FORM ── */}
      <div className="space-y-5">
        {/* Date — Modern 2-day calendar card (Today & Tomorrow only) */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
            <FontAwesomeIcon icon={faCalendarDays} className="mr-1.5 ev-icon-gradient" />Date
          </label>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2 px-0.5 mb-2.5">
              <span className="text-xs font-bold text-slate-900 tracking-tight">{monthHeader}</span>
              <span className="text-[11px] font-medium text-slate-400">Up to tomorrow</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {dateOptions.map((opt) => {
                const active = slotDate === opt.value;
                const disabled = opt.slotsCount === 0;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSlotDate(opt.value)}
                    aria-pressed={active}
                    className={`relative rounded-xl p-3 text-left border transition-all duration-200 active:scale-[0.98]
                      ${disabled
                        ? "bg-slate-50 border-slate-200/70 text-slate-400 cursor-not-allowed opacity-70"
                        : active
                          ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-md shadow-emerald-200/70 cursor-pointer"
                          : "bg-slate-50/70 border-slate-200 text-slate-900 hover:border-teal-300 hover:bg-emerald-50/40 cursor-pointer"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] font-bold uppercase tracking-[0.12em]
                        ${active ? "text-white/85" : disabled ? "text-slate-400" : "text-slate-500"}`}>
                        {opt.label}
                      </span>
                      {active && (
                        <FontAwesomeIcon icon={faCircleCheck} className="text-white text-xs shrink-0" />
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5 mt-1.5">
                      <span className={`text-2xl font-bold leading-none tabular-nums
                        ${active ? "text-white" : disabled ? "text-slate-400" : "text-slate-900"}`}>
                        {opt.dayNum}
                      </span>
                      <span className={`text-xs font-medium
                        ${active ? "text-white/85" : "text-slate-500"}`}>
                        {opt.weekdayShort}, {opt.monthShort}
                      </span>
                    </div>

                    <p className={`text-[11px] font-medium mt-2
                      ${active ? "text-white/90" : disabled ? "text-slate-400" : "text-slate-500"}`}>
                      {disabled
                        ? "No slots left"
                        : `${opt.slotsCount} ${opt.slotsCount === 1 ? "slot" : "slots"} left`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Time (live 24/7 clock-filtered — zero past slots!) */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
            <FontAwesomeIcon icon={faClock} className="mr-1.5 ev-icon-gradient" />Time Slot
          </label>
          {availableSlots.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {availableSlots.map((slot) => (
                <button
                  key={slot.label}
                  type="button"
                  onClick={() => setSlotTime(slot.label)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer
                    ${slotTime === slot.label
                      ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50"
                    }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center space-y-2.5">
              <p className="text-xs font-medium text-slate-600">
                No more slots left today. Please choose tomorrow.
              </p>
              <button
                type="button"
                onClick={() => setSlotDate(tomorrowStr)}
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-br from-teal-500 to-emerald-400 text-white active:scale-95 transition-all cursor-pointer"
              >
                Book for Tomorrow
              </button>
            </div>
          )}
        </div>

        {/* Charger type */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
            <FontAwesomeIcon icon={faBolt} className="mr-1.5 ev-icon-gradient" />Charger Type
          </label>
          <div className="flex flex-wrap gap-2.5">
            {chargerTypes.map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => setCharger(ct)}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer
                  ${charger === ct
                    ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:border-emerald-300"
                  }`}
              >
                {ct}
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
            Duration
          </label>
          <div className="flex items-center gap-2.5">
            {[1, 2, 3, 4].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setDuration(h)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer
                  ${duration === h
                    ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent"
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:border-emerald-300"
                  }`}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>

        {/* Amount preview */}
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl px-4 py-4 flex items-center justify-between border border-emerald-100">
          <div>
            <p className="text-xs text-gray-500">Estimated Amount</p>
            <p className="text-xl font-bold text-teal-600">
              <FontAwesomeIcon icon={faIndianRupeeSign} className="text-base mr-0.5" />
              {amount}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Rate</p>
            <p className="text-sm font-semibold text-gray-600">₹{rate}/hr · {charger}</p>
          </div>
        </div>

        {formError && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2">
            <FontAwesomeIcon icon={faXmark} />
            {formError}
          </div>
        )}

        <button
          type="button"
          onClick={handleBook}
          disabled={bookingLoading || availableSlots.length === 0}
          className="w-full bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-100 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-emerald-200 cursor-pointer"
        >
          {bookingLoading ? (
            <><FontAwesomeIcon icon={faSpinner} className="animate-spin" /> Confirming...</>
          ) : (
            <><FontAwesomeIcon icon={faTicket} /> Confirm Booking</>
          )}
        </button>
      </div>

      {/* ── SINGLE UNIFIED BLURRED-BACKDROP CHECKOUT MODAL (never stacks two cards!) ── */}
      {booking && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10002] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          {/* ── STEP 1: OBSIDIAN EV BOARDING PASS (seamless split-seam notches!) ── */}
          {modalStep === "ticket" && (
            <div className="w-full max-w-sm drop-shadow-2xl animate-[fadeInUp_0.3s_ease_forwards] my-auto">
              {/* Top Obsidian stub — bottom edge carries top half of the radial cutout */}
              <div
                className="relative rounded-t-3xl px-5 pt-4 pb-5 text-white overflow-hidden"
                style={{
                  background: isPaid
                    ? "radial-gradient(circle at 88% 8%, rgba(20, 184, 166, 0.28), transparent 54%), linear-gradient(160deg, #0b1220 0%, #162033 100%)"
                    : "radial-gradient(circle at 88% 8%, rgba(245, 158, 11, 0.16), transparent 52%), linear-gradient(160deg, #0b1220 0%, #1a2436 100%)",
                  WebkitMaskImage:
                    "radial-gradient(circle 10px at 0 100%, transparent 9.5px, black 10px), radial-gradient(circle 10px at 100% 100%, transparent 9.5px, black 10px)",
                  WebkitMaskComposite: "source-in",
                  maskImage:
                    "radial-gradient(circle 10px at 0 100%, transparent 9.5px, black 10px), radial-gradient(circle 10px at 100% 100%, transparent 9.5px, black 10px)",
                  maskComposite: "intersect",
                }}
              >
                {/* Thin crown accent bar */}
                <span
                  aria-hidden="true"
                  className={`absolute top-0 inset-x-0 h-[3px]
                    ${isPaid
                      ? "bg-gradient-to-r from-teal-400 via-emerald-300 to-teal-500"
                      : "bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400"
                    }`}
                />
                {/* Micro brand row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-gradient-to-br from-teal-500 to-emerald-400 flex items-center justify-center shrink-0">
                      <FontAwesomeIcon icon={faBolt} className="text-white text-[10px]" />
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70 truncate">
                      EV Bharat Pass
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold tracking-[0.06em] px-2.5 py-0.5 rounded-full border
                      ${isPaid
                        ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/25"
                        : "bg-amber-400/15 text-amber-300 border-amber-400/25"
                      }`}>
                      {isPaid ? "CONFIRMED" : "PENDING"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      disabled={cancelLoading}
                      aria-label={isPaid ? "Close ticket" : "Cancel booking and close"}
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {cancelLoading
                        ? <FontAwesomeIcon icon={faSpinner} className="animate-spin text-[11px]" />
                        : <FontAwesomeIcon icon={faXmark} className="text-xs" />
                      }
                    </button>
                  </div>
                </div>

                {/* Hero station identity */}
                <div className="mt-4">
                  <h4 className="text-[22px] font-bold text-white leading-tight tracking-tight truncate">
                    {booking.stationName}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {[booking.stationCity, booking.stationState].filter(Boolean).join(", ")}
                  </p>
                </div>
              </div>

              {/* Crisp pure-white boarding pass body — top edge carries bottom half of the radial cutout */}
              <div
                className="bg-white rounded-b-3xl px-5 pt-4 pb-5"
                style={{
                  WebkitMaskImage:
                    "radial-gradient(circle 10px at 0 0, transparent 9.5px, black 10px), radial-gradient(circle 10px at 100% 0, transparent 9.5px, black 10px)",
                  WebkitMaskComposite: "source-in",
                  maskImage:
                    "radial-gradient(circle 10px at 0 0, transparent 9.5px, black 10px), radial-gradient(circle 10px at 100% 0, transparent 9.5px, black 10px)",
                  maskComposite: "intersect",
                }}
              >
                {/* Minimal neutral segmented toggle (only once confirmed & paid) */}
                {isPaid && (
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-4">
                    <button
                      type="button"
                      onClick={() => setTicketView("details")}
                      aria-pressed={ticketView === "details"}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer
                        ${ticketView === "details"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                        }`}
                    >
                      Pass Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketView("qr")}
                      aria-pressed={ticketView === "qr"}
                      className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer
                        ${ticketView === "qr"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                        }`}
                    >
                      <FontAwesomeIcon
                        icon={faQrcode}
                        className={`text-[11px] ${ticketView === "qr" ? "ev-icon-gradient" : ""}`}
                      />
                      Entry QR
                    </button>
                  </div>
                )}

                {isPaid && ticketView === "qr" ? (
                  <div className="flex flex-col items-center text-center py-2 animate-[fadeInUp_0.2s_ease_forwards]">
                    <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                          JSON.stringify({
                            ticketId: booking.ticketId,
                            station: booking.stationName,
                            date: booking.slotDate,
                            time: booking.slotTime,
                            charger: booking.chargerType,
                            duration: booking.duration,
                          })
                        )}`}
                        alt="Booking check-in QR code"
                        width={160}
                        height={160}
                        className="rounded-lg"
                      />
                    </div>
                    <p className="text-xs font-semibold text-slate-900 mt-3 leading-tight tabular-nums">
                      {formatDate(booking.slotDate)} · {booking.slotTime}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Show this QR pass at the charger on arrival
                    </p>
                  </div>
                ) : (
                  <div className={isPaid ? "animate-[fadeInUp_0.2s_ease_forwards] space-y-3" : "space-y-3"}>
                    {/* Unified 2x2 Boarding-Pass Spec Grid */}
                    <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 overflow-hidden divide-y divide-slate-100">
                      <div className="grid grid-cols-2 divide-x divide-slate-100">
                        <div className="px-3.5 py-2.5 min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Date
                          </p>
                          <p className="text-[13px] font-bold text-slate-900 mt-0.5 tabular-nums leading-snug">
                            {formatDate(booking.slotDate)}
                          </p>
                        </div>
                        <div className="px-3.5 py-2.5 min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Slot Time
                          </p>
                          <p className="text-[15px] font-bold text-slate-900 mt-0.5 tabular-nums leading-tight">
                            {booking.slotTime}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 divide-x divide-slate-100 bg-slate-50/50">
                        <div className="px-3.5 py-2.5 min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Charger
                          </p>
                          <p className="text-xs font-semibold text-slate-800 mt-0.5 flex items-center gap-1.5 min-w-0">
                            <FontAwesomeIcon icon={faBolt} className="ev-icon-gradient text-[10px] shrink-0" />
                            <span className="truncate">{booking.chargerType}</span>
                          </p>
                        </div>
                        <div className="px-3.5 py-2.5 min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Duration
                          </p>
                          <p className="text-xs font-semibold text-slate-800 mt-0.5 flex items-center gap-1.5 tabular-nums">
                            <FontAwesomeIcon icon={faClock} className="ev-icon-gradient text-[10px] shrink-0" />
                            <span>{booking.duration} {booking.duration === 1 ? "Hour" : "Hours"}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Connected Receipt Strip (stacked Ticket ID on left | Amount + Payment badge on right) */}
                    {isPaid ? (
                      <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-slate-50 via-white to-emerald-50/60 px-3.5 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Ticket ID
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                            <span className="font-mono text-xs font-bold text-slate-800 truncate">
                              {booking.ticketId}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyTicketId(booking.ticketId)}
                              aria-label="Copy ticket ID"
                              title="Copy ticket ID"
                              className="text-slate-400 hover:text-teal-600 transition-colors shrink-0 cursor-pointer"
                            >
                              <FontAwesomeIcon
                                icon={copiedTicketId ? faCheck : faCopy}
                                className={`text-[11px] ${copiedTicketId ? "text-teal-500" : ""}`}
                              />
                            </button>
                          </div>
                        </div>

                        <div className="pl-3 border-l border-emerald-200/60 text-right shrink-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-teal-600">
                            Paid
                          </p>
                          <div className="flex items-center justify-end gap-2 mt-0.5">
                            <PaymentMethodMiniBadge method={booking.paymentMethod} />
                            <span className="text-base font-bold text-slate-900 leading-none tabular-nums">
                              ₹{booking.amount}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Total Due · <span className="font-mono text-slate-500 normal-case tracking-normal">{booking.ticketId}</span>
                          </p>
                          <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums mt-0.5">
                            ₹{booking.amount}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setPayError(null);
                            setModalStep("methods");
                          }}
                          className="flex items-center gap-1.5 bg-gradient-to-br from-teal-500 to-emerald-400 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-emerald-200/70 active:scale-95 transition-all shrink-0 cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faQrcode} /> Pay Now
                          <FontAwesomeIcon icon={faChevronRight} className="text-[10px]" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Single brand-gradient hero CTA + calm neutral secondary choices */}
                {isPaid && (
                  <>
                    <div className="mt-4 space-y-2">
                      <button
                        type="button"
                        onClick={handleViewMyTickets}
                        className="group w-full bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-200/60 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <FontAwesomeIcon icon={faTicket} className="text-xs" />
                        <span>View My Tickets</span>
                        <FontAwesomeIcon
                          icon={faChevronRight}
                          className="text-[10px] transition-transform duration-200 group-hover:translate-x-0.5"
                        />
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        {onGetDirections ? (
                          <button
                            type="button"
                            onClick={handleOpenDirectionsFromTicket}
                            className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all cursor-pointer"
                          >
                            <FontAwesomeIcon icon={faRoute} className="ev-icon-gradient text-[11px]" />
                            Directions
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCloseModal}
                            className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all cursor-pointer"
                          >
                            Done
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={resetForNewBooking}
                          className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          + Book Another
                        </button>
                      </div>
                    </div>

                    {ticketView === "details" && (
                      <TicketBarcodeStrip ticketId={booking.ticketId} />
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 2: PAYMENT METHODS (replaces ticket card in the exact same center spot!) ── */}
          {modalStep === "methods" && (
            <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setModalStep("ticket")}
                    aria-label="Back to ticket"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-white font-bold text-sm leading-tight">Complete Payment</p>
                    <p className="text-white/60 text-[11px] font-mono truncate">{booking.ticketId}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-white font-bold text-base">₹{booking.amount}</span>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    disabled={cancelLoading}
                    aria-label="Cancel booking and close"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faXmark} className="text-sm" />
                  </button>
                </div>
              </div>

              {/* Scrollable methods list */}
              <div className="p-4 overflow-y-auto space-y-4">
                {/* UPI Apps */}
                <div>
                  <p className="px-1 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    UPI Apps
                  </p>
                  <div className="space-y-1.5">
                    {UPI_APPS.map((app) => {
                      const Logo = app.Logo;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => {
                            setSelectedUpi(app);
                            setPayError(null);
                            setModalStep("upi_qr");
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-slate-200/80 bg-white hover:border-teal-300 hover:bg-emerald-50/30 active:scale-[0.99] transition-all cursor-pointer"
                        >
                          <Logo />
                          <div className="flex-1 text-left min-w-0">
                            <p className="text-sm font-semibold text-slate-800 leading-tight">{app.label}</p>
                            <p className="text-[11px] text-slate-400">Instant UPI transfer</p>
                          </div>
                          <FontAwesomeIcon icon={faChevronRight} className="text-slate-300 text-xs" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cards */}
                <div>
                  <p className="px-1 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Cards
                  </p>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCardPreset("card");
                        setCardError(null);
                        setPayError(null);
                        setModalStep("card_form");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-slate-200/80 bg-white hover:border-teal-300 hover:bg-emerald-50/30 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <CardGroupLogo />
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-sm font-semibold text-slate-800 leading-tight">Credit / Debit Card</p>
                        <div className="flex items-center gap-1 mt-1">
                          <VisaLogo className="w-9 h-4.5" />
                          <MastercardLogo className="w-8 h-4.5" />
                        </div>
                      </div>
                      <FontAwesomeIcon icon={faChevronRight} className="text-slate-300 text-xs" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCardPreset("rupay");
                        setCardError(null);
                        setPayError(null);
                        setModalStep("card_form");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-slate-200/80 bg-white hover:border-teal-300 hover:bg-emerald-50/30 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <RuPayBadgeLogo />
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-sm font-semibold text-slate-800 leading-tight">RuPay Card</p>
                        <div className="flex items-center gap-1 mt-1">
                          <RuPayLogo className="w-11 h-4.5" />
                          <span className="text-[10px] text-slate-400">Debit & Credit</span>
                        </div>
                      </div>
                      <FontAwesomeIcon icon={faChevronRight} className="text-slate-300 text-xs" />
                    </button>
                  </div>
                </div>

                {/* Net Banking */}
                <div>
                  <p className="px-1 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    More Options
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPayError(null);
                      setModalStep("netbanking");
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-slate-200/80 bg-white hover:border-teal-300 hover:bg-emerald-50/30 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <NetBankingLogo />
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-semibold text-slate-800 leading-tight">Net Banking</p>
                      <p className="text-[11px] text-slate-400">HDFC, ICICI, SBI, Axis & more</p>
                    </div>
                    <FontAwesomeIcon icon={faChevronRight} className="text-slate-300 text-xs" />
                  </button>
                </div>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
                  <FontAwesomeIcon icon={faLock} className="text-[10px]" />
                  256-bit SSL secured checkout
                </p>
              </div>
            </div>
          )}

          {/* ── STEP 3A: UPI QR CODE ── */}
          {modalStep === "upi_qr" && selectedUpi && (
            <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setModalStep("methods")}
                    aria-label="Back to payment methods"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                  </button>
                  <p className="text-white font-bold text-sm truncate">{selectedUpi.label}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-white font-bold text-base">₹{booking.amount}</span>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    aria-label="Cancel booking and close"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faXmark} className="text-sm" />
                  </button>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-center mb-1">
                  <selectedUpi.Logo className="w-24 h-11" />
                </div>

                <QRCode upiHandle={selectedUpi.upi} amount={booking.amount} ticketId={booking.ticketId} />

                <div className="flex justify-center mb-3.5 -mt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyUpi(selectedUpi.upi)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer
                      ${copiedUpi
                        ? "bg-emerald-50 border-emerald-200 text-teal-600"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    <FontAwesomeIcon icon={copiedUpi ? faCheck : faCopy} className="text-[10px]" />
                    {copiedUpi ? "UPI ID Copied" : "Copy UPI ID"}
                  </button>
                </div>

                {payError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">
                    {payError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => submitPayment(selectedUpi.label)}
                  disabled={payLoading}
                  className="w-full bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-100 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
                >
                  {payLoading ? (
                    <><FontAwesomeIcon icon={faSpinner} className="animate-spin" /> Verifying...</>
                  ) : (
                    <><FontAwesomeIcon icon={faCheckCircle} /> I&apos;ve Paid — Confirm Booking</>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3B: REALISTIC CREDIT / DEBIT / RUPAY CARD FORM ── */}
          {modalStep === "card_form" && (
            <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setModalStep("methods")}
                    aria-label="Back to payment methods"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                  </button>
                  <p className="text-white font-bold text-sm truncate">
                    {cardPreset === "rupay" ? "RuPay Card" : "Credit / Debit Card"}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-white font-bold text-base">₹{booking.amount}</span>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    aria-label="Cancel booking and close"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faXmark} className="text-sm" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleCardPay} autoComplete="off" className="p-4 overflow-y-auto space-y-3">
                {/* Interactive 3D-flipping live visual card (flips to back when focusing CVV!) */}
                <div style={{ perspective: "1000px" }} className="w-full h-[158px]">
                  <div
                    className="relative w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transformStyle: "preserve-3d",
                      transform: cardFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                    }}
                  >
                    {/* FRONT FACE */}
                    <div
                      style={{ backfaceVisibility: "hidden" }}
                      className={`absolute inset-0 rounded-2xl p-4 text-white shadow-lg bg-gradient-to-br ${cardSurfaceGradient} flex flex-col justify-between transition-colors duration-300`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="w-9 h-6 rounded-md bg-gradient-to-br from-amber-200 via-amber-300 to-yellow-500 border border-amber-200/70 shadow-inner" />
                        <div className="flex items-center gap-1">
                          {detectedNetwork === "Visa" && <VisaLogo />}
                          {detectedNetwork === "Mastercard" && <MastercardLogo />}
                          {detectedNetwork === "RuPay" && <RuPayLogo />}
                          {!detectedNetwork && (
                            <>
                              <VisaLogo className="w-9 h-5" />
                              <MastercardLogo className="w-8 h-5" />
                              <RuPayLogo className="w-10 h-5" />
                            </>
                          )}
                        </div>
                      </div>

                      {/* Live 4×4 digit-by-digit slots */}
                      <div className="flex items-center justify-between font-mono text-[16px] tracking-[0.14em] tabular-nums">
                        {maskedLiveCardNumber.map((group, gi) => (
                          <span key={gi} className="flex">
                            {group.split("").map((ch, ci) => (
                              <span
                                key={ci}
                                className={ch === "•" ? "text-white/35" : "text-white font-semibold"}
                              >
                                {ch}
                              </span>
                            ))}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-end justify-between gap-2 text-[10px] uppercase tracking-wider text-white/60">
                        <div className="min-w-0">
                          <p>Card Holder</p>
                          <p className={`text-xs font-semibold truncate mt-0.5 ${cardName ? "text-white" : "text-white/40"}`}>
                            {cardName || "YOUR NAME"}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p>Expires</p>
                          <p className={`text-xs font-semibold font-mono mt-0.5 ${cardExpiry ? "text-white" : "text-white/40"}`}>
                            {cardExpiry || "MM/YY"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* BACK FACE (visible when CVV focused) */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                      }}
                      className={`absolute inset-0 rounded-2xl text-white shadow-lg bg-gradient-to-br ${cardSurfaceGradient} overflow-hidden flex flex-col justify-between py-4`}
                    >
                      <div className="w-full h-9 bg-black/80 mt-1" />
                      <div className="px-4 space-y-1.5">
                        <p className="text-[9px] uppercase tracking-widest text-white/60 text-right">
                          CVV
                        </p>
                        <div className="flex items-center rounded-md overflow-hidden bg-white">
                          <div className="flex-1 h-8 bg-[repeating-linear-gradient(-45deg,#e2e8f0,#e2e8f0_6px,#f1f5f9_6px,#f1f5f9_12px)]" />
                          <div className="px-3 h-8 flex items-center justify-center bg-white font-mono text-sm font-bold text-slate-900 tracking-widest min-w-[56px]">
                            {cardCvv || "•••"}
                          </div>
                        </div>
                      </div>
                      <div className="px-4 flex items-center justify-between text-[9px] text-white/50">
                        <span>Secured Checkout</span>
                        {detectedNetwork === "Visa" && <VisaLogo />}
                        {detectedNetwork === "Mastercard" && <MastercardLogo />}
                        {detectedNetwork === "RuPay" && <RuPayLogo />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Number */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block mb-1.5">
                    Card Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={cardNumber}
                    onFocus={() => setCardFlipped(false)}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="0000 0000 0000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                  />
                </div>

                {/* Cardholder Name */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block mb-1.5">
                    Name on Card
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={cardName}
                    onFocus={() => setCardFlipped(false)}
                    onChange={(e) => setCardName(e.target.value.toUpperCase())}
                    placeholder="FULL NAME"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                  />
                </div>

                {/* Expiry + CVV */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block mb-1.5">
                      Expiry Date
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={cardExpiry}
                      onFocus={() => setCardFlipped(false)}
                      onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      placeholder="MM/YY"
                      maxLength={5}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block mb-1.5">
                      CVV
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      value={cardCvv}
                      onFocus={() => setCardFlipped(true)}
                      onBlur={() => setCardFlipped(false)}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      placeholder="•••"
                      maxLength={3}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                    />
                  </div>
                </div>

                {(cardError || payError) && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                    {cardError || payError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={payLoading}
                  className="w-full bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-100 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
                >
                  {payLoading ? (
                    <><FontAwesomeIcon icon={faSpinner} className="animate-spin" /> Processing...</>
                  ) : (
                    <><FontAwesomeIcon icon={faLock} className="text-xs" /> Pay ₹{booking.amount}</>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ── STEP 3C: NET BANKING ── */}
          {modalStep === "netbanking" && (
            <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setModalStep("methods")}
                    aria-label="Back to payment methods"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                  </button>
                  <p className="text-white font-bold text-sm truncate">Net Banking</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-white font-bold text-base">₹{booking.amount}</span>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    aria-label="Cancel booking and close"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faXmark} className="text-sm" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Select Your Bank
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {NET_BANKS.map((bank) => {
                    const active = selectedBank?.id === bank.id;
                    const BankLogo = bank.Logo;
                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        title={bank.name}
                        aria-label={bank.name}
                        aria-pressed={active}
                        className={`relative h-14 px-3 rounded-xl border flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer
                          ${active
                            ? "border-teal-400 bg-emerald-50/70 ring-1 ring-teal-300"
                            : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                      >
                        <BankLogo />
                        {active && (
                          <FontAwesomeIcon
                            icon={faCheck}
                            className="ev-icon-gradient text-[11px] absolute top-1.5 right-2"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {payError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                    {payError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!selectedBank || payLoading}
                  onClick={() => selectedBank && submitPayment(`Net Banking · ${selectedBank.name}`)}
                  className="w-full bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-100 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {payLoading ? (
                    <><FontAwesomeIcon icon={faSpinner} className="animate-spin" /> Redirecting...</>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faLock} className="text-xs" />
                      {selectedBank ? `Pay ₹${booking.amount} via ${selectedBank.name}` : `Pay ₹${booking.amount}`}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>,
        document.body
      )}

      {/* ── TOP CANCELLATION NOTICE BANNER (matches colored Toastify gradient style) ── */}
      {cancelNotice && createPortal(
        <div
          role="status"
          aria-live="polite"
          className="fixed top-6 inset-x-0 sm:inset-x-auto sm:right-6 z-[10003] flex justify-center sm:block px-4 sm:px-0 pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-xl bg-gradient-to-br from-red-400 to-rose-500 text-white text-sm font-medium shadow-lg shadow-rose-500/25 max-w-sm w-full sm:w-auto sm:min-w-[280px] animate-[fadeInUp_0.3s_ease_forwards]">
            <span className="flex-1 leading-snug">{cancelNotice}</span>
            <button
              type="button"
              onClick={() => setCancelNotice(null)}
              aria-label="Dismiss notification"
              className="text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <FontAwesomeIcon icon={faXmark} className="text-sm" />
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
