import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTicket, faBolt, faClock,
  faChevronLeft, faChevronRight, faChevronDown, faArrowLeft,
  faQrcode, faCheckCircle, faSpinner, faXmark,
  faCopy, faCheck, faLock, faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import EVLoader from "../../EVLoader";
import { evToast } from "../../EVToast";
import {
  GPayLogo, PhonePeLogo, PaytmLogo, BhimLogo, AmazonPayLogo,
} from "../../Stationlist/PaymentLogos";
import { PaymentMethodMiniBadge, TicketBarcodeStrip } from "../../Stationlist/EVPassPrimitives";

const UPI_APPS = [
  { id: "gpay", label: "Google Pay", upi: "evbharat@okicici", Logo: GPayLogo },
  { id: "phonepe", label: "PhonePe", upi: "evbharat@ybl", Logo: PhonePeLogo },
  { id: "paytm", label: "Paytm", upi: "evbharat@paytm", Logo: PaytmLogo },
  { id: "bhim", label: "BHIM UPI", upi: "evbharat@upi", Logo: BhimLogo },
  { id: "amazonpay", label: "Amazon Pay", upi: "evbharat@apl", Logo: AmazonPayLogo },
];

const formatDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });

const formatShortDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric", month: "short",
  });

const shortChargerLabel = (type = "") => {
  const cleaned = type.split("(")[0].trim();
  return cleaned || type || "EV";
};

function parseBookingTimestamp(b) {
  if (!b?.slotDate) return 0;
  const datePart = new Date(b.slotDate + "T00:00:00");
  if (Number.isNaN(datePart.getTime())) return 0;
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((b.slotTime || "").trim());
  if (match) {
    let hour = parseInt(match[1], 10);
    const min = parseInt(match[2], 10);
    const meridiem = match[3].toUpperCase();
    if (meridiem === "PM" && hour !== 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;
    datePart.setHours(hour, min, 0, 0);
  }
  return datePart.getTime();
}

function PaymentQRCode({ upiHandle, amount, ticketId }) {
  const upiDeep = `upi://pay?pa=${upiHandle}&pn=EV+Bharat&am=${amount}&cu=INR&tn=Ticket-${ticketId}`;
  return (
    <div className="flex flex-col items-center gap-2.5 py-3">
      <div className="p-3 bg-white rounded-2xl shadow-md border border-slate-100">
        <img
          src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiDeep)}`}
          alt="UPI QR Code"
          width={160}
          height={160}
          className="rounded-lg"
        />
      </div>
      <p className="text-xs text-slate-500 text-center">
        Scan with any UPI app · <span className="font-semibold text-slate-800">₹{amount}</span>
      </p>
      <p className="text-[11px] font-mono text-slate-400">{upiHandle}</p>
    </div>
  );
}

/**
 * Reusable Obsidian EV Pass Card (used for both the inline "Next Up" Hero Pass
 * and the tap-to-open Pass Detail Modal).
 */
function ObsidianPassCard({
  booking: b,
  eyebrow = "EV Bharat Pass",
  activeView = "details",
  onViewChange,
  copiedId,
  onCopyId,
  onClose,
  onViewStation,
  onPay,
  onCancel,
}) {
  const isPaid = b.paymentStatus === "paid";
  const isPending = b.paymentStatus === "pending";
  const isCancelled = b.paymentStatus === "cancelled";
  const locationText = [b.stationCity, b.stationState].filter(Boolean).join(", ");

  const stubBg = isPaid
    ? "radial-gradient(circle at 88% 8%, rgba(20, 184, 166, 0.28), transparent 54%), linear-gradient(160deg, #0b1220 0%, #162033 100%)"
    : isPending
      ? "radial-gradient(circle at 88% 8%, rgba(245, 158, 11, 0.16), transparent 52%), linear-gradient(160deg, #0b1220 0%, #1a2436 100%)"
      : "linear-gradient(160deg, #334155 0%, #1e293b 100%)";

  const crownClass = isPaid
    ? "bg-gradient-to-r from-teal-400 via-emerald-300 to-teal-500"
    : isPending
      ? "bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400"
      : "bg-slate-400/60";

  const statusBadgeClass = isPaid
    ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/25"
    : isPending
      ? "bg-amber-400/15 text-amber-300 border-amber-400/25"
      : "bg-white/10 text-slate-300 border-white/15";

  const statusLabel = isPaid ? "CONFIRMED" : isPending ? "PENDING" : "CANCELLED";

  return (
    <div className={`w-full drop-shadow-[0_12px_30px_rgba(15,23,42,0.14)] ${isCancelled ? "opacity-90" : ""}`}>
      {/* Top Obsidian Stub with seamless top half of radial side cutouts */}
      <div
        className="relative rounded-t-3xl px-5 pt-4 pb-5 text-white overflow-hidden"
        style={{
          background: stubBg,
          WebkitMaskImage:
            "radial-gradient(circle 10px at 0 100%, transparent 9.5px, black 10px), radial-gradient(circle 10px at 100% 100%, transparent 9.5px, black 10px)",
          WebkitMaskComposite: "source-in",
          maskImage:
            "radial-gradient(circle 10px at 0 100%, transparent 9.5px, black 10px), radial-gradient(circle 10px at 100% 100%, transparent 9.5px, black 10px)",
          maskComposite: "intersect",
        }}
      >
        <span aria-hidden="true" className={`absolute top-0 inset-x-0 h-[3px] ${crownClass}`} />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                isCancelled ? "bg-white/15" : "bg-gradient-to-br from-teal-500 to-emerald-400"
              }`}
            >
              <FontAwesomeIcon icon={faBolt} className="text-white text-[10px]" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70 truncate">
              {eyebrow}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[10px] font-bold tracking-[0.06em] px-2.5 py-0.5 rounded-full border ${statusBadgeClass}`}>
              {statusLabel}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close ticket pass"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              >
                <FontAwesomeIcon icon={faXmark} className="text-xs" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3.5">
          <h2 className="text-[20px] font-bold text-white leading-tight tracking-tight truncate">
            {b.stationName}
          </h2>
          {locationText && (
            <p className="text-xs text-slate-400 mt-0.5 truncate">{locationText}</p>
          )}
        </div>
      </div>

      {/* Crisp Pure White Boarding Pass Body with seamless bottom half of cutouts */}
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
        {/* Interactive Pass Details / Entry QR switch for Confirmed tickets */}
        {isPaid && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-4">
            <button
              type="button"
              onClick={() => onViewChange("details")}
              aria-pressed={activeView === "details"}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeView === "details"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Pass Details
            </button>
            <button
              type="button"
              onClick={() => onViewChange("qr")}
              aria-pressed={activeView === "qr"}
              className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeView === "qr"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <FontAwesomeIcon
                icon={faQrcode}
                className={`text-[11px] ${activeView === "qr" ? "ev-icon-gradient" : ""}`}
              />
              Entry QR
            </button>
          </div>
        )}

        {isPaid && activeView === "qr" ? (
          <div className="flex flex-col items-center text-center py-2 animate-[fadeInUp_0.2s_ease_forwards]">
            <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                  JSON.stringify({
                    ticketId: b.ticketId,
                    station: b.stationName,
                    date: b.slotDate,
                    time: b.slotTime,
                    charger: b.chargerType,
                    duration: b.duration,
                  })
                )}`}
                alt="Booking check-in QR code"
                width={160}
                height={160}
                className="rounded-lg"
              />
            </div>
            <p className="text-xs font-semibold text-slate-900 mt-3 tabular-nums">
              {formatDate(b.slotDate)} · {b.slotTime}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Show this QR pass at the charger on arrival
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Unified 2x2 Boarding-Pass Spec Grid */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 overflow-hidden divide-y divide-slate-100">
              <div className="grid grid-cols-2 divide-x divide-slate-100">
                <div className="px-3.5 py-2.5 min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Date
                  </p>
                  <p className="text-[13px] font-bold text-slate-900 mt-0.5 tabular-nums leading-snug">
                    {formatDate(b.slotDate)}
                  </p>
                </div>
                <div className="px-3.5 py-2.5 min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Slot Time
                  </p>
                  <p className="text-[15px] font-bold text-slate-900 mt-0.5 tabular-nums leading-tight">
                    {b.slotTime}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-slate-100 bg-slate-50/50">
                <div className="px-3.5 py-2.5 min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Charger
                  </p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5 flex items-start gap-1.5 min-w-0 leading-snug">
                    <FontAwesomeIcon
                      icon={faBolt}
                      className={`text-[10px] shrink-0 mt-0.5 ${isCancelled ? "text-slate-400" : "ev-icon-gradient"}`}
                    />
                    <span className="break-words">{b.chargerType}</span>
                  </p>
                </div>
                <div className="px-3.5 py-2.5 min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Duration
                  </p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5 flex items-center gap-1.5 tabular-nums">
                    <FontAwesomeIcon
                      icon={faClock}
                      className={`text-[10px] shrink-0 ${isCancelled ? "text-slate-400" : "ev-icon-gradient"}`}
                    />
                    <span>{b.duration} {b.duration === 1 ? "Hour" : "Hours"}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Connected Receipt Strip */}
            <div
              className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 ${
                isPaid
                  ? "border-emerald-200/70 bg-gradient-to-br from-slate-50 via-white to-emerald-50/60"
                  : "border-slate-200/80 bg-slate-50"
              }`}
            >
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Ticket ID
                </p>
                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-slate-800 truncate">
                    {b.ticketId}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCopyId(b.ticketId)}
                    aria-label="Copy ticket ID"
                    title="Copy ticket ID"
                    className="text-slate-400 hover:text-teal-600 transition-colors shrink-0 cursor-pointer"
                  >
                    <FontAwesomeIcon
                      icon={copiedId === b.ticketId ? faCheck : faCopy}
                      className={`text-[11px] ${copiedId === b.ticketId ? "text-teal-500" : ""}`}
                    />
                  </button>
                </div>
              </div>

              <div
                className={`pl-3 border-l text-right shrink-0 ${
                  isPaid ? "border-emerald-200/60" : "border-slate-200/80"
                }`}
              >
                <p
                  className={`text-[9px] font-bold uppercase tracking-[0.14em] ${
                    isPaid ? "text-teal-600" : isCancelled ? "text-slate-400" : "text-amber-600"
                  }`}
                >
                  {isPaid ? "Paid" : isCancelled ? "Cancelled" : "Total Due"}
                </p>
                <div className="flex items-center justify-end gap-2 mt-0.5">
                  {isPaid && b.paymentMethod && (
                    <PaymentMethodMiniBadge method={b.paymentMethod} />
                  )}
                  <span
                    className={`text-base font-bold leading-none tabular-nums ${
                      isCancelled ? "text-slate-400 line-through" : "text-slate-900"
                    }`}
                  >
                    ₹{b.amount}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        {isPaid && (
          <>
            <button
              type="button"
              onClick={() => onViewStation(b.stationId)}
              className="group w-full mt-4 py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>View Station on Map</span>
              <FontAwesomeIcon
                icon={faChevronRight}
                className="text-[10px] text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </button>
            {activeView === "details" && <TicketBarcodeStrip ticketId={b.ticketId} />}
          </>
        )}

        {isPending && (
          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => onCancel(b._id)}
              className="py-2.5 px-3 rounded-xl bg-white border border-rose-200 text-rose-500 text-xs font-semibold hover:bg-rose-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              Cancel Booking
            </button>
            <button
              type="button"
              onClick={() => onPay(b)}
              className="flex items-center justify-center gap-1.5 bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-2.5 px-3 rounded-xl text-xs font-bold shadow-md shadow-emerald-200/60 active:scale-[0.98] transition-all cursor-pointer"
            >
              <FontAwesomeIcon icon={faQrcode} className="text-[11px]" />
              Pay ₹{b.amount}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Compact scannable row (~72px tall) designed for accounts with 40+ bookings.
 * Tapping opens the full ObsidianPassCard modal.
 */
function CompactTicketRow({ booking: b, onOpen, onQuickPay }) {
  const isPaid = b.paymentStatus === "paid";
  const isPending = b.paymentStatus === "pending";
  const isCancelled = b.paymentStatus === "cancelled";

  const accentBar = isPaid
    ? "bg-gradient-to-b from-teal-500 to-emerald-400"
    : isPending
      ? "bg-amber-400"
      : "bg-slate-300";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(b)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(b);
        }
      }}
      className={`group relative flex items-center gap-3 bg-white rounded-2xl border border-slate-200/80 pl-3.5 pr-3 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)] active:scale-[0.99] transition-all cursor-pointer overflow-hidden ${
        isCancelled ? "opacity-75" : ""
      }`}
    >
      {/* Left vertical status accent */}
      <span aria-hidden="true" className={`w-1 self-stretch rounded-full shrink-0 ${accentBar}`} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-[14px] font-semibold text-slate-900 truncate leading-tight">
            {b.stationName}
          </p>
          {isPaid && (
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-50 text-teal-600">
              Paid
            </span>
          )}
          {isPending && (
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-50 text-amber-600">
              Due
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-1 truncate tabular-nums">
          {formatShortDate(b.slotDate)} · {b.slotTime} · {shortChargerLabel(b.chargerType)}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isPending ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickPay(b);
            }}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-400 text-white text-xs font-bold shadow-sm shadow-emerald-200/70 active:scale-95 transition-all cursor-pointer"
          >
            Pay ₹{b.amount}
          </button>
        ) : (
          <span
            className={`text-sm font-bold tabular-nums ${
              isCancelled ? "text-slate-400 line-through" : "text-slate-900"
            }`}
          >
            ₹{b.amount}
          </span>
        )}
        <FontAwesomeIcon
          icon={faChevronRight}
          className="text-[11px] text-slate-300 group-hover:text-slate-500 transition-colors"
        />
      </div>
    </div>
  );
}

export default function MyTickets() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);

  // Selected ticket modal + pass view toggles
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [heroView, setHeroView] = useState("details");
  const [modalView, setModalView] = useState("details");
  const [copiedId, setCopiedId] = useState(null);

  // Payment modal state
  const [payModal, setPayModal] = useState(null);
  const [selPay, setSelPay] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [payLoad, setPayLoad] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("https://ev-bharat-backend-j5s4.onrender.com/api/bookings/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch (err) {
      console.error(err);
      evToast.error("Failed to load tickets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // Close ticket/payment modal with Escape
  useEffect(() => {
    if (!selectedTicket && !payModal) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (payModal) {
          closePayModal();
        } else {
          setSelectedTicket(null);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedTicket, payModal]);

  const handleCopyTicketId = async (ticketId) => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopiedId(ticketId);
      evToast.copied("Ticket ID");
      setTimeout(() => setCopiedId((prev) => (prev === ticketId ? null : prev)), 2000);
    } catch {
      evToast.error("Could not copy Ticket ID.");
    }
  };

  const handleCopyUpi = async (upiId) => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      evToast.copied("UPI ID");
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      evToast.error("Could not copy UPI ID.");
    }
  };

  const openTicketModal = (ticket) => {
    setModalView("details");
    setSelectedTicket(ticket);
  };

  const openPayModal = (ticket) => {
    setSelectedTicket(null);
    setPayModal(ticket);
    setSelPay(null);
    setShowQR(false);
    setCopiedUpi(false);
  };

  const closePayModal = () => {
    setPayModal(null);
    setSelPay(null);
    setShowQR(false);
    setCopiedUpi(false);
  };

  const handleConfirmPayment = async () => {
    if (!selPay || !payModal) return;
    setPayLoad(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`https://ev-bharat-backend-j5s4.onrender.com/api/bookings/${payModal._id}/pay`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ paymentMethod: selPay.label }),
      });
      const data = await res.json();
      if (!res.ok) {
        evToast.error(data.message || "Payment failed.");
        return;
      }
      setBookings((prev) => prev.map((b) => (b._id === payModal._id ? data.booking : b)));
      closePayModal();
      evToast.success("Payment successful. Your slot is confirmed.");
    } catch {
      evToast.error("Network error.");
    } finally {
      setPayLoad(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`https://ev-bharat-backend-j5s4.onrender.com/api/bookings/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        evToast.error(data.message || "Cancellation failed.");
        return;
      }
      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, paymentStatus: "cancelled" } : b))
      );
      setSelectedTicket((prev) =>
        prev?._id === id ? { ...prev, paymentStatus: "cancelled" } : prev
      );
      evToast.error("Your booking has been cancelled.");
    } catch {
      evToast.error("Cancellation failed.");
    }
  };

  // Counts across all tickets (for segmented bar + summary)
  const counts = useMemo(
    () => ({
      all: bookings.length,
      paid: bookings.filter((b) => b.paymentStatus === "paid").length,
      pending: bookings.filter((b) => b.paymentStatus === "pending").length,
      cancelled: bookings.filter((b) => b.paymentStatus === "cancelled").length,
    }),
    [bookings]
  );

  // Instant client-side search filter
  const query = searchQuery.trim().toLowerCase();
  const searchedBookings = useMemo(() => {
    if (!query) return bookings;
    return bookings.filter((b) => {
      const hay = [
        b.stationName,
        b.stationCity,
        b.stationState,
        b.ticketId,
        b.chargerType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });
  }, [bookings, query]);

  // Smart wallet grouping: Confirmed upcoming first -> Pending -> Rest confirmed -> Cancelled (collapsible)
  const grouped = useMemo(() => {
    const nowTs = Date.now();
    const paidList = searchedBookings.filter((b) => b.paymentStatus === "paid");
    const pendingList = searchedBookings
      .filter((b) => b.paymentStatus === "pending")
      .sort((a, b) => parseBookingTimestamp(b) - parseBookingTimestamp(a));
    const cancelledList = searchedBookings
      .filter((b) => b.paymentStatus === "cancelled")
      .sort((a, b) => parseBookingTimestamp(b) - parseBookingTimestamp(a));

    const upcomingPaid = paidList
      .filter((b) => parseBookingTimestamp(b) >= nowTs - 60 * 60 * 1000)
      .sort((a, b) => parseBookingTimestamp(a) - parseBookingTimestamp(b));
    const pastPaid = paidList
      .filter((b) => parseBookingTimestamp(b) < nowTs - 60 * 60 * 1000)
      .sort((a, b) => parseBookingTimestamp(b) - parseBookingTimestamp(a));

    const sortedPaid = [...upcomingPaid, ...pastPaid];
    const showHero = !query && (filter === "all" || filter === "paid") && sortedPaid.length > 0;
    const heroTicket = showHero ? sortedPaid[0] : null;
    const remainingPaid = heroTicket ? sortedPaid.slice(1) : sortedPaid;

    return { heroTicket, remainingPaid, pendingList, cancelledList, sortedPaid };
  }, [searchedBookings, filter, query]);

  const filterEmpty =
    (filter === "all" && searchedBookings.length === 0) ||
    (filter === "paid" && grouped.sortedPaid.length === 0) ||
    (filter === "pending" && grouped.pendingList.length === 0) ||
    (filter === "cancelled" && grouped.cancelledList.length === 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* ── Luminous White Header (with subtle emerald sheen & elevated back button) ── */}
      <div
        className="bg-white border-b border-slate-200/70 px-4 pt-5 pb-4"
        style={{
          backgroundImage:
            "radial-gradient(circle at 92% 0%, rgba(20, 184, 166, 0.10), transparent 46%)",
        }}
      >
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="w-10 h-10 rounded-xl bg-white border border-slate-200/90 shadow-[0_3px_10px_rgba(15,23,42,0.06)] hover:border-teal-300 hover:shadow-[0_4px_14px_rgba(20,184,166,0.16)] flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="ev-icon-gradient text-sm" />
              </button>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-tight">
                My Tickets
              </h1>
            </div>
          </div>

          {/* Hero-style Search Bar (soft emerald ambient glow + crisp pure white card) */}
          <div className="relative group">
            <div
              aria-hidden="true"
              className="absolute -inset-0.5 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-400 blur-sm opacity-15 group-hover:opacity-25 group-focus-within:opacity-45 transition-all duration-300"
            />
            <div className="relative bg-white rounded-2xl pl-3.5 pr-2 py-2.5 flex items-center gap-2.5 border border-slate-200/70 shadow-[0_8px_24px_rgba(6,78,59,0.08)]">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="ev-icon-gradient text-sm shrink-0"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search station, city, or ticket ID..."
                className="flex-1 bg-transparent outline-none text-sm text-slate-800 placeholder:text-slate-400 min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <FontAwesomeIcon icon={faXmark} className="text-xs" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Crisp Floating 4-Column Filter Bar (Obsidian active tab echoes the EV Pass!) ── */}
      <div className="sticky top-0 z-10 bg-slate-50/90 backdrop-blur-md border-b border-slate-200/50 px-4 py-3">
        <div className="max-w-2xl mx-auto grid grid-cols-4 gap-2">
          {[
            { key: "all", label: "All", countTone: "text-slate-500" },
            { key: "paid", label: "Confirmed", countTone: "text-teal-600" },
            { key: "pending", label: "Pending", countTone: "text-amber-600" },
            { key: "cancelled", label: "Cancelled", countTone: "text-slate-400" },
          ].map(({ key, label, countTone }) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={active}
                className={`py-2.5 px-1 rounded-xl text-center border transition-all active:scale-[0.97] cursor-pointer ${
                  active
                    ? "bg-gradient-to-br from-[#0b1220] to-[#1a2436] text-white border-transparent shadow-md shadow-slate-900/15"
                    : "bg-white text-slate-600 border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-slate-300"
                }`}
              >
                <span className="block text-[11px] font-semibold leading-none">{label}</span>
                <span
                  className={`block text-[10px] font-bold mt-1 tabular-nums leading-none ${
                    active ? "text-emerald-300" : countTone
                  }`}
                >
                  {counts[key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Wallet Content ── */}
      <div className="max-w-2xl mx-auto px-4 pt-5 space-y-6">
        {loading && <EVLoader label="Loading Tickets..." className="py-20" />}

        {!loading && filterEmpty && (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center">
              <FontAwesomeIcon icon={faTicket} className="text-2xl text-slate-300" />
            </div>
            <p className="font-bold text-slate-700 text-base">
              {query
                ? "No matching tickets"
                : `No ${filter === "paid" ? "confirmed" : filter !== "all" ? filter : ""} tickets yet`}
            </p>
            <p className="text-xs text-slate-400 max-w-[240px]">
              {query
                ? "Try a different station name, city, or ticket ID."
                : "Book a charging slot from any station page to see your passes here."}
            </p>
            {!query && (
              <button
                type="button"
                onClick={() => navigate("/stations")}
                className="mt-2 bg-gradient-to-br from-teal-500 to-emerald-400 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-emerald-200/70 active:scale-95 transition-all cursor-pointer"
              >
                Browse Stations
              </button>
            )}
          </div>
        )}

        {/* ── HERO "NEXT UP" OBSIDIAN EV PASS ── */}
        {!loading && grouped.heroTicket && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                Next Up
              </p>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                Tap Entry QR at station
              </span>
            </div>
            <ObsidianPassCard
              booking={grouped.heroTicket}
              eyebrow="Next Charging Pass"
              activeView={heroView}
              onViewChange={setHeroView}
              copiedId={copiedId}
              onCopyId={handleCopyTicketId}
              onViewStation={(stationId) => navigate(`/stations/${stationId}`)}
              onPay={openPayModal}
              onCancel={handleCancel}
            />
          </section>
        )}

        {/* ── PENDING / ACTION NEEDED ── */}
        {!loading && (filter === "all" || filter === "pending") && grouped.pendingList.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-600">
                Action Needed
              </p>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {grouped.pendingList.length} pending
              </span>
            </div>
            <div className="space-y-2">
              {grouped.pendingList.map((b) => (
                <CompactTicketRow
                  key={b._id}
                  booking={b}
                  onOpen={openTicketModal}
                  onQuickPay={openPayModal}
                />
              ))}
            </div>
          </section>
        )}

        {/* ── REMAINING CONFIRMED PASSES (compact scannable rows) ── */}
        {!loading && (filter === "all" || filter === "paid") && grouped.remainingPaid.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                {grouped.heroTicket ? "More Confirmed" : "Confirmed Passes"}
              </p>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {grouped.remainingPaid.length} {grouped.remainingPaid.length === 1 ? "pass" : "passes"}
              </span>
            </div>
            <div className="space-y-2">
              {grouped.remainingPaid.map((b) => (
                <CompactTicketRow
                  key={b._id}
                  booking={b}
                  onOpen={openTicketModal}
                  onQuickPay={openPayModal}
                />
              ))}
            </div>
          </section>
        )}

        {/* ── CANCELLED (collapsible in All view; always expanded in Cancelled tab or search) ── */}
        {!loading && (filter === "all" || filter === "cancelled") && grouped.cancelledList.length > 0 && (
          <section className="space-y-2.5">
            {filter === "all" && !query ? (
              <button
                type="button"
                onClick={() => setShowCancelled((v) => !v)}
                aria-expanded={showCancelled}
                className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-white border border-slate-200/80 text-left hover:bg-slate-50/80 active:scale-[0.99] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                  <span className="text-xs font-semibold text-slate-600">
                    Cancelled Tickets
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 tabular-nums">
                    {grouped.cancelledList.length}
                  </span>
                </div>
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className={`text-xs text-slate-400 transition-transform duration-200 ${
                    showCancelled ? "rotate-180" : ""
                  }`}
                />
              </button>
            ) : (
              <div className="flex items-center justify-between px-0.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Cancelled
                </p>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {grouped.cancelledList.length}
                </span>
              </div>
            )}

            {(filter === "cancelled" || Boolean(query) || showCancelled) && (
              <div className="space-y-2 animate-[fadeInUp_0.2s_ease_forwards]">
                {grouped.cancelledList.map((b) => (
                  <CompactTicketRow
                    key={b._id}
                    booking={b}
                    onOpen={openTicketModal}
                    onQuickPay={openPayModal}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* ── TAP-TO-OPEN FULL OBSIDIAN EV PASS MODAL ── */}
      {selectedTicket &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedTicket(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[10002] flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm my-auto animate-[fadeInUp_0.25s_ease_forwards]"
            >
              <ObsidianPassCard
                booking={selectedTicket}
                activeView={modalView}
                onViewChange={setModalView}
                copiedId={copiedId}
                onCopyId={handleCopyTicketId}
                onClose={() => setSelectedTicket(null)}
                onViewStation={(stationId) => {
                  setSelectedTicket(null);
                  navigate(`/stations/${stationId}`);
                }}
                onPay={openPayModal}
                onCancel={handleCancel}
              />
            </div>
          </div>,
          document.body
        )}

      {/* ── UNIFIED PAYMENT MODAL (official local SVG logos) ── */}
      {payModal &&
        createPortal(
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[10002] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-[fadeInUp_0.25s_ease_forwards]">
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {showQR && (
                    <button
                      type="button"
                      onClick={() => setShowQR(false)}
                      aria-label="Back to payment methods"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                    </button>
                  )}
                  <div className="min-w-0">
                    <p className="text-white font-bold text-sm truncate">
                      {showQR && selPay ? selPay.label : "Complete Payment"}
                    </p>
                    <p className="text-white/60 text-[10px] font-mono truncate">
                      Ticket · {payModal.ticketId}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-white font-bold text-base tabular-nums">₹{payModal.amount}</span>
                  <button
                    type="button"
                    onClick={closePayModal}
                    aria-label="Close payment modal"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faXmark} className="text-sm" />
                  </button>
                </div>
              </div>

              <div className="p-5">
                {!showQR ? (
                  <>
                    <p className="px-1 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      Select UPI App
                    </p>
                    <div className="space-y-1.5">
                      {UPI_APPS.map((app) => {
                        const Logo = app.Logo;
                        const active = selPay?.id === app.id;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              setSelPay(app);
                              setShowQR(true);
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer ${
                              active
                                ? "border-teal-400 bg-emerald-50/40"
                                : "border-slate-200/80 bg-white hover:border-teal-300 hover:bg-emerald-50/30"
                            }`}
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
                    <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 mt-4">
                      <FontAwesomeIcon icon={faLock} className="text-[10px]" />
                      256-bit SSL secured checkout
                    </p>
                  </>
                ) : (
                  selPay && (
                    <>
                      <div className="flex items-center justify-center mb-1">
                        <selPay.Logo className="w-24 h-11" />
                      </div>
                      <PaymentQRCode
                        upiHandle={selPay.upi}
                        amount={payModal.amount}
                        ticketId={payModal.ticketId}
                      />
                      <div className="flex justify-center mb-3.5 -mt-1">
                        <button
                          type="button"
                          onClick={() => handleCopyUpi(selPay.upi)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer ${
                            copiedUpi
                              ? "bg-emerald-50 border-emerald-200 text-teal-600"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <FontAwesomeIcon icon={copiedUpi ? faCheck : faCopy} className="text-[10px]" />
                          {copiedUpi ? "UPI ID Copied" : "Copy UPI ID"}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleConfirmPayment}
                        disabled={payLoad}
                        className="w-full bg-gradient-to-br from-teal-500 to-emerald-400 text-white py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-100 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
                      >
                        {payLoad ? (
                          <><FontAwesomeIcon icon={faSpinner} className="animate-spin" /> Verifying...</>
                        ) : (
                          <><FontAwesomeIcon icon={faCheckCircle} /> I&apos;ve Paid — Confirm Booking</>
                        )}
                      </button>
                    </>
                  )
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
