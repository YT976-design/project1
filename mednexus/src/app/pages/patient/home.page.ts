import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { GeoService } from '../../core/geo.service';
import { I18nService, TranslatePipe, isoDate } from '../../core/i18n/i18n.service';
import { DateStripComponent } from '../../shared/date-strip.component';
import { IconComponent } from '../../shared/icon.component';
import { MapComponent, MapMarker } from '../../shared/map.component';
import { SpinnerComponent } from '../../shared/spinner.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'mn-home-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, DateStripComponent, MapComponent, StatusBadgeComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page space-y-10 py-8 sm:py-10">
      <!-- Hero + search -->
      <section aria-labelledby="home-title">
        <h1 id="home-title" class="text-3xl font-bold sm:text-4xl">{{ 'home.title' | t }}</h1>
        <p class="mt-2 text-slate-200">{{ 'home.subtitle' | t }}</p>

        <div class="card-glass mt-6 max-w-[720px] space-y-3 p-3 sm:p-4">
          <form [formGroup]="search" (ngSubmit)="findCare()" role="search" class="flex flex-col gap-2 rounded-2xl bg-white p-2 text-navy-900 sm:flex-row sm:items-center">
            <div class="flex flex-1 items-center gap-3 px-3 py-1">
              <mn-icon name="search" class="text-blue-action" />
              <div class="flex-1">
                <label for="q" class="block text-[11px] font-semibold uppercase tracking-wide text-slate-muted">{{ 'home.searchLabel' | t }}</label>
                <input id="q" formControlName="q" list="specialty-options" class="w-full bg-transparent text-sm font-medium focus:outline-none" [placeholder]="'home.searchPlaceholder' | t" autocomplete="off" />
                <datalist id="specialty-options">
                  @for (s of specialties.value() ?? []; track s.id) { <option [value]="s.practitioner"></option> }
                </datalist>
              </div>
            </div>
            <span class="hidden h-10 w-px bg-slate-200 sm:block" aria-hidden="true"></span>
            <div class="relative flex flex-1 items-center gap-3 px-3 py-1">
              <mn-icon name="calendar" class="text-blue-action" />
              <div class="flex-1">
                <label for="date" class="block text-[11px] font-semibold uppercase tracking-wide text-slate-muted">{{ 'home.dateLabel' | t }}</label>
                <input id="date" type="date" formControlName="date" [min]="today" class="w-full bg-transparent text-sm font-medium focus:outline-none" (change)="stripStart.set(search.controls.date.value)" />
              </div>
            </div>
            <button type="submit" class="btn-primary h-12">{{ 'home.findCare' | t }} <mn-icon name="arrow-right" [size]="18" class="rtl:rotate-180" /></button>
          </form>
          @if (hint()) { <p class="px-2 text-sm text-urgent-light" role="alert">{{ 'home.pickSpecialty' | t }}</p> }
          <mn-date-strip [selected]="search.controls.date.value" [start]="stripStart()" (pick)="search.controls.date.setValue($event)" (startChange)="stripStart.set($event)" />
        </div>
      </section>

      <!-- Specialties -->
      <section aria-labelledby="spec-title">
        <div class="mb-4 flex items-center justify-between gap-4">
          <h2 id="spec-title" class="text-xl font-semibold">{{ 'home.careBySpecialty' | t }}</h2>
          <a routerLink="/patient/specialties" class="link-dark inline-flex min-h-11 items-center gap-1 text-sm font-semibold">{{ 'home.viewAllSpecialties' | t }} <mn-icon name="arrow-right" [size]="16" class="rtl:rotate-180" /></a>
        </div>
        @if (specialties.isLoading()) { <mn-spinner tone="text-slate-200" /> }
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          @for (s of featured(); track s.id) {
            <li>
              <a [routerLink]="['/patient/doctors']" [queryParams]="{ specialty: s.slug, date: search.controls.date.value }"
                class="card-glass flex h-full min-h-[84px] items-start gap-3 p-3 transition-colors hover:border-sky-brand hover:bg-navy-800/80"
                [class.!border-sky-brand]="selectedSpecialty() === s.slug">
                <mn-icon [name]="s.icon ?? 'stethoscope'" [size]="22" class="mt-0.5 text-sky-brand" />
                <span><span class="block text-sm font-semibold">{{ s.practitioner }}</span><span class="block text-xs text-slate-200">{{ s.tagline }}</span></span>
              </a>
            </li>
          }
        </ul>
      </section>

      <!-- Hospital map -->
      <section aria-labelledby="hosp-title">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="hosp-title" class="text-xl font-semibold">{{ 'home.findHospital' | t }}</h2>
          <button type="button" class="btn-secondary" (click)="geo.locate()" [disabled]="geo.locating()">
            <mn-icon name="locate" [size]="18" /> {{ (geo.locating() ? 'home.locating' : 'home.useLocation') | t }}
          </button>
        </div>
        @if (geo.denied()) { <p class="mb-3 text-sm text-slate-200" role="status">{{ 'home.locationDenied' | t }}</p> }
        <div class="card-light overflow-hidden">
          <div class="border-b border-slate-100 px-4 py-3">
            <span class="inline-flex items-center gap-2 rounded-lg bg-ice-blue px-3 py-1.5 text-xs font-semibold text-blue-action"><mn-icon name="map" [size]="16" />{{ 'home.mapAndList' | t }}</span>
          </div>
          <div class="grid md:grid-cols-[minmax(280px,360px)_1fr]">
            <ul class="max-h-[460px] divide-y divide-slate-100 overflow-y-auto" [attr.aria-label]="'home.findHospital' | t">
              @if (hospitals.isLoading()) { <li><mn-spinner /></li> }
              @for (h of hospitals.value() ?? []; track h.id; let i = $index) {
                <li [class.bg-ice-blue]="h.id === selectedHospitalId()">
                  <button type="button" class="w-full p-4 text-start" (click)="selectedHospitalId.set(h.id)" [attr.aria-pressed]="h.id === selectedHospitalId()">
                    <span class="flex items-start gap-3">
                      <span class="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-blue-action text-sm font-bold text-white">{{ i + 1 }}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block font-semibold text-navy-900">{{ h.name }}</span>
                        <span class="block text-sm text-slate-muted">{{ h.address }}</span>
                        <span class="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-muted">
                          <mn-icon name="map-pin" [size]="16" /> {{ 'home.away' | t: { n: h.distance_km } }}
                          <mn-status-badge [status]="h.status" />
                        </span>
                      </span>
                    </span>
                  </button>
                  @if (h.id === selectedHospitalId()) {
                    <div class="space-y-3 px-4 pb-4">
                      <p class="flex items-start gap-3 rounded-xl bg-white p-3 text-sm text-navy-900 shadow-sm">
                        <mn-icon name="calendar-days" [size]="18" class="mt-0.5 text-blue-action" />
                        <span>
                          @if (nextAvailable.isLoading()) { {{ 'common.loading' | t }} }
                          @else if (nextAvailable.value(); as next) { <strong class="block">{{ next }}</strong> }
                          @else { <strong class="block">{{ 'doctors.noTimesOnDate' | t }}</strong> }
                          <span class="text-xs text-slate-muted">{{ 'home.confirmWithHospital' | t }}</span>
                        </span>
                      </p>
                      <a class="btn-primary w-full" [routerLink]="['/patient/doctors']" [queryParams]="{ hospital_id: h.id, date: search.controls.date.value, specialty: selectedSpecialty() || null }">
                        {{ 'home.seeDoctors' | t }} <mn-icon name="arrow-right" [size]="18" class="rtl:rotate-180" />
                      </a>
                    </div>
                  }
                </li>
              } @empty {
                @if (!hospitals.isLoading()) { <li class="p-4 text-sm text-slate-muted">{{ 'home.noHospitals' | t }}</li> }
              }
            </ul>
            <div class="relative h-[360px] md:h-[460px]">
              <mn-map class="h-full" [markers]="markers()" [user]="geo.position()" (markerSelect)="selectedHospitalId.set(+$event)" [ariaLabel]="'home.findHospital' | t" />
              <p class="pointer-events-none absolute bottom-3 start-3 z-[400] rounded-lg bg-white/90 px-2 py-1 text-xs text-slate-muted">{{ 'common.illustrativeMap' | t }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class HomePage {
  private api = inject(ApiService);
  private router = inject(Router);
  private i18n = inject(I18nService);
  protected geo = inject(GeoService);

  readonly today = isoDate(new Date());
  readonly search = inject(FormBuilder).nonNullable.group({ q: '', date: this.today });
  readonly stripStart = signal(this.today);
  readonly hint = signal(false);
  readonly selectedHospitalId = signal<number | null>(null);

  readonly specialties = rxResource({ stream: () => this.api.specialties() });
  readonly featured = computed(() => (this.specialties.value() ?? []).filter((s) => s.featured));
  readonly selectedSpecialty = computed(() => {
    const q = this.searchValue().toLowerCase().trim();
    return (this.specialties.value() ?? []).find((s) => q && [s.practitioner, s.name, s.slug].some((v) => v.toLowerCase() === q))?.slug ?? '';
  });
  private searchValue = signal('');

  readonly hospitals = rxResource({
    params: () => this.geo.position() ?? this.geo.fallback,
    stream: ({ params }) => this.api.hospitals({ lat: params.lat, lng: params.lng, limit: 6 }),
  });
  readonly markers = computed<MapMarker[]>(() =>
    (this.hospitals.value() ?? []).map((h, i) => ({ id: h.id, lat: h.latitude, lng: h.longitude, label: h.name, badge: String(i + 1), selected: h.id === this.selectedHospitalId() })),
  );

  private dateValue = toSignal(this.search.controls.date.valueChanges, { initialValue: this.today });

  /** Earliest bookable time at the selected hospital on the chosen date. */
  readonly nextAvailable = rxResource({
    params: () => ({ hospital: this.selectedHospitalId(), date: this.dateValue() || this.today }),
    stream: ({ params }) => {
      if (!params.hospital) return of(null);
      return this.api.doctors({ hospital_id: params.hospital, date: params.date, sort: 'earliest' }).pipe(
        map((r) => {
          const first = r.data.find((d) => d.first_available);
          if (!first) return null;
          const day = this.i18n.formatDate(params.date, { weekday: 'short', day: 'numeric', month: 'short' });
          return `${day} · ${first.first_available} — ${first.name}`;
        }),
        catchError(() => of(null)),
      );
    },
  });

  constructor() {
    this.search.controls.q.valueChanges.subscribe((v) => {
      this.searchValue.set(v);
      this.hint.set(false);
    });
    // Select the nearest hospital by default.
    effect(() => {
      const first = this.hospitals.value()?.[0];
      if (first && untracked(this.selectedHospitalId) === null) this.selectedHospitalId.set(first.id);
    });
  }

  findCare(): void {
    const { q, date } = this.search.getRawValue();
    const text = q.trim();
    if (!text) {
      this.hint.set(true);
      return;
    }
    const slug = this.selectedSpecialty();
    void this.router.navigate(['/patient/doctors'], { queryParams: slug ? { specialty: slug, date } : { q: text, date } });
  }
}
