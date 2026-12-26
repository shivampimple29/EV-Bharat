import gpaySvg from "../../assets/payments/gpay.svg";
import phonepeSvg from "../../assets/payments/phonepe.svg";
import paytmSvg from "../../assets/payments/paytm.svg";
import bhimSvg from "../../assets/payments/bhim.svg";
import amazonpaySvg from "../../assets/payments/amazonpay.svg";
import rupaySvg from "../../assets/payments/rupay.svg";
import visaSvg from "../../assets/payments/visa.svg";
import mastercardSvg from "../../assets/payments/mastercard.svg";
import hdfcSvg from "../../assets/payments/hdfc.svg";
import iciciSvg from "../../assets/payments/icici.svg";
import sbiSvg from "../../assets/payments/sbi.svg";
import axisSvg from "../../assets/payments/axis.svg";
import kotakSvg from "../../assets/payments/kotak.svg";
import pnbSvg from "../../assets/payments/pnb.svg";

/**
 * Official multi-color payment brand SVGs bundled locally from Wikimedia Commons.
 * Zero CDN flakiness, 100% genuine official wordmarks & proportions.
 */

export function GPayLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center px-2 shrink-0`}>
      <img src={gpaySvg} alt="Google Pay" className="max-h-5 w-auto object-contain" />
    </div>
  );
}

export function PhonePeLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center px-1.5 shrink-0`}>
      <img src={phonepeSvg} alt="PhonePe" className="max-h-5 w-auto object-contain" />
    </div>
  );
}

export function PaytmLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center px-2 shrink-0`}>
      <img src={paytmSvg} alt="Paytm" className="max-h-3.5 w-auto object-contain" />
    </div>
  );
}

export function BhimLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center px-2 shrink-0`}>
      <img src={bhimSvg} alt="BHIM UPI" className="max-h-5 w-auto object-contain" />
    </div>
  );
}

export function AmazonPayLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center px-1.5 shrink-0`}>
      <img src={amazonpaySvg} alt="Amazon Pay" className="max-h-4 w-auto object-contain" />
    </div>
  );
}

export function VisaLogo({ className = "h-5 px-1.5" }) {
  return (
    <span className={`${className} rounded bg-white border border-slate-200/80 inline-flex items-center justify-center shrink-0`}>
      <img src={visaSvg} alt="Visa" className="h-2.5 w-auto object-contain" />
    </span>
  );
}

export function MastercardLogo({ className = "h-5 px-1.5" }) {
  return (
    <span className={`${className} rounded bg-white border border-slate-200/80 inline-flex items-center justify-center shrink-0`}>
      <img src={mastercardSvg} alt="Mastercard" className="h-3.5 w-auto object-contain" />
    </span>
  );
}

export function RuPayLogo({ className = "h-5 px-1.5" }) {
  return (
    <span className={`${className} rounded bg-white border border-slate-200/80 inline-flex items-center justify-center shrink-0`}>
      <img src={rupaySvg} alt="RuPay" className="h-3 w-auto object-contain" />
    </span>
  );
}

export function CardGroupLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center gap-1 px-1.5 shrink-0`}>
      <img src={visaSvg} alt="Visa" className="h-2.5 w-auto object-contain" />
      <img src={mastercardSvg} alt="Mastercard" className="h-3.5 w-auto object-contain" />
    </div>
  );
}

export function RuPayBadgeLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center px-2 shrink-0`}>
      <img src={rupaySvg} alt="RuPay" className="max-h-4 w-auto object-contain" />
    </div>
  );
}

export function NetBankingLogo({ className = "w-16 h-9" }) {
  return (
    <div className={`${className} rounded-xl bg-teal-50 border border-teal-200/70 flex items-center justify-center shrink-0`}>
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#0f766e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10L12 4l9 6" />
        <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
        <path d="M3 18h18" />
      </svg>
    </div>
  );
}

// ── Official Indian Bank SVGs for Net Banking ────────────────────────────────
export function HdfcLogo() {
  return <img src={hdfcSvg} alt="HDFC Bank" className="h-5 max-w-[104px] w-auto object-contain" />;
}
export function IciciLogo() {
  return <img src={iciciSvg} alt="ICICI Bank" className="h-6 max-w-[104px] w-auto object-contain" />;
}
export function SbiLogo() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <img src={sbiSvg} alt="SBI" className="w-5 h-5 object-contain shrink-0" />
      <span className="text-xs font-bold text-[#22409A] tracking-tight">SBI</span>
    </span>
  );
}
export function AxisLogo() {
  return <img src={axisSvg} alt="Axis Bank" className="h-5 max-w-[104px] w-auto object-contain" />;
}
export function KotakLogo() {
  return <img src={kotakSvg} alt="Kotak Mahindra Bank" className="h-6 max-w-[104px] w-auto object-contain" />;
}
export function PnbLogo() {
  return <img src={pnbSvg} alt="Punjab National Bank" className="h-6 max-w-[104px] w-auto object-contain" />;
}

// ── Card utilities (formatting, network detection, Luhn validation) ──────────
export function detectCardNetwork(digits) {
  if (!digits) return null;
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "Mastercard";
  if (/^(60|65|81|82|508|353|356)/.test(digits)) return "RuPay";
  return null;
}

export function formatCardNumber(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiry(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function luhnCheck(digits) {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isExpiryValid(expiry) {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  return year > curYear || (year === curYear && month >= curMonth);
}
