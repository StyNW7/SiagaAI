import maplibregl, { type Map as MlMap } from 'maplibre-gl';
import { Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { loadStyle } from '@/features/map/siaga-map';
import { useResolvedTheme } from '@/features/preferences/theme';
import { INDONESIA_BOUNDS } from '@/lib/geo';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { STATUS_META, type MemberState } from './model';

export interface MapMember {
  state: MemberState;
  me?: boolean;
  online: boolean;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Live map of the family circle. One marker per member who shares a position. */
export function FamilyMap({
  members,
  focus,
  className,
}: {
  members: MapMember[];
  focus?: { id: string; key: number } | null;
  className?: string;
}) {
  const theme = useResolvedTheme();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef(new Map<string, maplibregl.Marker>());
  const [ready, setReady] = useState(false);
  /** How many positioned members the camera last framed; -1 once the user moved the map. */
  const fitted = useRef(0);

  useEffect(() => {
    let disposed = false;
    const markerMap = markers.current;
    loadStyle(theme).then((style) => {
      if (disposed || !container.current) return;
      const map = new maplibregl.Map({
        container: container.current,
        style,
        bounds: INDONESIA_BOUNDS,
        fitBoundsOptions: { padding: 24 },
        attributionControl: false,
        cooperativeGestures: true,
        maxPitch: 0,
        dragRotate: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      // Once the user pans/zooms, stop re-framing automatically.
      const userMoved = (e: { originalEvent?: unknown }) => {
        if (e.originalEvent) fitted.current = -1;
      };
      map.on('dragstart', userMoved);
      map.on('zoomstart', userMoved);
      // 'style.load' fires as soon as the style is parsed — no need to wait for every tile.
      const onReady = () => !disposed && setReady(true);
      map.once('style.load', onReady);
      map.once('load', onReady);
      if (map.isStyleLoaded()) onReady();
      mapRef.current = map;
    });
    return () => {
      disposed = true;
      markerMap.forEach((m) => m.remove());
      markerMap.clear();
      mapRef.current?.remove();
      mapRef.current = null;
      fitted.current = 0;
      setReady(false);
    };
  }, [theme]);

  // Sync markers.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const status = STATUS_META();
    const keep = new Set<string>();
    for (const m of members) {
      const p = m.state.pos;
      if (!p) continue;
      keep.add(m.state.id);
      const s = status[m.state.status];
      const initial = esc(m.state.name.trim().charAt(0).toUpperCase() || '?');
      const label = esc(m.me ? t('Kamu', 'You') : m.state.name);
      const html = `
        <span class="relative grid place-items-center">
          ${m.online || m.me ? `<span class="absolute size-11 rounded-full animate-pulse-ring" style="background:${s.color}55"></span>` : ''}
          <span class="relative grid size-10 place-items-center rounded-full border-[3px] text-[14px] font-bold shadow-lg ${m.me ? 'bg-inverse text-on-inverse' : 'bg-surface text-ink'}" style="border-color:${s.color};${m.online || m.me ? '' : 'opacity:.6'}">${initial}</span>
          ${m.state.status === 'help' ? '<span class="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#C62A1F] text-[10px] font-black text-white ring-2 ring-white">!</span>' : ''}
        </span>
        <span class="mt-1 max-w-[110px] truncate rounded-full bg-surface/95 px-2 py-0.5 text-[11px] font-semibold text-ink shadow">${label}</span>`;
      const popup = `<div style="font-size:13px;line-height:1.45;min-width:160px">
          <div style="font-weight:700">${esc(m.state.name)}${m.me ? ` · ${t('Kamu', 'You')}` : ''}</div>
          <div style="color:${s.color};font-weight:700">${esc(s.short)}</div>
          ${p.place ? `<div>${esc(p.place)}${p.region ? `, ${esc(p.region)}` : ''}</div>` : ''}
          <div style="color:var(--color-muted);font-size:11.5px">${p.precise ? `±${Math.max(5, Math.round(p.accuracyM ?? 0))} m` : t('Perkiraan ±1 km', 'Approx. ±1 km')} · ${esc(timeAgo(p.at))}</div>
        </div>`;
      let marker = markers.current.get(m.state.id);
      if (!marker) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'flex flex-col items-center';
        marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([p.lon, p.lat])
          .setPopup(new maplibregl.Popup({ offset: 30, closeButton: false }))
          .addTo(map);
        markers.current.set(m.state.id, marker);
      }
      const el = marker.getElement();
      el.innerHTML = html;
      el.style.zIndex = m.me ? '3' : m.state.status === 'help' ? '4' : '2';
      el.setAttribute('aria-label', `${m.state.name}: ${s.short}${p.place ? `, ${p.place}` : ''}`);
      marker.setLngLat([p.lon, p.lat]);
      marker.getPopup()?.setHTML(popup);
    }
    for (const [id, marker] of markers.current)
      if (!keep.has(id)) {
        marker.remove();
        markers.current.delete(id);
      }

    // Frame everyone whenever a new member's position becomes known (until the user takes over).
    if (fitted.current >= 0 && keep.size > fitted.current) {
      fitted.current = keep.size;
      frameAll(map, members);
    }
  }, [members, ready]);

  // Focus a member from the list.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !focus) return;
    const m = members.find((x) => x.state.id === focus.id);
    if (!m?.state.pos) return;
    fitted.current = -1; // the user chose a member — don't re-frame under them
    map.flyTo({ center: [m.state.pos.lon, m.state.pos.lat], zoom: Math.max(map.getZoom(), 14), duration: 900 });
    const marker = markers.current.get(focus.id);
    if (marker && !marker.getPopup()?.isOpen()) marker.togglePopup();
    // `members` changes every heartbeat; only re-run when a new focus request arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key, ready]);

  const anyPos = members.some((m) => m.state.pos);
  const positioned = members.filter((m) => m.state.pos).length;
  return (
    <div className={cn('relative overflow-hidden bg-[#EEF1F4] dark:bg-[#131517]', className)}>
      {/* MapLibre forces `position: relative` on its container, so size it through a wrapper. */}
      <div className="absolute inset-0">
        <div ref={container} className="h-full w-full" />
      </div>
      {ready && positioned > 1 && (
        <button
          type="button"
          onClick={() => mapRef.current && frameAll(mapRef.current, members)}
          className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 py-1.5 text-[12px] font-semibold text-ink shadow-soft backdrop-blur transition-colors hover:border-line-strong"
        >
          <Users className="size-3.5" aria-hidden /> {t('Tampilkan semua', 'Show everyone')}
        </button>
      )}
      {ready && !anyPos && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-xl border border-line bg-surface/95 px-4 py-3 text-center text-[12.5px] text-muted shadow-soft backdrop-blur">
          {t(
            'Belum ada anggota yang membagikan lokasi. Aktifkan “Bagikan lokasi” agar muncul di peta.',
            'No one is sharing a location yet. Turn on “Share location” to appear on the map.',
          )}
        </div>
      )}
    </div>
  );
}

function frameAll(map: MlMap, members: MapMember[]) {
  const pts = members.flatMap((m) => (m.state.pos ? [[m.state.pos.lon, m.state.pos.lat] as [number, number]] : []));
  if (!pts.length) return;
  if (pts.length === 1) return void map.easeTo({ center: pts[0], zoom: 13, duration: 600 });
  const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
  pts.forEach((p) => b.extend(p));
  map.fitBounds(b, { padding: { top: 90, bottom: 50, left: 60, right: 60 }, maxZoom: 14, duration: 600 });
}
