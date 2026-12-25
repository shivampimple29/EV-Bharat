import { useMemo } from "react";
import {
  GPayLogo, PhonePeLogo, PaytmLogo, BhimLogo, AmazonPayLogo,
  VisaLogo, MastercardLogo, RuPayLogo,
  HdfcLogo, IciciLogo, SbiLogo, AxisLogo, KotakLogo, PnbLogo,
} from "./PaymentLogos";

/**
 * Shared mini payment badge + deterministic barcode strip for Obsidian EV Passes
 * across BookingSection.jsx and MyTickets.jsx.
 */
export function PaymentMethodMiniBadge({ method }) {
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

export function TicketBarcodeStrip({ ticketId = "" }) {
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
