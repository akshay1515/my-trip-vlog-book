import L from 'leaflet';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flag,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { LatLngPoint } from '../../data/kutchCoordinates';
import type { TripStop } from '../../types/trip';

export type FreeMapLayerStyle = 'street' | 'satellite' | 'terrain';

export interface ResolvedDayStop {
  stop: TripStop;
  index: number;
  location: LatLngPoint;
}

export const DEFAULT_BHUJ_CENTER: LatLngPoint = { lat: 23.242, lng: 69.6669 };

export const TILE_LAYER_CONFIGS: Record<
  FreeMapLayerStyle,
  { url: string; attribution: string; maxZoom: number }
> = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 18,
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap (CC-BY-SA)',
    maxZoom: 17,
  },
};

export function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderManeuverIcon(maneuver: string) {
  const m = (maneuver || '').toUpperCase();
  if (m === 'ARRIVE') return <Flag className="w-4 h-4" />;
  if (m.includes('LEFT')) return <ArrowLeft className="w-4 h-4" />;
  if (m.includes('RIGHT')) return <ArrowRight className="w-4 h-4" />;
  if (m.includes('UTURN')) return <RotateCcw className="w-4 h-4" />;
  if (m.includes('ROUNDABOUT')) return <RefreshCw className="w-4 h-4" />;
  return <ArrowUp className="w-4 h-4" />;
}

export function createDayPinIcon(index: number, isCrossed: boolean, isFocused: boolean): L.DivIcon {
  const bg = isCrossed ? '#2E634D' : isFocused ? '#C4452B' : '#FFFFFF';
  const color = isCrossed || isFocused ? '#FFFFFF' : '#1D3557';
  const border = isFocused ? '#FAF8F4' : isCrossed ? '#FAF8F4' : '#1D3557';
  const size = isFocused ? 30 : 24;
  const label = isCrossed ? '✓' : String(index + 1);
  return L.divIcon({
    className: 'kutch-free-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${color};border:2.5px solid ${border};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${isFocused ? 12 : 10}px;box-shadow:0 3px 8px rgba(0,0,0,0.32);cursor:pointer;">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function createEndpointIcon(letter: 'A' | 'B'): L.DivIcon {
  const bg = letter === 'A' ? '#1D3557' : '#C4452B';
  return L.divIcon({
    className: 'kutch-free-endpoint',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bg};color:#FAF8F4;border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 3px 10px rgba(0,0,0,0.35);">${letter}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function createNearbyPinIcon(index: number, isActive: boolean): L.DivIcon {
  const bg = isActive ? '#C4452B' : '#2E634D';
  return L.divIcon({
    className: 'kutch-free-nearby',
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:${bg};color:#FFFFFF;border:2px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${index + 1}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export function createGpsPuckIcon(headingDeg: number): L.DivIcon {
  return L.divIcon({
    className: 'kutch-free-gps',
    html: `<div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;pointer-events:none;">
      <span class="gps-radar-halo" style="position:absolute;width:26px;height:26px;border-radius:9999px;background:rgba(29,53,87,0.22);"></span>
      <span class="gps-radar-ping" style="position:absolute;width:22px;height:22px;border-radius:9999px;border:1.5px solid rgba(29,53,87,0.58);background:rgba(29,53,87,0.14);"></span>
      <span class="gps-radar-ping-delayed" style="position:absolute;width:22px;height:22px;border-radius:9999px;border:1.5px solid rgba(29,53,87,0.45);background:rgba(29,53,87,0.08);"></span>
      <span class="gps-radar-ping-tertiary" style="position:absolute;width:22px;height:22px;border-radius:9999px;border:1px solid rgba(29,53,87,0.34);"></span>
      <div style="position:relative;z-index:2;width:20px;height:20px;border-radius:9999px;background:#1D3557;border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.35);transform:rotate(${Math.round(headingDeg)}deg);">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="#FAF8F4"><path d="M12 2L19 21L12 17L5 21L12 2Z"/></svg>
      </div>
    </div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}
