import { Injectable, signal } from '@angular/core';

/** Browser geolocation, shared between pages. Falls back to the Tunis city centre. */
@Injectable({ providedIn: 'root' })
export class GeoService {
  readonly fallback = { lat: 36.8065, lng: 10.1815 };
  readonly position = signal<{ lat: number; lng: number } | null>(null);
  readonly locating = signal(false);
  readonly denied = signal(false);

  locate(): Promise<{ lat: number; lng: number } | null> {
    if (!('geolocation' in navigator)) {
      this.denied.set(true);
      return Promise.resolve(null);
    }
    this.locating.set(true);
    return new Promise((resolve) =>
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const pos = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) };
          this.position.set(pos);
          this.denied.set(false);
          this.locating.set(false);
          resolve(pos);
        },
        () => {
          this.denied.set(true);
          this.locating.set(false);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      ),
    );
  }
}
