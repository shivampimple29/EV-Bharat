import { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays, faClock, faBolt, faIndianRupeeSign,
  faTicket, faXmark, faCheckCircle, faQrcode, faSpinner,
  faChevronRight, faChevronLeft, faCircleCheck, faLock,
} from "@fortawesome/free-solid-svg-icons";
import {
  GPayLogo, PhonePeLogo, PaytmLogo, BhimLogo, AmazonPayLogo,
  VisaLogo, MastercardLogo, RuPayLogo, CardGroupLogo, RuPayBadgeLogo, NetBankingLogo,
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

// ── Popular Indian banks for Net Banking ──────────────────────────────────────
const NET_BANKS = [
  { id: "hdfc", name: "HDFC Bank", code: "HDFC", color: "#004C8F" },
  { id: "icici", name: "ICICI Bank", code: "ICICI", color: "#F37021" },
  { id: "sbi", name: "SBI", code: "SBI", color: "#22409A" },
  { id: "axis", name: "Axis Bank", code: "AXIS", color: "#97144D" },
  { id: "kotak", name: "Kotak", code: "KOTAK", color: "#ED1C24" },
  { id: "pnb", name: "PNB", code: "PNB", color: "#A20E37" },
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

// ─────────────────────────────────────────────────────────────────────────────
export default function BookingSection({ station, embedded = false, onClose = null }) {
  // Live clock — ticks every 30s so past slots disappear automatically
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const todayStr = formatLocalDate(now);
  const tomorrowStr = useMemo(() => {
    const t = new Date(now);
    t.setDate(t.getDate() + 1);
    return formatLocalDate(t);
  }, [todayStr]); // eslint-disable-line react-hooks/exhaustive-deps

  // Form state
  const [slotDate, setSlotDate] = useState(() => getDefaultBookingDate(new Date()));
  const availableSlots = useMemo(() => {
    if (slotDate < todayStr) return [];
    if (slotDate === todayStr) {
      return TIME_SLOTS.filter((s) => s.hour > now.getHours());
    }
    return TIME_SLOTS;
  }, [slotDate, todayStr, now]);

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
  const [cardError, setCardError] = useState(null);

  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState(null);
  const [paid, setPaid] = useState(false);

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

  // ── Submit booking ──────────────────────────────────────────────────────────
  const handleBook = async () => {
    setFormError(null);

    const freshNow = new Date();
    const freshToday = formatLocalDate(freshNow);
    const chosenSlot = TIME_SLOTS.find((s) => s.label === slotTime);
    if (!chosenSlot || slotDate < freshToday || (slotDate === freshToday && chosenSlot.hour <= freshNow.getHours())) {
      setNow(freshNow);
      setFormError("This time slot has already passed. Please pick an upcoming slot.");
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
    setModalStep("ticket");
    setSelectedUpi(null);
    setSelectedBank(null);
    setCardNumber("");
    setCardName("");
    setCardExpiry("");
    setCardCvv("");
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
    if (!/^\d{3,4}$/.test(cardCvv)) {
      setCardError("Please enter a valid 3 or 4 digit CVV.");
      return;
    }

    const last4 = rawCardDigits.slice(-4);
    const label = `${detectedNetwork || "Card"} •••• ${last4}`;
    await submitPayment(label);
  };

  const resetForNewBooking = () => {
    setBooking(null);
    setPaid(false);
    setModalStep("ticket");
    setSelectedUpi(null);
    setSelectedBank(null);
    setCardNumber("");
    setCardName("");
    setCardExpiry("");
    setCardCvv("");
    setCardError(null);
    setPayError(null);
    setSlotDate(getDefaultBookingDate(new Date()));
    setNow(new Date());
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
        {/* Date */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
            <FontAwesomeIcon icon={faCalendarDays} className="mr-1.5 ev-icon-gradient" />Date
          </label>
          <input
            type="date"
            value={slotDate}
            min={todayStr}
            onChange={(e) => setSlotDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm text-gray-800 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all"
          />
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
                No more slots left today. Please choose tomorrow or a later date.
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
          {/* ── STEP 1: BOOKING TICKET CARD (genuine transparent radial cutout notches — blurred map shows right through!) ── */}
          {modalStep === "ticket" && (
            <div className="w-full max-w-sm drop-shadow-2xl">
              {/* Ticket top stub (no white background bleeding behind corners) */}
              <div className={`rounded-t-3xl px-5 py-4 flex items-center justify-between gap-2
                ${isPaid
                  ? "bg-gradient-to-br from-teal-500 to-emerald-400"
                  : "bg-gradient-to-r from-slate-900 to-slate-800"
                }`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <FontAwesomeIcon icon={isPaid ? faCircleCheck : faTicket} className="text-white text-lg shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white font-bold text-sm tracking-wide leading-tight">
                      {isPaid ? "Booking Confirmed" : "Booking Pending"}
                    </p>
                    <p className="text-white/70 text-[10px] font-mono mt-0.5 truncate">{booking.ticketId}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full
                    ${isPaid ? "bg-white/20 text-white" : "bg-yellow-400 text-yellow-900"}`}>
                    {isPaid ? "PAID" : "PENDING"}
                  </span>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    disabled={cancelLoading}
                    aria-label={isPaid ? "Close ticket" : "Cancel booking and close"}
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {cancelLoading
                      ? <FontAwesomeIcon icon={faSpinner} className="animate-spin text-xs" />
                      : <FontAwesomeIcon icon={faXmark} className="text-sm" />
                    }
                  </button>
                </div>
              </div>

              {/* Perforated ticket seam with genuine transparent semicircular side notches */}
              <div
                className={`relative h-[22px] flex items-center ${isPaid ? "bg-[#f2fbf8]" : "bg-white"}`}
                style={{
                  WebkitMaskImage:
                    "radial-gradient(circle 11px at 0 50%, transparent 10.5px, black 11px), radial-gradient(circle 11px at 100% 50%, transparent 10.5px, black 11px)",
                  WebkitMaskComposite: "source-in",
                  maskImage:
                    "radial-gradient(circle 11px at 0 50%, transparent 10.5px, black 11px), radial-gradient(circle 11px at 100% 50%, transparent 10.5px, black 11px)",
                  maskComposite: "intersect",
                }}
              >
                <div className="w-full mx-4 border-t-2 border-dashed border-slate-200" />
              </div>

              {/* Ticket body */}
              <div className={`rounded-b-3xl px-5 pt-2 pb-5 ${isPaid ? "bg-[#f2fbf8]" : "bg-white"}`}>
                <p className="font-bold text-slate-900 text-base leading-tight mb-0.5">{booking.stationName}</p>
                <p className="text-xs text-slate-400 mb-4">
                  {[booking.stationCity, booking.stationState].filter(Boolean).join(", ")}
                </p>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs mb-4">
                  <div>
                    <p className="text-slate-400 uppercase tracking-wide text-[9px] font-semibold">Date</p>
                    <p className="font-semibold text-slate-700 mt-0.5">{formatDate(booking.slotDate)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase tracking-wide text-[9px] font-semibold">Time</p>
                    <p className="font-semibold text-slate-700 mt-0.5">{booking.slotTime}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase tracking-wide text-[9px] font-semibold">Charger</p>
                    <p className="font-semibold text-slate-700 mt-0.5">{booking.chargerType}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase tracking-wide text-[9px] font-semibold">Duration</p>
                    <p className="font-semibold text-slate-700 mt-0.5">{booking.duration} hr{booking.duration > 1 ? "s" : ""}</p>
                  </div>
                </div>

                <div className={`flex items-center justify-between rounded-2xl px-4 py-3
                  ${isPaid ? "bg-emerald-100/80" : "bg-slate-50 border border-slate-100"}`}>
                  <div>
                    <p className="text-[9px] uppercase font-semibold text-slate-400 tracking-wide">Amount</p>
                    <p className={`text-lg font-bold ${isPaid ? "text-teal-600" : "text-slate-900"}`}>
                      ₹{booking.amount}
                    </p>
                  </div>
                  {isPaid ? (
                    <div className="flex items-center gap-1.5 text-teal-600">
                      <FontAwesomeIcon icon={faCheckCircle} className="text-xl" />
                      <div className="text-right">
                        <p className="text-xs font-bold">Payment Done</p>
                        <p className="text-[10px] text-teal-600/80 truncate max-w-[120px]">{booking.paymentMethod}</p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPayError(null);
                        setModalStep("methods");
                      }}
                      className="flex items-center gap-1.5 bg-gradient-to-br from-teal-500 to-emerald-400 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-emerald-200/70 active:scale-95 transition-all cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faQrcode} /> Pay Now
                      <FontAwesomeIcon icon={faChevronRight} className="text-[10px]" />
                    </button>
                  )}
                </div>

                {isPaid && (
                  <button
                    type="button"
                    onClick={resetForNewBooking}
                    className="w-full mt-4 py-2.5 border border-emerald-300 text-teal-600 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-all cursor-pointer"
                  >
                    + Book Another Slot
                  </button>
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

              <form onSubmit={handleCardPay} className="p-5 overflow-y-auto space-y-4">
                {/* Live visual mini card */}
                <div className="rounded-2xl p-4 text-white shadow-lg bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-5.5 rounded bg-amber-300/90 border border-amber-200/70" />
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
                  <p className="font-mono text-[15px] tracking-[0.16em] text-white/95">
                    {cardNumber || "•••• •••• •••• ••••"}
                  </p>
                  <div className="flex items-end justify-between gap-2 text-[10px] uppercase tracking-wider text-white/60">
                    <div className="min-w-0">
                      <p>Card Holder</p>
                      <p className="text-xs font-semibold text-white truncate mt-0.5">
                        {cardName || "FULL NAME"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p>Expires</p>
                      <p className="text-xs font-semibold font-mono text-white mt-0.5">
                        {cardExpiry || "MM/YY"}
                      </p>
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
                    autoComplete="cc-number"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="4532 •••• •••• 1234"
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
                    autoComplete="cc-name"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value.toUpperCase())}
                    placeholder="RAHUL SHARMA"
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
                      autoComplete="cc-exp"
                      value={cardExpiry}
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
                      autoComplete="cc-csc"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="•••"
                      maxLength={4}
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
                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border text-left transition-all cursor-pointer
                          ${active
                            ? "border-teal-400 bg-emerald-50/70"
                            : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                      >
                        <span
                          className="w-8 h-8 rounded-lg text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                          style={{ background: bank.color }}
                        >
                          {bank.code.slice(0, 2)}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {bank.name}
                        </span>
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
                    <><FontAwesomeIcon icon={faLock} className="text-xs" /> Pay ₹{booking.amount}</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>,
        document.body
      )}

      {/* ── TOP CANCELLATION NOTICE BANNER ── */}
      {cancelNotice && createPortal(
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 inset-x-0 z-[10003] flex justify-center px-4 pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-xl max-w-sm w-full">
            <FontAwesomeIcon icon={faXmark} className="text-red-400 text-sm shrink-0" />
            <span className="flex-1">{cancelNotice}</span>
            <button
              type="button"
              onClick={() => setCancelNotice(null)}
              aria-label="Dismiss notification"
              className="text-white/60 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <FontAwesomeIcon icon={faXmark} className="text-xs" />
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
