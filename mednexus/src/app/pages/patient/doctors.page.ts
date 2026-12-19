import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe, isoDate } from '../../core/i18n/i18n.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { DateStripComponent } from '../../shared/date-strip.component';
import { IconComponent } from '../../shared/icon.component';
import { SpinnerComponent } from '../../shared/spinner.component';

/** Available doctors filtered by specialty, hospital and date (query params are the source of truth). */
@Component({
  selector: 'mn-doctors-page',
  imports: [RouterLink, IconComponent, AvatarComponent, DateStripComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page space-y-6 py-8">
      <nav aria-label="Breadcrumb">
        <ol class="flex flex-wrap items-center gap-2 text-sm text-slate-200">
          <li><a routerLink="/patient" class="inline-flex min-h-11 items-center gap-1 hover:text-white"><mn-icon name="arrow-left" [size]="16" class="rtl:rotate-180" />{{ 'doctors.findCare' | t }}</a></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" class="text-white">{{ specialtyObj()?.practitioner ?? q() ?? ('doctors.allSpecialties' | t) }}</li>
        </ol>
        <p class="flex items-center gap-2 text-sm text-slate-200"><mn-icon name="building" [size]="16" />{{ 'doctors.inPerson' | t }}</p>
      </nav>

      <div class="card-glass p-3 sm:p-4">
        <mn-date-strip [selected]="day()" [start]="stripStart()" [counts]="summary.value() ?? null" (pick)="update({ date: $event })" (startChange)="stripStart.set($event)" />
      </div>

      <section aria-labelledby="list-title" aria-live="polite">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 id="list-title" class="text-2xl font-bold">{{ heading() }}</h1>
            <p class="text-sm text-slate-200">{{ 'doctors.summary' | t: { doctors: list().length, times: totalTimes(), date: dayLabel() } }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <label class="relative">
              <span class="sr-only">{{ 'doctors.hospital' | t }}</span>
              <mn-icon name="hospital" [size]="16" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sky-brand" />
              <select class="input-dark !h-11 w-auto max-w-64 ps-9" (change)="update({ hospital_id: $any($event.target).value || null })">
                <option value="" class="text-navy-900" [selected]="!hospitalId()">{{ 'doctors.allHospitals' | t }}</option>
                @for (h of hospitals.value() ?? []; track h.id) { <option [value]="h.id" class="text-navy-900" [selected]="h.id === hospitalId()">{{ h.name }}</option> }
              </select>
            </label>
            <label class="relative">
              <span class="sr-only">{{ 'doctors.anyTime' | t }}</span>
              <mn-icon name="clock" [size]="16" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sky-brand" />
              <select class="input-dark !h-11 w-auto ps-9" [value]="timeOfDay()" (change)="update({ time: $any($event.target).value })">
                <option value="any" class="text-navy-900" [selected]="timeOfDay() === 'any'">{{ 'doctors.anyTime' | t }}</option>
                <option value="morning" class="text-navy-900" [selected]="timeOfDay() === 'morning'">{{ 'doctors.morning' | t }}</option>
                <option value="afternoon" class="text-navy-900" [selected]="timeOfDay() === 'afternoon'">{{ 'doctors.afternoon' | t }}</option>
              </select>
            </label>
            <label class="flex items-center gap-2 rounded-xl border border-white/20 bg-navy-900/60 ps-3 text-sm">
              <span class="text-slate-200">{{ 'doctors.sortBy' | t }}:</span>
              <select class="h-11 bg-transparent pe-3 font-semibold text-white focus:outline-none" [value]="sortBy()" (change)="update({ sort: $any($event.target).value })">
                @for (o of sorts; track o.value) { <option [value]="o.value" class="text-navy-900" [selected]="o.value === sortBy()">{{ o.label | t }}</option> }
              </select>
            </label>
          </div>
        </div>

        @if (doctors.isLoading()) { <mn-spinner tone="text-slate-200" /> }
        @if (doctors.error()) { <p class="alert-error" role="alert">{{ 'common.error' | t }} <button class="link font-semibold" (click)="doctors.reload()">{{ 'common.retry' | t }}</button></p> }

        <ul class="space-y-4">
          @for (d of list(); track d.id; let first = $first) {
            <li class="card-light flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5" [class.ring-2]="first && d.available_count" [class.ring-sky-brand]="first && d.available_count">
              <mn-avatar [name]="d.name" [size]="88" [square]="true" />
              <div class="min-w-0 flex-1">
                <h2 class="text-xl font-semibold text-navy-900">{{ d.name }}</h2>
                <p class="text-sm font-medium text-blue-action">{{ d.title }}</p>
                <p class="mt-1 flex items-center gap-2 text-sm text-navy-900"><mn-icon name="building" [size]="16" class="text-slate-muted" />{{ 'doctors.room' | t: { room: d.room, floor: d.floor, wing: d.wing } }}</p>
                <p class="flex items-center gap-2 text-sm text-slate-muted"><mn-icon name="map-pin" [size]="16" />{{ d.hospital?.name }} · <mn-icon name="star" [size]="14" class="text-warning" /> {{ d.rating }}</p>
                <a [routerLink]="['/patient/doctors', d.id]" [queryParams]="{ date: day() }" class="link mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold">
                  {{ 'doctors.viewProfile' | t }} <mn-icon name="arrow-right" [size]="16" class="rtl:rotate-180" /><span class="sr-only">: {{ d.name }}</span>
                </a>
              </div>
              <div class="sm:w-64 sm:border-s sm:border-slate-200 sm:ps-5">
                @if (d.available_count) {
                  <p class="mb-2 text-xs font-semibold text-[#0F6B45]">{{ 'doctors.availableTimes' | t: { n: d.available_count } }}</p>
                  <ul class="grid grid-cols-2 gap-2">
                    @for (s of d.next_slots; track s.id) {
                      <li><a [routerLink]="['/patient/doctors', d.id]" [queryParams]="{ date: day(), slot: s.id }" class="slot grid place-items-center" [attr.aria-label]="d.name + ' ' + s.time">{{ s.time }}</a></li>
                    }
                  </ul>
                } @else {
                  <p class="text-sm text-slate-muted">{{ 'doctors.noTimesOnDate' | t }}</p>
                }
              </div>
            </li>
          } @empty {
            @if (!doctors.isLoading()) {
              <li class="card-glass p-8 text-center">
                <p class="font-semibold">{{ 'doctors.empty' | t }}</p>
                <p class="text-sm text-slate-200">{{ 'doctors.emptyHint' | t }}</p>
              </li>
            }
          }
        </ul>
        @if (hospitalObj(); as h) { <p class="mt-4 flex items-center gap-2 text-xs text-slate-200"><mn-icon name="map-pin" [size]="14" />{{ h.name }} · {{ h.address }}</p> }
      </section>
    </div>
  `,
})
export class DoctorsPage {
  // query params (withComponentInputBinding)
  readonly specialty = input<string>();
  readonly hospital_id = input<string>();
  readonly date = input<string>();
  readonly time = input<string>();
  readonly sort = input<string>();
  readonly q = input<string>();

  private api = inject(ApiService);
  private router = inject(Router);
  private i18n = inject(I18nService);
  private today = isoDate(new Date());

  readonly sorts = [
    { value: 'earliest', label: 'doctors.sort.earliest' as const },
    { value: 'rating', label: 'doctors.sort.rating' as const },
    { value: 'experience', label: 'doctors.sort.experience' as const },
    { value: 'name', label: 'doctors.sort.name' as const },
  ];

  readonly day = computed(() => (this.date() && this.date()! >= this.today ? this.date()! : this.today));
  readonly stripStart = linkedSignal(() => this.day());
  readonly hospitalId = computed(() => (this.hospital_id() ? Number(this.hospital_id()) : null));
  readonly timeOfDay = computed(() => this.time() ?? 'any');
  readonly sortBy = computed(() => this.sort() ?? 'earliest');

  readonly specialties = rxResource({ stream: () => this.api.specialties() });
  readonly hospitals = rxResource({ stream: () => this.api.hospitals({ limit: 50 }) });
  readonly specialtyObj = computed(() => this.specialties.value()?.find((s) => s.slug === this.specialty()));
  readonly hospitalObj = computed(() => this.hospitals.value()?.find((h) => h.id === this.hospitalId()));

  readonly doctors = rxResource({
    params: () => ({ specialty: this.specialty(), hospital_id: this.hospitalId(), date: this.day(), time: this.timeOfDay(), sort: this.sortBy(), q: this.q() }),
    stream: ({ params }) => this.api.doctors(params),
  });
  readonly list = computed(() => this.doctors.value()?.data ?? []);
  readonly totalTimes = computed(() => this.list().reduce((n, d) => n + (d.available_count ?? 0), 0));

  readonly summary = rxResource({
    params: () => ({ specialty: this.specialty(), hospital_id: this.hospitalId(), from: this.stripStart(), days: 7, time: this.timeOfDay() }),
    stream: ({ params }) => this.api.slotSummary(params),
  });

  readonly dayLabel = computed(() => this.i18n.formatDate(this.day(), { weekday: 'long', day: 'numeric', month: 'long' }));
  readonly heading = computed(() => {
    const spec = this.specialtyObj()?.name ?? this.q() ?? this.i18n.t('doctors.allSpecialties');
    const hospital = this.hospitalObj()?.name;
    return hospital ? this.i18n.t('doctors.heading', { specialty: spec, hospital }) : this.i18n.t('doctors.headingAll', { specialty: spec });
  });

  update(params: Record<string, string | number | null>): void {
    void this.router.navigate([], { queryParams: params, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
