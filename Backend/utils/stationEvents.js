// Lightweight in-memory Server-Sent Events (SSE) hub for real-time
// cross-device station submission, approval, and rejection updates.
// Zero external dependencies; works over standard HTTPS on Render/Vercel.

const ownerClients = new Map(); // Map<ownerUserId, Set<res>>
const adminClients = new Set(); // Set<res>

const HEARTBEAT_MS = 25000;

function initSSE(res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // disable proxy buffering (nginx/Render)
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }
}

function sendEvent(res, event, payload) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    // Socket already closed — cleanup handler will remove it
  }
}

function attachHeartbeat(res, onClose) {
  const timer = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(timer);
    }
  }, HEARTBEAT_MS);

  res.on("close", () => {
    clearInterval(timer);
    onClose();
  });
}

function addOwnerClient(ownerId, res) {
  const key = String(ownerId);
  initSSE(res);

  if (!ownerClients.has(key)) {
    ownerClients.set(key, new Set());
  }
  const set = ownerClients.get(key);
  set.add(res);

  sendEvent(res, "connected", { ok: true, role: "owner", ts: Date.now() });

  attachHeartbeat(res, () => {
    const current = ownerClients.get(key);
    if (!current) return;
    current.delete(res);
    if (current.size === 0) ownerClients.delete(key);
  });
}

function addAdminClient(res) {
  initSSE(res);
  adminClients.add(res);

  sendEvent(res, "connected", { ok: true, role: "admin", ts: Date.now() });

  attachHeartbeat(res, () => {
    adminClients.delete(res);
  });
}

function serializeStation(station) {
  if (!station) return null;
  const doc = typeof station.toObject === "function" ? station.toObject() : station;
  return {
    _id: doc._id,
    name: doc.name,
    operator: doc.operator,
    address: doc.address,
    chargers: doc.chargers || [],
    status: doc.status,
    isVerified: Boolean(doc.isVerified),
    createdBy: doc.createdBy ? String(doc.createdBy._id || doc.createdBy) : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function emitStationChanged(station, action = "updated") {
  const serialized = serializeStation(station);
  if (!serialized) return;

  const payload = {
    action, // "submitted" | "approved" | "rejected" | "updated"
    station: serialized,
    ts: Date.now(),
  };

  // Push to the station owner's open devices
  if (serialized.createdBy) {
    const clients = ownerClients.get(serialized.createdBy);
    if (clients) {
      clients.forEach((res) => sendEvent(res, "station_update", payload));
    }
  }

  // Push to every connected admin dashboard / manage stations tab
  adminClients.forEach((res) => sendEvent(res, "station_update", payload));
}

module.exports = {
  addOwnerClient,
  addAdminClient,
  emitStationChanged,
  sendEvent,
};
