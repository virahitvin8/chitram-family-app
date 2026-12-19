import type L from 'leaflet';
import {
  deleteMapRegionMeta,
  getMapRegions,
  getMapTileBlob,
  saveMapRegionMeta,
  saveMapTileBlob,
  type CachedMapRegionMeta,
} from '../storage/familyLocalStore';

export function latLngToTileCoords(lat: number, lng: number, zoom: number): { x: number; y: number; z: number } {
  const latRad = (lat * Math.PI) / 180;
  const n = 2 ** zoom;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return {
    x: Math.max(0, Math.min(n - 1, x)),
    y: Math.max(0, Math.min(n - 1, y)),
    z: zoom,
  };
}

export function tileToLatLng(x: number, y: number, zoom: number): { lat: number; lng: number } {
  const n = 2 ** zoom;
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  return { lat: (latRad * 180) / Math.PI, lng };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Tile encode failed'));
    reader.readAsDataURL(blob);
  });
}

// Bounded pre-download around a center point (zooms 10..12, max 39 tiles so we respect ODbL / OSM usage policy)
export async function downloadHomeOfflineMapPack(opts: {
  regionName: string;
  centerLat: number;
  centerLng: number;
  onProgress?: (done: number, total: number) => void;
}): Promise<CachedMapRegionMeta> {
  const tileList: { x: number; y: number; z: number }[] = [];
  const specs: { zoom: number; radius: number }[] = [
    { zoom: 10, radius: 1 }, // 3x3 = 9 tiles (~120km wide overview)
    { zoom: 11, radius: 1 }, // 3x3 = 9 tiles (~60km region)
    { zoom: 12, radius: 1 }, // 3x3 = 9 tiles (~30km city streets)
  ];

  for (const s of specs) {
    const c = latLngToTileCoords(opts.centerLat, opts.centerLng, s.zoom);
    for (let dx = -s.radius; dx <= s.radius; dx++) {
      for (let dy = -s.radius; dy <= s.radius; dy++) {
        const n = 2 ** s.zoom;
        const tx = ((c.x + dx) % n + n) % n;
        const ty = Math.max(0, Math.min(n - 1, c.y + dy));
        tileList.push({ x: tx, y: ty, z: s.zoom });
      }
    }
  }

  let savedBytes = 0;
  let storedCount = 0;
  for (let i = 0; i < tileList.length; i++) {
    const t = tileList[i];
    const key = `${t.z}/${t.x}/${t.y}`;
    const existing = await getMapTileBlob(key);
    if (existing) {
      savedBytes += existing.length;
      storedCount++;
      opts.onProgress?.(i + 1, tileList.length);
      continue;
    }

    const url = `https://tile.openstreetmap.org/${t.z}/${t.x}/${t.y}.png`;
    try {
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        if (dataUrl) {
          await saveMapTileBlob(key, dataUrl);
          savedBytes += dataUrl.length;
          storedCount++;
        }
      }
    } catch {
      // Skip transient offline/rate errors safely
    }
    opts.onProgress?.(i + 1, tileList.length);
    await new Promise((r) => setTimeout(r, 90)); // gentle spacing per OSM tile etiquette
  }

  const meta: CachedMapRegionMeta = {
    id: `pack_${opts.centerLat.toFixed(2)}_${opts.centerLng.toFixed(2)}`,
    name: opts.regionName || 'Home Region Pack',
    centerLat: opts.centerLat,
    centerLng: opts.centerLng,
    minZoom: 10,
    maxZoom: 12,
    tileCount: storedCount,
    bytes: savedBytes,
    attribution: '© OpenStreetMap contributors (ODbL cached pack)',
    downloadedAt: Date.now(),
  };
  await saveMapRegionMeta(meta);
  return meta;
}

export async function listDownloadedMapRegions(): Promise<CachedMapRegionMeta[]> {
  return await getMapRegions();
}

export async function removeDownloadedMapRegion(id: string): Promise<void> {
  await deleteMapRegionMeta(id);
}

// Offline-resilient Leaflet GridLayer: checks IndexedDB first, falls back to online OSM if online, else draws crisp Offline Coordinate Graticule tile
export function createOfflineResilientTileLayer(leafletLib: typeof L): L.GridLayer {
  const ResilientLayer = leafletLib.GridLayer.extend({
    createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
      const size = this.getTileSize();
      const canvas = document.createElement('canvas');
      canvas.width = size.x;
      canvas.height = size.y;
      const ctx = canvas.getContext('2d');
      const key = `${coords.z}/${coords.x}/${coords.y}`;

      const drawOfflineGrid = () => {
        if (!ctx) return;
        ctx.fillStyle = '#071f13';
        ctx.fillRect(0, 0, size.x, size.y);
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, size.x - 1, size.y - 1);
        for (let g = 64; g < size.x; g += 64) {
          ctx.beginPath();
          ctx.moveTo(g, 0);
          ctx.lineTo(g, size.y);
          ctx.moveTo(0, g);
          ctx.lineTo(size.x, g);
          ctx.stroke();
        }
        const nw = tileToLatLng(coords.x, coords.y, coords.z);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText(`OFFLINE GRID z${coords.z}`, 10, 22);
        ctx.fillStyle = '#86efac';
        ctx.font = '10px monospace';
        ctx.fillText(`${nw.lat.toFixed(2)}, ${nw.lng.toFixed(2)}`, 10, 38);
      };

      const renderImageDataUrl = (src: string, isRemote: boolean) => {
        const img = new Image();
        if (isRemote) img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx?.drawImage(img, 0, 0, size.x, size.y);
          done(undefined, canvas);
        };
        img.onerror = () => {
          drawOfflineGrid();
          done(undefined, canvas);
        };
        img.src = src;
      };

      getMapTileBlob(key)
        .then((cached) => {
          if (cached) {
            renderImageDataUrl(cached, false);
            return;
          }
          if (typeof navigator !== 'undefined' && navigator.onLine) {
            renderImageDataUrl(`https://tile.openstreetmap.org/${coords.z}/${coords.x}/${coords.y}.png`, true);
          } else {
            drawOfflineGrid();
            done(undefined, canvas);
          }
        })
        .catch(() => {
          drawOfflineGrid();
          done(undefined, canvas);
        });

      return canvas;
    },
  });

  return new (ResilientLayer as any)({
    attribution: '&copy; OpenStreetMap contributors + Astra Offline Grid',
    maxZoom: 18,
  });
}
