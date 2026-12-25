import { useEffect, useRef, useState, useCallback, useLayoutEffect } from "react";

/**
 * Content-aware draggable bottom sheet for mobile maps.
 * - Normal modes ("station", "directions", "planner"):
 *     Smooth content-fitted height with collapsed / expanded snaps (zero blank voids).
 * - Free-drag mode (freeDrag={true}, used by "book"):
 *     Pulls up automatically to ~68% height on open, allows continuous drag to ANY
 *     height between minFreeRatio (~46%, matching screenshot minimum) and 100% full screen
 *     with NO forced snap-back.
 */
function MobileBottomSheet({
  snap = "half",
  onSnapChange,
  collapsedHeight = 96,
  freeDrag = false,
  minFreeRatio = 0.46,
  initialFreeRatio = 0.68,
  headerContent = null,
  onVisibleHeightChange,
  children,
}) {
  const sheetRef = useRef(null);
  const handleRef = useRef(null);
  const innerRef = useRef(null);
  const dragRef = useRef({
    active: false,
    startY: 0,
    startOffset: 0,
    lastY: 0,
    lastTime: 0,
    moved: false,
  });

  const [containerH, setContainerH] = useState(
    () => (typeof window !== "undefined" ? Math.max(window.innerHeight, 480) : 700)
  );
  const [contentH, setContentH] = useState(380);
  const [headerH, setHeaderH] = useState(collapsedHeight);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [freeOffset, setFreeOffset] = useState(0);

  useEffect(() => {
    const updateHeight = () => {
      const parent = sheetRef.current?.parentElement;
      setContainerH(parent ? parent.clientHeight : Math.max(window.innerHeight, 480));
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  // Automatically pull up to initialFreeRatio whenever entering freeDrag mode (e.g. Book Slot)
  useEffect(() => {
    if (!freeDrag) return;
    const targetVisible = Math.round(containerH * initialFreeRatio);
    setFreeOffset(Math.max(0, containerH - targetVisible));
  }, [freeDrag, containerH, initialFreeRatio]);

  // Measure actual rendered height (handle + body) so normal modes have zero empty bottom void
  const measureContent = useCallback(() => {
    const handleEl = handleRef.current;
    const innerEl = innerRef.current;
    if (!handleEl || !innerEl) return;
    const hHeight = handleEl.offsetHeight;
    if (hHeight > 0) setHeaderH(hHeight);
    const total = hHeight + innerEl.scrollHeight + 24;
    if (total > 0) setContentH(total);
  }, []);

  useLayoutEffect(() => {
    measureContent();
  }, [children, headerContent, measureContent]);

  useEffect(() => {
    const el = innerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measureContent);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureContent]);

  // Height bounds
  const maxAllowedH = freeDrag ? containerH : Math.round(containerH * 0.88);
  const effectiveCollapsedH = freeDrag
    ? Math.round(containerH * minFreeRatio)
    : Math.max(collapsedHeight, headerH + 6);
  const maxSheetH = freeDrag
    ? containerH
    : Math.min(maxAllowedH, Math.max(contentH, effectiveCollapsedH));
  const halfVisibleH = Math.min(Math.max(Math.round(containerH * 0.46), 240), maxSheetH);
  const clampedCollapsedH = Math.min(effectiveCollapsedH, maxSheetH);

  const getOffsetForSnap = useCallback(
    (state) => {
      if (state === "expanded") return 0;
      if (state === "half") return Math.max(0, maxSheetH - halfVisibleH);
      return Math.max(0, maxSheetH - clampedCollapsedH);
    },
    [maxSheetH, halfVisibleH, clampedCollapsedH]
  );

  const currentOffset = dragging
    ? dragOffset
    : freeDrag
      ? Math.min(maxSheetH - clampedCollapsedH, Math.max(0, freeOffset))
      : getOffsetForSnap(snap);

  const isFullHeight = freeDrag && currentOffset <= 8;

  useEffect(() => {
    if (!onVisibleHeightChange) return;
    const visible = Math.max(0, maxSheetH - currentOffset);
    onVisibleHeightChange(visible, isFullHeight ? "expanded" : snap);
  }, [snap, maxSheetH, currentOffset, isFullHeight, onVisibleHeightChange]);

  const handlePointerDown = (e) => {
    if (e.target.closest("button, a, input")) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const startOffset = currentOffset;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startOffset,
      lastY: e.clientY,
      lastTime: performance.now(),
      moved: false,
    };
    setDragOffset(startOffset);
    setDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const delta = e.clientY - dragRef.current.startY;
    if (Math.abs(delta) > 5) dragRef.current.moved = true;

    const maxOffset = Math.max(0, maxSheetH - clampedCollapsedH);
    const next = Math.min(maxOffset, Math.max(0, dragRef.current.startOffset + delta));
    dragRef.current.lastY = e.clientY;
    dragRef.current.lastTime = performance.now();
    setDragOffset(next);
  };

  const handlePointerUp = (e) => {
    if (!dragRef.current.active) return;
    const { startOffset, lastY, lastTime, moved, startY } = dragRef.current;
    dragRef.current.active = false;
    setDragging(false);

    // Free-drag mode (Book Slot): stay EXACTLY where the user released it!
    if (freeDrag) {
      if (!moved) {
        // Quick tap on handle toggles cleanly between full screen and minimum height (~46%)
        const fullTarget = 0;
        const loweredTarget = Math.max(0, containerH - Math.round(containerH * minFreeRatio));
        setFreeOffset(startOffset <= 20 ? loweredTarget : fullTarget);
        return;
      }
      const maxOffset = Math.max(0, maxSheetH - clampedCollapsedH);
      const finalOffset = Math.min(maxOffset, Math.max(0, startOffset + (lastY - startY)));
      setFreeOffset(finalOffset);
      return;
    }

    if (!moved) {
      if (snap === "collapsed") onSnapChange?.("expanded");
      else onSnapChange?.("collapsed");
      return;
    }

    const totalDelta = lastY - startY;
    const dt = Math.max(performance.now() - lastTime, 16);
    const velocity = (e.clientY - lastY) / dt;
    const finalOffset = Math.min(
      getOffsetForSnap("collapsed"),
      Math.max(0, startOffset + totalDelta)
    );

    const expandedO = getOffsetForSnap("expanded");
    const halfO = getOffsetForSnap("half");
    const collapsedO = getOffsetForSnap("collapsed");

    let target = snap;
    if (velocity > 0.55 || totalDelta > 90) {
      target = snap === "expanded" ? "half" : "collapsed";
    } else if (velocity < -0.55 || totalDelta < -90) {
      target = snap === "collapsed" ? "half" : "expanded";
    } else {
      const distances = [
        { s: "expanded", d: Math.abs(finalOffset - expandedO) },
        { s: "half", d: Math.abs(finalOffset - halfO) },
        { s: "collapsed", d: Math.abs(finalOffset - collapsedO) },
      ];
      distances.sort((a, b) => a.d - b.d);
      target = distances[0].s;
    }

    onSnapChange?.(target);
  };

  return (
    <div
      ref={sheetRef}
      style={{
        height: `${maxSheetH}px`,
        transform: `translateY(${currentOffset}px)`,
        transition: dragging ? "none" : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`lg:hidden absolute inset-x-0 bottom-0 z-30 flex flex-col bg-white
                 border-t border-slate-200/80 shadow-[0_-10px_35px_rgba(15,23,42,0.14)]
                 will-change-transform transition-[border-radius] duration-200
                 ${isFullHeight ? "rounded-t-none" : "rounded-t-3xl"}`}
    >
      {/* Draggable header handle region */}
      <div
        ref={handleRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: "none" }}
        className={`select-none cursor-grab active:cursor-grabbing shrink-0 px-5 pt-2.5
          ${headerContent ? "pb-2" : "pb-2"}`}
      >
        <div
          aria-hidden="true"
          className="mx-auto w-10 h-1 rounded-full bg-slate-300/90"
        />
        {headerContent && <div className="mt-2.5">{headerContent}</div>}
      </div>

      {/* Scrollable sheet body */}
      <div
        className={`flex-1 min-h-0 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]
          ${!freeDrag && snap === "collapsed" && headerContent ? "overflow-hidden pointer-events-none opacity-0" : "overflow-y-auto opacity-100"}
          transition-opacity duration-200`}
        style={
          freeDrag
            ? { paddingBottom: `calc(${Math.max(0, currentOffset)}px + max(1.25rem, env(safe-area-inset-bottom)))` }
            : undefined
        }
      >
        <div ref={innerRef}>{children}</div>
      </div>
    </div>
  );
}

export default MobileBottomSheet;
