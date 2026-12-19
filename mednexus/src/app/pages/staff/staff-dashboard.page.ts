import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { AuthService } from '../../core/auth.service';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/en';
import { Hospital, Priority, UrgentRequest } from '../../core/models';
import { RealtimeService } from '../../core/realtime.service';
import { AiChatComponent } from '../../shared/ai-chat.component';
import { ArticlesFeedComponent } from '../../shared/articles-feed.component';
import { IconComponent } from '../../shared/icon.component';
import { MapComponent, MapMarker } from '../../shared/map.component';
import { SpinnerComponent } from '../../shared/spinner.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

const RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
const SERVICE_ICONS: Record<string, string> = { ambulance: 'ambulance', irm: 'radio', scanner: 'scanner', laboratory: 'flask', emergency_beds: 'bed' };

@Component({
  selector: 'mn-staff-dashboard',
  imports: [ReactiveFormsModule, AiChatComponent, ArticlesFeedComponent, IconComponent, MapComponent, SpinnerComponent, StatusBadgeComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page py-8">
      <h1 class="sr-only">{{ 'role.staff' | t }} — {{ 'nav.dashboard' | t }}</h1>
      @if (toast()) { <p class="alert-error mb-4" role="alert"><mn-icon name="bell" [size]="18" />{{ toast() }}</p> }

      <div class="grid gap-6 lg:grid-cols-2">
        <!-- LEFT -->
        <div class="min-w-0 space-y-6">
          <section class="card-light p-5" aria-labelledby="queue-title">
            <header class="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="queue-title" class="flex items-center gap-3 text-xl font-semibold">
                <mn-icon name="bell" [size]="26" class="text-blue-action" />{{ 'staff.urgent' | t }}
                <span class="grid h-7 min-w-7 place-items-center rounded-full bg-urgent px-2 text-sm text-white" [attr.aria-label]="openCount() + ' open'">{{ openCount() }}</span>
              </h2>
              <div class="flex items-center gap-2">
                <span class="flex items-center gap-1.5 text-xs" [class]="live() ? 'text-[#0F6B45]' : 'text-slate-muted'">
                  <span class="h-2 w-2 rounded-full" [class]="live() ? 'bg-success' : 'bg-slate-400'" aria-hidden="true"></span>{{ (live() ? 'staff.liveOn' : 'staff.liveOff') | t }}
                </span>
                <label class="flex items-center gap-1 rounded-xl bg-ice-blue ps-3 text-sm font-medium text-navy-900">
                  {{ 'staff.sortBy' | t }}:
                  <select class="h-11 bg-transparent pe-2 font-semibold text-blue-action focus:outline-none" [value]="sort()" (change)="sort.set($any($event.target).value)">
                    <option value="urgency">{{ 'staff.sortUrgency' | t }}</option>
                    <option value="recent">{{ 'staff.sortRecent' | t }}</option>
                  </select>
                </label>
              </div>
            </header>
            @if (queue.isLoading() && !requests().length) { <mn-spinner /> }
            <ul class="max-h-[420px] space-y-2 overflow-y-auto" aria-live="polite">
              @for (r of sorted(); track r.id) {
                <li>
                  <button type="button" (click)="select(r)" [attr.aria-pressed]="r.id === selected()?.id"
                    class="flex w-full items-center gap-3 rounded-2xl border-s-4 p-3 text-start transition-colors hover:bg-ice-blue"
                    [class]="(r.id === selected()?.id ? 'bg-ice-blue ' : 'bg-white ') + borderFor(r.priority)">
                    <mn-status-badge [status]="r.priority" />
                    <span class="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ice-blue text-blue-action"><mn-icon name="user" /></span>
                    <span class="min-w-0 flex-1">
                      <span class="block truncate font-semibold">{{ r.patient_name || ('staff.anonymous' | t) }}</span>
                      <span class="block truncate text-sm text-slate-muted">{{ r.message }}</span>
                      <span class="flex items-center gap-1 text-xs text-slate-muted"><mn-icon name="map-pin" [size]="14" />{{ r.location_label || '—' }}@if (r.distance_km !== undefined) {, {{ r.distance_km }} km}</span>
                    </span>
                    <span class="flex flex-col items-end gap-1 text-xs text-slate-muted">
                      <time [attr.datetime]="r.created_at">{{ i18n.relative(r.created_at) }}</time>
                      @if (r.status !== 'pending') { <mn-status-badge [status]="r.status" /> }
                    </span>
                    <mn-icon name="chevron-right" class="text-blue-action rtl:rotate-180" />
                  </button>
                </li>
              } @empty {
                @if (!queue.isLoading()) { <li class="p-6 text-center text-sm text-slate-muted">{{ 'staff.empty' | t }}</li> }
              }
            </ul>
          </section>

          <mn-ai-chat [compact]="true" />
          <mn-articles-feed [limit]="3" />
        </div>

        <!-- RIGHT -->
        <div class="min-w-0 space-y-6">
          <section class="card-light p-5" aria-labelledby="services-title">
            <header class="mb-4 flex items-center justify-between gap-3">
              <h2 id="services-title" class="flex items-center gap-3 text-xl font-semibold"><mn-icon name="stethoscope" [size]="26" class="text-blue-action" />{{ 'staff.services' | t }}</h2>
              @if (myHospital.value(); as h) { <mn-status-badge [status]="h.status" [label]="h.name + ' · ' + i18n.status(h.status)" /> }
            </header>
            <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              @for (s of myHospital.value()?.services ?? []; track s.key) {
                <li>
                  <!-- Click cycles Available → Limited → Unavailable; colour is always paired with the text label. -->
                  <button type="button" class="flex h-full w-full flex-col items-center gap-2 rounded-2xl bg-ice-blue p-3 text-center hover:ring-2 hover:ring-sky-brand"
                    (click)="cycleService(s.key, s.status)" [attr.aria-label]="('staff.changeStatus' | t: { service: (serviceKey(s.key) | t) }) + ' (' + i18n.status(s.status) + ')'">
                    <mn-icon [name]="serviceIcon(s.key)" [size]="30" class="text-blue-action" />
                    <span class="text-sm font-semibold leading-tight">{{ serviceKey(s.key) | t }}</span>
                    <mn-status-badge [status]="s.status" />
                    @if (s.key === 'emergency_beds' && myHospital.value(); as h) {
                      <span class="text-[11px] text-slate-muted">{{ 'staff.beds' | t: { free: h.emergency_beds_available, total: h.emergency_beds_total } }}</span>
                    }
                  </button>
                </li>
              }
            </ul>
          </section>

          <section class="card-light p-5" aria-labelledby="nearby-title">
            <h2 id="nearby-title">
              <button type="button" class="flex w-full items-center gap-3 text-start text-xl font-semibold" (click)="nearbyOpen.set(!nearbyOpen())" [attr.aria-expanded]="nearbyOpen()" aria-controls="nearby-panel">
                <mn-icon name="map-pin" [size]="26" class="text-blue-action" /><span class="flex-1">{{ 'staff.nearby' | t }}</span>
                <mn-icon [name]="nearbyOpen() ? 'chevron-up' : 'chevron-down'" class="text-blue-action" /><span class="sr-only">{{ 'staff.toggleNearby' | t }}</span>
              </button>
            </h2>
            @if (nearbyOpen()) {
              <div id="nearby-panel" class="mt-4 space-y-3">
                <form [formGroup]="filters" class="flex flex-wrap gap-2" role="search" (ngSubmit)="$event.preventDefault()">
                  <label class="relative flex-1 min-w-48"><span class="sr-only">{{ 'staff.searchHospital' | t }}</span>
                    <mn-icon name="search" [size]="18" class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-muted" />
                    <input formControlName="q" class="input-light !h-11 ps-10" [placeholder]="'staff.searchHospital' | t" /></label>
                  <label><span class="sr-only">{{ 'staff.allServices' | t }}</span>
                    <select formControlName="service" class="input-light !h-11 w-auto bg-ice-blue font-medium text-blue-action">
                      <option value="">{{ 'staff.allServices' | t }}</option>
                      @for (k of serviceKeys; track k) { <option [value]="k">{{ serviceKey(k) | t }}</option> }
                    </select></label>
                </form>
                <div class="grid gap-3 xl:grid-cols-[1fr_1fr]">
                  <ul class="max-h-80 space-y-2 overflow-y-auto">
                    @if (nearby.isLoading()) { <li><mn-spinner /></li> }
                    @for (h of nearby.value() ?? []; track h.id) {
                      <li class="flex items-center gap-3 rounded-2xl border p-3" [class]="h.id === assignedId() ? 'border-blue-action bg-ice-blue' : 'border-slate-100'">
                        <mn-icon name="hospital" [size]="26" class="text-blue-action" />
                        <div class="min-w-0 flex-1">
                          <p class="flex flex-wrap items-center gap-2 font-semibold">{{ h.name }} <mn-status-badge [status]="h.status" /></p>
                          <p class="flex items-center gap-1 text-sm text-slate-muted"><mn-icon name="map-pin" [size]="14" />{{ 'staff.distanceEta' | t: { km: h.distance_km, min: h.eta_minutes } }}</p>
                        </div>
                        <button type="button" class="btn-action !min-h-11 !px-4" (click)="assign(h)" [attr.aria-pressed]="h.id === assignedId()">
                          {{ (h.id === assignedId() ? 'common.selected' : 'common.select') | t }}<span class="sr-only">: {{ h.name }}</span>
                        </button>
                      </li>
                    } @empty {
                      @if (!nearby.isLoading()) { <li class="text-sm text-slate-muted">{{ 'staff.noHospitals' | t }}</li> }
                    }
                  </ul>
                  <mn-map class="h-80 rounded-2xl" [markers]="mapMarkers()" [route]="route()" (markerSelect)="assignById(+$event)" [ariaLabel]="'staff.nearby' | t" />
                </div>
              </div>
            }
          </section>

          <section class="card-light p-5" aria-labelledby="actions-title">
            <h2 id="actions-title" class="mb-3 flex items-center gap-3 text-xl font-semibold"><mn-icon name="calendar-days" [size]="26" class="text-blue-action" />{{ 'staff.actions' | t }}</h2>
            <p class="alert-info mb-4"><mn-icon name="info" [size]="20" class="text-blue-action" />{{ 'staff.actionsHint' | t }}</p>

            @if (selected(); as r) {
              <article class="mb-4 space-y-2 rounded-2xl border border-slate-100 p-4" aria-labelledby="req-title">
                <h3 id="req-title" class="flex flex-wrap items-center gap-2 font-semibold">{{ 'staff.request' | t }}: {{ r.patient_name || ('staff.anonymous' | t) }} <mn-status-badge [status]="r.status" /></h3>
                <p class="text-sm">{{ r.message }}</p>
                @if (r.contact_phone) { <p class="text-sm"><a class="link font-medium" [href]="'tel:' + r.contact_phone">{{ 'staff.callBack' | t: { phone: r.contact_phone } }}</a></p> }
                @if (photoUrl()) {
                  <figure><figcaption class="mb-1 text-xs font-medium text-slate-muted">{{ 'staff.photo' | t }}</figcaption>
                    <a [href]="photoUrl()" target="_blank" rel="noopener"><img [src]="photoUrl()" [alt]="'staff.photo' | t" class="max-h-48 rounded-xl border border-slate-200 object-cover" /></a></figure>
                }
                @if (r.responses?.length) {
                  <details class="text-sm"><summary class="min-h-11 content-center font-semibold text-blue-action">{{ 'staff.previousResponses' | t }} ({{ r.responses!.length }})</summary>
                    <ul class="space-y-1">@for (x of r.responses; track x.id) { <li class="rounded-lg bg-ice-blue p-2">{{ x.message }} <span class="text-xs text-slate-muted">— {{ x.author }}, {{ i18n.relative(x.created_at) }}</span></li> }</ul>
                  </details>
                }
              </article>

              <form [formGroup]="response" (ngSubmit)="send(r)" class="space-y-4" novalidate>
                <div class="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
                  <label for="priority" class="font-semibold">{{ 'staff.priority' | t }}:</label>
                  <select id="priority" class="input-light !h-11" [value]="r.priority" (change)="setPriority(r, $any($event.target).value)">
                    @for (p of priorities; track p) { <option [value]="p">{{ i18n.status(p) }}</option> }
                  </select>
                  <label for="assign" class="font-semibold">{{ 'staff.assignTo' | t }}:</label>
                  <div class="relative">
                    <mn-icon name="hospital" [size]="18" class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-blue-action" />
                    <select id="assign" formControlName="hospital_id" class="input-light !h-11 ps-10">
                      @for (h of nearby.value() ?? []; track h.id) { <option [ngValue]="h.id">{{ h.name }} ({{ h.distance_km }} km)</option> }
                    </select>
                  </div>
                </div>
                <div>
                  <label for="resp-msg" class="label-light">{{ 'staff.responseMessage' | t }}</label>
                  <textarea id="resp-msg" formControlName="message" rows="3" maxlength="1000" class="input-light" [placeholder]="'staff.responsePlaceholder' | t"></textarea>
                </div>
                @if (sendError()) { <p class="alert-error" role="alert">{{ sendError() }}</p> }
                @if (sent()) { <p class="alert-success" role="status"><mn-icon name="check-circle" [size]="18" />{{ 'staff.sent' | t }}</p> }
                <div class="flex flex-wrap gap-3">
                  <button type="submit" class="btn-action h-12 flex-1" [disabled]="sending() || !response.controls.hospital_id.value">
                    <mn-icon name="send" class="rtl:-scale-x-100" /> {{ 'staff.send' | t }}
                  </button>
                  <button type="button" class="btn-outline h-12" (click)="close(r)" [disabled]="r.status === 'closed'">{{ 'staff.close' | t }}</button>
                </div>
              </form>
            } @else {
              <p class="text-sm text-slate-muted">{{ 'staff.noSelection' | t }}</p>
            }
          </section>
        </div>
      </div>
    </div>
  `,
})
export class StaffDashboardPage {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private realtime = inject(RealtimeService);
  protected i18n = inject(I18nService);
  private fb = inject(FormBuilder);

  readonly priorities: Priority[] = ['High', 'Medium', 'Low'];
  readonly serviceStatuses = ['Available', 'Limited', 'Unavailable'];
  readonly serviceKeys = ['ambulance', 'irm', 'scanner', 'laboratory', 'emergency_beds'];

  readonly sort = signal<'urgency' | 'recent'>('urgency');
  readonly live = signal(false);
  readonly toast = signal('');
  readonly requests = signal<UrgentRequest[]>([]);
  readonly selected = signal<UrgentRequest | null>(null);
  readonly photoUrl = signal<string | null>(null);
  readonly nearbyOpen = signal(true);
  readonly sending = signal(false);
  readonly sent = signal(false);
  readonly sendError = signal('');

  readonly queue = rxResource({ stream: () => this.api.urgentQueue('urgency') });
  readonly openCount = computed(() => this.requests().filter((r) => r.status !== 'closed').length);
  readonly sorted = computed(() =>
    [...this.requests()].sort((a, b) =>
      this.sort() === 'urgency' && RANK[a.priority] !== RANK[b.priority] ? RANK[a.priority] - RANK[b.priority] : b.created_at.localeCompare(a.created_at),
    ),
  );

  readonly myHospital = rxResource({ stream: () => this.api.myHospital() });

  readonly filters = this.fb.nonNullable.group({ q: '', service: '' });
  private filterValue = toSignal(this.filters.valueChanges.pipe(debounceTime(250)), { initialValue: this.filters.getRawValue() });
  /** Distances are computed from the patient's location when known, otherwise from the staff member's hospital. */
  readonly origin = computed(
    () => {
      const r = this.selected();
      if (r?.latitude != null && r.longitude != null) return { lat: r.latitude, lng: r.longitude };
      const h = this.myHospital.value();
      return h ? { lat: h.latitude, lng: h.longitude } : null;
    },
    // Only reload nearby hospitals when the coordinates actually change.
    { equal: (a, b) => a?.lat === b?.lat && a?.lng === b?.lng },
  );
  readonly nearby = rxResource({
    params: () => ({ origin: this.origin(), ...this.filterValue() }),
    stream: ({ params }) =>
      params.origin ? this.api.hospitals({ lat: params.origin.lat, lng: params.origin.lng, q: params.q, service: params.service, limit: 8 }) : of([] as Hospital[]),
  });

  readonly response = this.fb.group({
    hospital_id: this.fb.control<number | null>(null),
    message: this.fb.nonNullable.control(''),
  });
  private assignedValue = toSignal(this.response.controls.hospital_id.valueChanges, { initialValue: null });
  readonly assignedId = computed(() => this.assignedValue());

  readonly mapMarkers = computed<MapMarker[]>(() => {
    const markers: MapMarker[] = (this.nearby.value() ?? []).map((h) => ({ id: h.id, lat: h.latitude, lng: h.longitude, label: `${h.name} · ${h.distance_km} km`, selected: h.id === this.assignedId() }));
    const r = this.selected();
    if (r?.latitude != null && r.longitude != null) markers.push({ id: 'patient', lat: r.latitude, lng: r.longitude, label: r.patient_name || this.i18n.t('staff.anonymous'), kind: 'patient' });
    return markers;
  });
  readonly route = computed(() => {
    const r = this.selected();
    const h = (this.nearby.value() ?? []).find((x) => x.id === this.assignedId());
    return r?.latitude != null && r.longitude != null && h ? { from: { lat: h.latitude, lng: h.longitude }, to: { lat: r.latitude, lng: r.longitude } } : null;
  });

  constructor() {
    effect(() => {
      const res = this.queue.value();
      if (!res) return;
      this.requests.set(res.data);
      if (!untracked(this.selected) && res.data.length) this.select(this.sortedOf(res.data)[0]);
    });

    // Default the assignment to the nearest hospital.
    effect(() => {
      const list = this.nearby.value();
      if (list?.length && !list.some((h) => h.id === untracked(this.assignedId))) this.response.controls.hospital_id.setValue(list[0].id);
    });

    // Real-time: new requests and updates from Reverb.
    const stop = this.realtime.listenPrivate<{ request: UrgentRequest }>('staff.urgent', {
      'urgent.submitted': ({ request }) => {
        this.upsert(request);
        this.toast.set(this.i18n.t('staff.newRequest', { name: request.patient_name || this.i18n.t('staff.anonymous') }));
        setTimeout(() => this.toast.set(''), 8000);
      },
      'urgent.updated': ({ request }) => this.upsert(request),
    });
    this.realtime.onStateChange((s) => this.live.set(s === 'connected'));
    inject(DestroyRef).onDestroy(() => {
      stop();
      this.revokePhoto();
    });
  }

  select(r: UrgentRequest): void {
    this.selected.set(r);
    this.sent.set(false);
    this.sendError.set('');
    this.response.controls.message.setValue('');
    this.revokePhoto();
    if (!r.key) return;
    this.api.urgentDetail(r.key).subscribe((full) => {
      this.upsert(full);
      if (full.photo_thumb_url) {
        this.api.urgentPhoto(full.photo_url!).subscribe((blob) => this.photoUrl.set(URL.createObjectURL(blob)));
      }
    });
  }

  assign(h: Hospital): void {
    this.response.controls.hospital_id.setValue(h.id);
  }

  assignById(id: number): void {
    if (!Number.isNaN(id)) this.response.controls.hospital_id.setValue(id);
  }

  setPriority(r: UrgentRequest, priority: string): void {
    if (r.key) this.api.updateUrgent(r.key, { priority }).subscribe((u) => this.upsert(u));
  }

  close(r: UrgentRequest): void {
    if (r.key) this.api.updateUrgent(r.key, { status: 'closed' }).subscribe((u) => this.upsert(u));
  }

  send(r: UrgentRequest): void {
    const v = this.response.getRawValue();
    if (!r.key || !v.hospital_id) return;
    this.sending.set(true);
    this.sent.set(false);
    this.sendError.set('');
    this.api.respondUrgent(r.key, { hospital_id: v.hospital_id, message: v.message.trim() || undefined }).subscribe({
      next: (u) => {
        this.sending.set(false);
        this.sent.set(true);
        this.response.controls.message.setValue('');
        this.upsert(u);
      },
      error: (e) => {
        this.sending.set(false);
        this.sendError.set(apiErrorMessage(e));
      },
    });
  }

  cycleService(key: string, current: string): void {
    const order = this.serviceStatuses;
    this.setService(key, order[(order.indexOf(current) + 1) % order.length]);
  }

  setService(key: string, status: string): void {
    const services = Object.fromEntries((this.myHospital.value()?.services ?? []).map((s) => [s.key, s.status])) as Record<string, string>;
    services[key] = status;
    this.api.updateServices({ services }).subscribe({ next: (h) => this.myHospital.set(h) });
  }

  serviceIcon(key: string): string {
    return SERVICE_ICONS[key] ?? 'activity';
  }

  serviceKey(key: string): TranslationKey {
    return `staff.service.${key}` as TranslationKey;
  }

  borderFor(p: Priority): string {
    return { High: 'border-urgent', Medium: 'border-warning', Low: 'border-success' }[p];
  }

  /** Insert or update a request coming from the API or a WebSocket event (staff payloads include `key`). */
  private upsert(incoming: UrgentRequest): void {
    this.requests.update((list) => {
      const i = list.findIndex((x) => x.id === incoming.id);
      if (i === -1) return [incoming, ...list];
      const merged = { ...list[i], ...incoming };
      return list.map((x, j) => (j === i ? merged : x));
    });
    const current = this.selected();
    if (current?.id === incoming.id) this.selected.set({ ...current, ...incoming });
  }

  private sortedOf(list: UrgentRequest[]): UrgentRequest[] {
    return [...list].sort((a, b) => RANK[a.priority] - RANK[b.priority] || b.created_at.localeCompare(a.created_at));
  }

  private revokePhoto(): void {
    const url = this.photoUrl();
    if (url) URL.revokeObjectURL(url);
    this.photoUrl.set(null);
  }
}
