import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, input, output, signal, viewChild,
} from '@angular/core';
import type * as Leaflet from 'leaflet';

export interface MapMarker {
  id: number | string;
  lat: number;
  lng: number;
  label: string;
  /** Text shown inside the pin (e.g. "1"). */
  badge?: string;
  kind?: 'hospital' | 'patient';
  selected?: boolean;
}

/**
 * Interactive OpenStreetMap map (Leaflet, loaded lazily).
 * Always pair it with an accessible list of the same places — the map is a visual aid.
 */
@Component({
  selector: 'mn-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #host class="h-full w-full" role="region" [attr.aria-label]="ariaLabel()"></div>
    @if (failed()) {
      <p class="absolute inset-0 grid place-items-center bg-ice-blue p-4 text-center text-sm text-slate-muted">Map unavailable</p>
    }
  `,
  host: { class: 'relative block overflow-hidden isolate' },
})
export class MapComponent implements OnDestroy {
  readonly markers = input<MapMarker[]>([]);
  readonly user = input<{ lat: number; lng: number } | null>(null);
  readonly center = input<{ lat: number; lng: number }>({ lat: 36.8065, lng: 10.1815 });
  readonly zoom = input(13);
  readonly ariaLabel = input('Map');
  readonly route = input<{ from: { lat: number; lng: number }; to: { lat: number; lng: number } } | null>(null);
  readonly markerSelect = output<number | string>();

  private host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private L: typeof Leaflet | null = null;
  private map: Leaflet.Map | null = null;
  private layer: Leaflet.LayerGroup | null = null;
  private ready = signal(false);
  readonly failed = signal(false);

  constructor() {
    afterNextRender(async () => {
      try {
        this.L = await import('leaflet');
        const L = this.L;
        this.map = L.map(this.host().nativeElement, { zoomControl: true, scrollWheelZoom: false, attributionControl: true })
          .setView([this.center().lat, this.center().lng], this.zoom());
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(this.map);
        this.layer = L.layerGroup().addTo(this.map);
        this.ready.set(true);
      } catch (e) {
        console.warn('Leaflet failed to load', e);
        this.failed.set(true);
      }
    });

    effect(() => {
      const markers = this.markers();
      const user = this.user();
      const route = this.route();
      if (!this.ready() || !this.L || !this.map || !this.layer) return;
      const L = this.L;
      this.layer.clearLayers();
      const points: Leaflet.LatLngExpression[] = [];

      for (const m of markers) {
        const hospital = m.kind !== 'patient';
        const html = `<div class="mn-pin ${hospital ? 'mn-pin-hospital' : 'mn-pin-patient'} ${m.selected ? 'mn-pin-selected' : ''}">${m.badge ?? (hospital ? '+' : '!')}</div>`;
        const marker = L.marker([m.lat, m.lng], {
          icon: L.divIcon({ html, className: '', iconSize: [34, 34], iconAnchor: [17, 34] }),
          title: m.label,
          alt: m.label,
          keyboard: true,
          riseOnHover: true,
        })
          .bindTooltip(m.label, { direction: 'top', offset: [0, -30], permanent: !!m.selected })
          .on('click', () => this.markerSelect.emit(m.id));
        marker.addTo(this.layer);
        points.push([m.lat, m.lng]);
      }

      if (user) {
        L.circleMarker([user.lat, user.lng], { radius: 9, color: '#FFFFFF', weight: 3, fillColor: '#0A5BD6', fillOpacity: 1 })
          .bindTooltip('📍', { direction: 'top' })
          .addTo(this.layer);
        L.circle([user.lat, user.lng], { radius: 250, color: '#4DB8FF', weight: 1, fillOpacity: 0.12 }).addTo(this.layer);
        points.push([user.lat, user.lng]);
      }

      if (route) {
        L.polyline([[route.from.lat, route.from.lng], [route.to.lat, route.to.lng]], { color: '#0A5BD6', weight: 4, dashArray: '8 8' }).addTo(this.layer);
      }

      if (points.length > 1) this.map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
      else if (points.length === 1) this.map.setView(points[0], 15);
      setTimeout(() => this.map?.invalidateSize(), 0);
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
