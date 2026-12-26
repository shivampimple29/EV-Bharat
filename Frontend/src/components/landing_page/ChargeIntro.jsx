import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt } from "@fortawesome/free-solid-svg-icons";

const BIG_LOGO_SIZE = 112; // exact diameter matching Hero badge handoff scale
const RADIUS = BIG_LOGO_SIZE / 2; // 56px

// Exact FontAwesome bolt SVG geometry (100% identical to Navbar / Hero / Footer)
const [BOLT_W, BOLT_H, , , BOLT_PATH] = faBolt.icon;

// Module-level flag: resets on full page load / reload, persists across SPA route changes
let hasIntroPlayed = false;

export function didIntroPlay() {
  return hasIntroPlayed;
}

export default function ChargeIntro({ targetRef, onReveal, onComplete }) {
  // "blackout" -> "circle_rise" -> "boiling_charge" -> "overwhelm" -> "docking" -> "done"
  const [phase, setPhase] = useState(() => (hasIntroPlayed ? "done" : "blackout"));
  const [dockStyle, setDockStyle] = useState({
    transform: "translate3d(0px, 0px, 0px) scale(1)",
  });
  const canvasRef = useRef(null);
  const phaseRef = useRef("blackout");
  const targetRefLive = useRef(targetRef);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    targetRefLive.current = targetRef;
  }, [targetRef]);

  // ── Master cinematic sequence + scroll lock + Chatbot hide ──
  useEffect(() => {
    if (hasIntroPlayed || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      hasIntroPlayed = true;
      setPhase("done");
      onReveal?.();
      onComplete?.();
      return;
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.body.classList.add("ev-intro-active");

    // 0.00s – 0.45s: Pure blackout (quiet anticipation, zero particles)
    const riseTimer = setTimeout(() => setPhase("circle_rise"), 450);

    // 1.15s – 3.70s: 0% -> 100% liquid charge (2.55s so boiling ramp feels rich & dramatic)
    const boilTimer = setTimeout(() => setPhase("boiling_charge"), 1150);

    // 3.70s – 4.35s: Peak overwhelming full-screen sea of rising green bubbles (NO explosion, NO white flash)
    const overwhelmTimer = setTimeout(() => setPhase("overwhelm"), 3700);

    // 4.35s – 5.50s: Website emerges through the rising bubbles & logo glides slowly onto Hero badge
    let dockRaf1;
    let dockRaf2;
    const dockTimer = setTimeout(() => {
      hasIntroPlayed = true;
      setPhase("docking");
      onReveal?.();

      // Double-rAF ensures center transform paints first so CSS transitions smoothly onto Hero badge
      dockRaf1 = requestAnimationFrame(() => {
        dockRaf2 = requestAnimationFrame(() => {
          const targetEl = targetRefLive.current?.current;
          if (targetEl) {
            const rect = targetEl.getBoundingClientRect();
            const dx = rect.left + rect.width / 2 - window.innerWidth / 2;
            const dy = rect.top + rect.height / 2 - window.innerHeight / 2;
            const scale = rect.width / BIG_LOGO_SIZE;
            setDockStyle({
              transform: `translate3d(${dx}px, ${dy}px, 0px) scale(${scale})`,
            });
          }
        });
      });
    }, 4350);

    // 5.58s: Atomic handoff, unlock scroll, fade Chatbot FAB back in
    const doneTimer = setTimeout(() => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.classList.remove("ev-intro-active");
      setPhase("done");
      onComplete?.();
    }, 5580);

    return () => {
      clearTimeout(riseTimer);
      clearTimeout(boilTimer);
      clearTimeout(overwhelmTimer);
      clearTimeout(dockTimer);
      clearTimeout(doneTimer);
      cancelAnimationFrame(dockRaf1);
      cancelAnimationFrame(dockRaf2);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.classList.remove("ev-intro-active");
    };
  }, [onReveal, onComplete]);

  // ── Full-Viewport 60fps Canvas: Bottom->Top Circle Reveal + Full-Screen Boiling Bubbles BEHIND Logo ──
  useEffect(() => {
    if (hasIntroPlayed || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const boltPath2D = typeof Path2D !== "undefined" ? new Path2D(BOLT_PATH) : null;

    let riseStart = null;
    let boilStart = null;
    let charge = 0; // 0 -> 1
    let overwhelmSeeded = false;

    const bubbles = []; // ALL screen-wide rising green bubbles (ALWAYS drawn BEHIND the logo!)

    const MAX_BUBBLES = 560; // capped for silky 60fps even on laptops

    // Full EV Bharat Teal -> Emerald -> Cyan -> Ocean Blue -> Cobalt -> Navy bubble palette
    const BUBBLE_PALETTE = [
      "20, 184, 166",  // #14b8a6 teal
      "45, 212, 168",  // #2dd4a8 emerald-mint
      "24, 165, 155",  // #18a59b ocean teal
      "34, 211, 238",  // #22d3ee luminous cyan
      "15, 122, 138",  // #0f7a8a deep ocean teal
      "59, 130, 246",  // #3b82f6 cobalt blue
      "14, 78, 115",   // #0e4e73 deep ocean blue
    ];

    const spawnFlankBubble = (intensity, yOverride = null, fullWidth = false) => {
      if (bubbles.length >= MAX_BUBBLES) return;
      const cx = w / 2;
      const cy = h / 2;
      let x;
      let y;
      if (fullWidth) {
        // Peak overwhelm blankets left, right, top & bottom across the whole viewport
        x = Math.random() * w;
        y = yOverride !== null ? yOverride : cy + (Math.random() - 0.1) * h * 0.9;
      } else {
        // Previous side-concentrated spawn: hugs left & right flanks of logo and expands outward as boil intensifies
        const spreadX = (0.25 + intensity * 0.75) * (w * 0.48);
        const side = Math.random() < 0.5 ? -1 : 1;
        const distFromCenter =
          RADIUS * 0.95 + Math.pow(Math.random(), 1.4 - intensity * 0.65) * spreadX;
        x = cx + side * distFromCenter;
        y =
          yOverride !== null
            ? yOverride
            : cy + (Math.random() - 0.15) * (BIG_LOGO_SIZE * 0.9 + intensity * h * 0.65);
      }

      const baseSpeed = 0.8 + intensity * 3.8;
      bubbles.push({
        x,
        y,
        vx: (x < cx ? -1 : 1) * (0.15 + Math.random() * 0.85 * intensity),
        vy: -(baseSpeed + Math.random() * (2.2 + intensity * 3.6)),
        r: 1.8 + Math.random() * (3.0 + intensity * 6.8),
        hollow: Math.random() < 0.42, // mix of crisp water-bubble rings + glowing emerald droplets
        alpha: 0.42 + Math.random() * (0.35 + intensity * 0.23),
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.35 + Math.random() * (1.25 * intensity),
        tint: BUBBLE_PALETTE[Math.floor(Math.random() * BUBBLE_PALETTE.length)],
      });
    };

    let raf;
    const render = (now) => {
      ctx.clearRect(0, 0, w, h);
      const current = phaseRef.current;
      const cx = w / 2;
      const cy = h / 2;

      // ──────────────────────────────────────────────────────────────────
      // LAYER 1: FULL-SCREEN RISING GREEN BUBBLES (drawn FIRST = ALWAYS BEHIND the logo!)
      // ──────────────────────────────────────────────────────────────────
      if (current === "boiling_charge") {
        if (!boilStart) boilStart = now;
        const bt = Math.min((now - boilStart) / 2520, 1);
        charge = bt;
        const boilPower = Math.pow(charge, 1.6);

        // Dramatic progression every ~20%: calm trickle -> steady boil -> roaring flood from bottom of screen!
        let spawnPerFrame;
        if (charge < 0.2) spawnPerFrame = Math.random() < 0.45 ? 1 : 0;
        else if (charge < 0.4) spawnPerFrame = 2;
        else if (charge < 0.6) spawnPerFrame = 5;
        else if (charge < 0.8) spawnPerFrame = 10;
        else spawnPerFrame = 20;

        for (let i = 0; i < spawnPerFrame; i++) {
          spawnFlankBubble(boilPower);
        }
      } else if (current === "overwhelm") {
        charge = 1;
        // Blanket the entire viewport densely with rising green bubbles (NO center explosion!)
        if (!overwhelmSeeded) {
          overwhelmSeeded = true;
          for (let i = 0; i < 240; i++) {
            spawnFlankBubble(1.15, Math.random() * h, true);
          }
        }
        for (let i = 0; i < 26; i++) {
          spawnFlankBubble(1.18, null, true);
        }
      }

      // Soft bottom-up multi-stop teal -> cyan -> cobalt ambient glow matching the 6-stop gradient
      if (current === "boiling_charge" || current === "overwhelm" || current === "docking") {
        const glowStrength =
          current === "overwhelm"
            ? 0.42
            : current === "docking"
              ? 0.35
              : Math.pow(charge, 1.7) * 0.32;
        const bottomHeat = ctx.createLinearGradient(0, h, w * 0.35, h * (0.55 - charge * 0.5));
        bottomHeat.addColorStop(0, `rgba(20, 184, 166, ${glowStrength})`);
        bottomHeat.addColorStop(0.45, `rgba(15, 122, 138, ${glowStrength * 0.5})`);
        bottomHeat.addColorStop(0.8, `rgba(15, 37, 87, ${glowStrength * 0.32})`);
        bottomHeat.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bottomHeat;
        ctx.fillRect(0, 0, w, h);
      }

      // Render & move all full-screen bubbles upward (bottom -> top)
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x += b.vx + Math.sin(now * 0.007 + b.wobblePhase) * b.wobbleAmp * 0.4;
        b.y += b.vy;

        if (b.y < -28 || b.x < -30 || b.x > w + 30) {
          bubbles.splice(i, 1);
          continue;
        }

        const fadeOut = current === "docking" ? 0.72 : 1;
        const drawAlpha = b.alpha * fadeOut;

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        if (b.hollow) {
          ctx.strokeStyle = `rgba(${b.tint}, ${drawAlpha})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        } else {
          // Soft glowing radial bubble without expensive global shadowBlur on 500 particles
          ctx.fillStyle = `rgba(${b.tint}, ${drawAlpha * 0.78})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.32, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(236, 253, 245, ${drawAlpha * 0.55})`;
          ctx.fill();
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // LAYER 2: THE LOGO CIRCLE (ALWAYS drawn ON TOP so zero bubbles cover it!)
      // ──────────────────────────────────────────────────────────────────

      // ── Stage 1: Smooth hollow circle + crisp white bolt materializing straight from BOTTOM -> TOP ──
      if (current === "circle_rise") {
        if (!riseStart) riseStart = now;
        const rt = Math.min((now - riseStart) / 680, 1);
        const easedRt = 1 - Math.pow(1 - rt, 2.3);
        const topEdgeY = cy + RADIUS - easedRt * BIG_LOGO_SIZE;

        ctx.save();
        // Clip strictly to the circle silhouette AND only the region from bottom up to topEdgeY
        ctx.beginPath();
        ctx.arc(cx, cy, RADIUS, 0, Math.PI * 2);
        ctx.clip();

        ctx.beginPath();
        ctx.rect(cx - RADIUS, topEdgeY, BIG_LOGO_SIZE, cy + RADIUS - topEdgeY + 2);
        ctx.clip();

        // Dark empty circle interior rising bottom -> top (deep navy matching end stop)
        ctx.fillStyle = "#081428";
        ctx.fillRect(cx - RADIUS, cy - RADIUS, BIG_LOGO_SIZE, BIG_LOGO_SIZE);

        // Crisp solid white FontAwesome faBolt already present inside as the circle renders
        if (boltPath2D) {
          ctx.save();
          ctx.translate(cx - 20.5, cy - 23.5);
          ctx.scale(41 / BOLT_W, 47 / BOLT_H);
          ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
          ctx.fill(boltPath2D);
          ctx.restore();
        }

        // Subtle luminous teal-to-cyan edge right along the rising reveal line
        const edgeGrad = ctx.createLinearGradient(0, topEdgeY, BIG_LOGO_SIZE, topEdgeY + 14);
        edgeGrad.addColorStop(0, "rgba(45, 212, 168, 0.58)");
        edgeGrad.addColorStop(0.55, "rgba(34, 211, 238, 0.42)");
        edgeGrad.addColorStop(1, "rgba(15, 37, 87, 0)");
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(cx - RADIUS, topEdgeY, BIG_LOGO_SIZE, 14);
        ctx.restore();
      }

      // ── Stage 2: 0% -> 100% Liquid Charging Logo (strictly crisp, zero outer bubbles overlapping!) ──
      if (current === "boiling_charge" || current === "overwhelm") {
        const boilPower = Math.pow(charge, 1.5);
        const surfaceY = cy + RADIUS - charge * BIG_LOGO_SIZE;

        // Clean soft teal-to-blue aura directly behind logo so logo stands out sharply over the dense bubble sea
        const haloR = RADIUS * (1.7 + boilPower * 0.7);
        const halo = ctx.createRadialGradient(cx, cy, RADIUS * 0.85, cx, cy, haloR);
        halo.addColorStop(0, `rgba(20, 184, 166, ${0.30 + boilPower * 0.25})`);
        halo.addColorStop(0.55, `rgba(15, 122, 138, ${0.18 + boilPower * 0.14})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Strictly circular clip — mathematically IMPOSSIBLE to render any square corner!
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, RADIUS, 0, Math.PI * 2);
        ctx.clip();

        // Solid dark opaque backing inside circle so external bubbles NEVER show through the logo!
        ctx.fillStyle = "#081428";
        ctx.fillRect(cx - RADIUS, cy - RADIUS, BIG_LOGO_SIZE, BIG_LOGO_SIZE);

        // Wavy liquid body (matching exact global 6-stop EV Bharat gradient)
        const waveAmp = charge > 0.02 && charge < 0.98 ? 1.8 + boilPower * 5.0 : 0;
        const waveFreq = 0.075 + boilPower * 0.045;
        const waveSpeed = now * (0.006 + boilPower * 0.014);

        const liquidGrad = ctx.createLinearGradient(cx - RADIUS, cy - RADIUS, cx + RADIUS, cy + RADIUS);
        liquidGrad.addColorStop(0, "#14b8a6");
        liquidGrad.addColorStop(0.2, "#2dd4a8");
        liquidGrad.addColorStop(0.4, "#18a59b");
        liquidGrad.addColorStop(0.6, "#0f7a8a");
        liquidGrad.addColorStop(0.8, "#0e4e73");
        liquidGrad.addColorStop(1, "#0f2557");

        ctx.beginPath();
        ctx.moveTo(cx - RADIUS - 2, cy + RADIUS + 2);
        for (let x = -RADIUS - 2; x <= RADIUS + 2; x += 4) {
          const wy =
            surfaceY +
            Math.sin(x * waveFreq + waveSpeed) * waveAmp +
            Math.cos(x * waveFreq * 1.7 - waveSpeed * 1.3) * (waveAmp * 0.45);
          ctx.lineTo(cx + x, wy);
        }
        ctx.lineTo(cx + RADIUS + 2, cy + RADIUS + 2);
        ctx.closePath();
        ctx.fillStyle = liquidGrad;
        ctx.fill();

        // Soft glowing foam line along the rising liquid surface
        if (charge > 0.04 && charge < 0.98) {
          ctx.beginPath();
          for (let x = -RADIUS; x <= RADIUS; x += 4) {
            const wy =
              surfaceY +
              Math.sin(x * waveFreq + waveSpeed) * waveAmp +
              Math.cos(x * waveFreq * 1.7 - waveSpeed * 1.3) * (waveAmp * 0.45);
            if (x === -RADIUS) ctx.moveTo(cx + x, wy);
            else ctx.lineTo(cx + x, wy);
          }
          ctx.strokeStyle = `rgba(236, 253, 245, ${0.55 + boilPower * 0.4})`;
          ctx.lineWidth = 2.1;
          ctx.stroke();
        }

        // Exact solid white FontAwesome faBolt always crisp on top as watery green fills around it
        if (boltPath2D) {
          ctx.save();
          ctx.translate(cx - 20.5, cy - 23.5);
          ctx.scale(41 / BOLT_W, 47 / BOLT_H);
          ctx.fillStyle = "#ffffff";
          ctx.fill(boltPath2D);
          ctx.restore();
        }

        ctx.restore();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  if (phase === "done") return null;

  const isDocking = phase === "docking";
  const isOverwhelm = phase === "overwhelm";

  return (
    <div
      className="fixed inset-0 z-[10000] select-none overflow-hidden"
      style={{ pointerEvents: isDocking ? "none" : "auto" }}
      aria-hidden="true"
    >
      {/* ── Pure Blackout Backdrop (dissolves out from behind the overwhelming green bubble swarm) ── */}
      <div
        className={`absolute inset-0 bg-black transition-opacity ease-out
                    ${isDocking ? "opacity-0 duration-[1050ms]" : "opacity-100 duration-0"}`}
      />

      {/* ── Full-Viewport Canvas: Full-Screen Rising Green Bubbles + Bottom->Top Circle & Boiling Logo ── */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 z-10 pointer-events-none transition-opacity ease-out
                    ${isDocking ? "opacity-0 duration-[1150ms]" : "opacity-100 duration-0"}`}
      />

      {/* ── Exact Original EV Bharat Logo mounted at center during overwhelm, then glides slowly onto Hero badge ── */}
      {(isOverwhelm || isDocking) && (
        <div className="fixed inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div
            className="will-change-transform"
            style={{
              ...dockStyle,
              opacity: isDocking ? 1 : 0,
              transition: isDocking
                ? "transform 1120ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "none",
            }}
          >
            <div
              className="relative flex items-center justify-center rounded-full overflow-hidden
                         bg-gradient-to-br from-teal-700 to-emerald-800"
              style={{ width: BIG_LOGO_SIZE, height: BIG_LOGO_SIZE }}
            >
              {/* Matches exact post-intro liquid charge sweep */}
              <span className="ev-badge-liquid absolute inset-0 ev-bg-gradient" />
              <span className="ev-badge-beam absolute -inset-x-6 h-8 bg-gradient-to-r from-transparent via-white/75 to-transparent blur-[1.5px]" />
              <FontAwesomeIcon
                icon={faBolt}
                className="relative z-10 text-white"
                style={{ fontSize: "46px" }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
