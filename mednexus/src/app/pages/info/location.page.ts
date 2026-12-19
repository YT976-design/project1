import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { GeoService } from '../../core/geo.service';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { MapComponent, MapMarker } from '../../shared/map.component';
import { SpinnerComponent } from '../../shared/spinner.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'mn-location-page',
  imports: [RouterLink, IconComponent, MapComponent, StatusBadgeComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page py-10">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold">{{ 'location.title' | t }}</h1>
          <p class="mt-1 text-slate-200">{{ 'location.subtitle' | t }}</p>
        </div>
        <button type="button" class="btn-secondary" (click)="geo.locate()" [disabled]="geo.locating()"><mn-icon name="locate" [size]="18" />{{ (geo.locating() ? 'home.locating' : 'home.useLocation') | t }}</button>
      </div>
      @if (geo.denied()) { <p class="mt-3 text-sm text-slate-200" role="status">{{ 'home.locationDenied' | t }}</p> }
      <div class="mt-6 grid gap-6 lg:grid-cols-[2fr_3fr]">
        <ul class="space-y-3">
          @if (hospitals.isLoading()) { <li><mn-spinner tone="text-slate-200" /></li> }
          @for (h of hospitals.value() ?? []; track h.id; let i = $index) {
            <li class="card-light p-4" [class.ring-2]="selected() === h.id" [class.ring-sky-brand]="selected() === h.id">
              <button type="button" class="w-full text-start" (click)="selected.set(h.id)" [attr.aria-pressed]="selected() === h.id">
                <p class="flex flex-wrap items-center gap-2 font-semibold"><span class="grid h-6 w-6 place-items-center rounded bg-blue-action text-xs text-white">{{ i + 1 }}</span>{{ h.name }} <mn-status-badge [status]="h.status" /></p>
                <p class="text-sm text-slate-muted">{{ h.address }} · {{ 'staff.distanceEta' | t: { km: h.distance_km, min: h.eta_minutes } }}</p>
              </button>
              <ul class="mt-2 flex flex-wrap gap-1.5">
                @for (s of h.services; track s.key) { <li><mn-status-badge [status]="s.status" [label]="(serviceKey(s.key) | t) + ': ' + i18n.status(s.status)" /></li> }
              </ul>
              <div class="mt-3 flex flex-wrap gap-2">
                <a [routerLink]="['/patient/doctors']" [queryParams]="{ hospital_id: h.id }" class="btn-outline !min-h-11 text-xs">{{ 'home.seeDoctors' | t }}</a>
                @if (h.phone) { <a [href]="'tel:' + h.phone" class="btn-outline !min-h-11 text-xs"><mn-icon name="phone" [size]="14" />{{ h.phone }}</a> }
              </div>
            </li>
          }
        </ul>
        <div class="relative h-[420px] overflow-hidden rounded-[20px] lg:sticky lg:top-24 lg:h-[600px]">
          <mn-map class="h-full" [markers]="markers()" [user]="geo.position()" (markerSelect)="selected.set(+$event)" [ariaLabel]="'location.title' | t" />
        </div>
      </div>
    </div>
  `,
})
export class LocationPage {
  private api = inject(ApiService);
  protected geo = inject(GeoService);
  protected i18n = inject(I18nService);
  readonly selected = signal<number | null>(null);
  readonly hospitals = rxResource({
    params: () => this.geo.position() ?? this.geo.fallback,
    stream: ({ params }) => this.api.hospitals({ lat: params.lat, lng: params.lng, limit: 20 }),
  });
  readonly markers = computed<MapMarker[]>(() =>
    (this.hospitals.value() ?? []).map((h, i) => ({ id: h.id, lat: h.latitude, lng: h.longitude, label: h.name, badge: String(i + 1), selected: h.id === this.selected() })),
  );
  serviceKey(key: string) {
    return `staff.service.${key}` as 'staff.service.ambulance';
  }
}
