# FamilyNode — Optional Local LAN Relay & Offline Hub (v5 §8)

Run a lightweight, zero-dependency local relay on any Raspberry Pi, home mini-PC, laptop, or Android Termux node on your family Wi-Fi LAN / hotspot when internet is completely cut off:

```bash
FAMILYNODE_PORT=8787 node familynode/server.mjs
```

Optional shared key protection on LAN:
```bash
FAMILYNODE_KEY="your-family-lan-secret" node familynode/server.mjs
```

- `GET /health` — Node uptime & queued packet count.
- `POST /packets` — Stores idempotent `FamilyPacketEnvelope` messages by `packetId` up to expiry (`expiresAt`).
- `GET /packets?familyId=<roomId>` — Retrieves queued family packets on the LAN.

No single FamilyNode is a single point of failure: every FamilyPlayer phone retains its own IndexedDB `FamilyLocalStore`.
