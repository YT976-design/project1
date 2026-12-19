import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { GeoService } from '../../core/geo.service';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { SupportInfo, UrgentRequest } from '../../core/models';
import { RealtimeService } from '../../core/realtime.service';
import { IconComponent } from '../../shared/icon.component';
import { MapComponent, MapMarker } from '../../shared/map.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

const MAX_PHOTO = 8 * 1024 * 1024;

@Component({
  selector: 'mn-urgent-page',
  imports: [ReactiveFormsModule, IconComponent, MapComponent, StatusBadgeComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page space-y-6 py-8">
      <button type="button" (click)="back()" class="inline-flex min-h-11 items-center gap-2 text-sm text-slate-200 hover:text-white">
        <mn-icon name="arrow-left" [size]="16" class="rtl:rotate-180" /> {{ 'urgent.back' | t }}
      </button>

      <header class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-5">
          <span class="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-urgent/20 text-urgent-light shadow-[0_0_40px_rgb(229_72_77/0.35)]"><mn-icon name="siren" [size]="40" /></span>
          <div>
            <h1 class="text-3xl font-bold sm:text-4xl">{{ 'urgent.title' | t }}</h1>
            <p class="mt-1 max-w-2xl text-slate-100">{{ 'urgent.subtitle' | t }}</p>
          </div>
        </div>
        <div class="card-glass px-5 py-3 text-center">
          <p class="flex items-center justify-center gap-2 font-semibold text-[#6EE7B7]"><mn-icon name="clock" [size]="18" />{{ 'urgent.available' | t }}</p>
          <p class="text-xs text-slate-200">{{ 'urgent.availableText' | t }}</p>
        </div>
      </header>

      <p class="alert-error" role="note"><mn-icon name="phone" [size]="18" />{{ 'urgent.disclaimer' | t: { n: hotline() } }}</p>

      <div class="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <!-- Request form -->
        <section class="card-light p-5 sm:p-6" aria-labelledby="step1">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <fieldset [disabled]="!!request()" class="space-y-6">
              <div>
                <h2 id="step1" class="mb-4 flex items-center gap-3 text-xl font-semibold">
                  <span class="grid h-8 w-8 place-items-center rounded-full bg-blue-action text-sm text-white" aria-hidden="true">1</span>{{ 'urgent.step1' | t }}
                </h2>
                <div class="grid gap-4 md:grid-cols-[2fr_3fr]">
                  <!-- Photo -->
                  <div>
                    @if (photoPreview()) {
                      <figure class="relative overflow-hidden rounded-2xl border border-slate-200">
                        <img [src]="photoPreview()" alt="" class="h-48 w-full object-cover" />
                        <figcaption class="truncate px-3 py-2 text-xs text-slate-muted">{{ photo()?.name }}</figcaption>
                        <button type="button" class="icon-btn absolute end-2 top-2 bg-white/90 text-urgent" (click)="clearPhoto()" [attr.aria-label]="'urgent.removePhoto' | t"><mn-icon name="trash" [size]="18" /></button>
                      </figure>
                    } @else {
                      <label for="photo" class="flex h-full min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sky-brand bg-ice-blue/60 p-4 text-center transition-colors"
                        [class.bg-ice-blue]="dragging()" (dragover)="$event.preventDefault(); dragging.set(true)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)">
                        <mn-icon name="upload" [size]="36" class="text-blue-action" />
                        <span class="font-semibold text-navy-900">{{ 'urgent.upload' | t }}</span>
                        <span class="text-xs text-slate-muted">{{ 'urgent.uploadHint' | t }}</span>
                        <span class="text-xs text-slate-muted">{{ 'urgent.uploadTypes' | t }}</span>
                      </label>
                      <input id="photo" type="file" accept="image/jpeg,image/png" class="sr-only" (change)="onFile($any($event.target).files?.[0])" />
                    }
                    @if (photoError()) { <p class="field-error-light" role="alert">{{ 'urgent.photoInvalid' | t }}</p> }
                  </div>
                  <!-- Message -->
                  <div>
                    <label for="message" class="label-light flex items-center gap-2"><mn-icon name="message" [size]="18" class="text-blue-action" />{{ 'urgent.message' | t }} <span class="text-urgent" aria-hidden="true">*</span></label>
                    <div class="relative">
                      <textarea id="message" formControlName="message" rows="6" maxlength="500" class="input-light resize-y pb-7" required
                        [placeholder]="'urgent.messagePlaceholder' | t" [attr.aria-invalid]="messageInvalid()" aria-describedby="msg-count msg-err"></textarea>
                      <span id="msg-count" class="pointer-events-none absolute bottom-2 end-3 text-xs" [class]="messageLength() >= 480 ? 'text-[#A5212A]' : 'text-slate-muted'" aria-live="polite">{{ messageLength() }} / 500</span>
                    </div>
                    @if (messageInvalid()) { <p id="msg-err" class="field-error-light" role="alert"><mn-icon name="alert" [size]="14" />{{ 'urgent.messageRequired' | t }}</p> }
                    <div class="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label for="uname" class="label-light">{{ 'urgent.name' | t }} <span class="text-slate-muted">({{ 'common.optional' | t }})</span></label>
                        <input id="uname" formControlName="patient_name" class="input-light" autocomplete="name" />
                      </div>
                      <div>
                        <label for="uphone" class="label-light">{{ 'urgent.phone' | t }} <span class="text-slate-muted">({{ 'common.optional' | t }})</span></label>
                        <input id="uphone" type="tel" formControlName="contact_phone" class="input-light" autocomplete="tel" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h2 class="mb-3 flex items-center gap-3 text-xl font-semibold">
                  <span class="grid h-8 w-8 place-items-center rounded-full bg-blue-action text-sm text-white" aria-hidden="true">2</span>{{ 'urgent.step2' | t }}
                </h2>
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ice-blue/60 px-3 py-1">
                  <p class="flex items-center gap-2 text-sm font-medium" aria-live="polite">
                    <mn-icon name="map-pin" [size]="18" class="text-blue-action" />
                    @if (geo.position(); as p) { {{ 'urgent.located' | t: { lat: p.lat.toFixed(4), lng: p.lng.toFixed(4) } }} } @else { {{ 'urgent.currentLocation' | t }} }
                  </p>
                  <button type="button" class="link inline-flex min-h-11 items-center gap-2 text-sm font-semibold" (click)="locate()" [disabled]="geo.locating()">
                    <mn-icon name="locate" [size]="18" />{{ (geo.locating() ? 'urgent.locating' : 'urgent.useLocation') | t }}
                  </button>
                </div>
                @if (geo.denied()) { <p class="mb-2 text-sm text-[#8A4B08]" role="status">{{ 'urgent.locationDenied' | t }}</p> }
                @else if (!geo.position()) { <p class="mb-2 text-sm text-slate-muted">{{ 'urgent.locationHint' | t }}</p> }
                <mn-map class="h-56 rounded-2xl border border-slate-200" [markers]="mapMarkers()" [user]="geo.position()" [ariaLabel]="'urgent.step2' | t" />
              </div>
            </fieldset>

            @if (error()) { <p class="alert-error mt-4" role="alert"><mn-icon name="alert" [size]="18" />{{ error() }}</p> }

            @if (!request()) {
              <button type="submit" class="btn-primary mt-6 h-14 w-full text-base" [disabled]="sending()">
                @if (sending()) { <span class="h-5 w-5 animate-spin rounded-full border-2 border-navy-900 border-t-transparent" aria-hidden="true"></span> {{ 'urgent.sending' | t }} }
                @else { <mn-icon name="send" class="rtl:-scale-x-100" /> {{ 'urgent.send' | t }} }
              </button>
            } @else {
              <button type="button" class="btn-outline mt-6 h-12 w-full" (click)="reset()">{{ 'urgent.newRequest' | t }}</button>
            }
          </form>
        </section>

        <!-- Real-time response -->
        <section class="card-light space-y-4 p-5 sm:p-6" aria-labelledby="response-title">
          <h2 id="response-title" class="flex items-center gap-2 text-xl font-semibold"><mn-icon name="zap" class="text-blue-action" />{{ 'urgent.response' | t }}</h2>

          <div aria-live="assertive" aria-atomic="false" class="space-y-4">
            @if (!request()) {
              @if (notFound()) {
                <p class="alert-error">{{ 'urgent.notFound' | t }}</p>
              }
              <div class="rounded-2xl bg-ice-blue p-6 text-center">
                <mn-icon name="message" [size]="32" class="mx-auto mb-2 text-blue-action" />
                <p class="font-semibold">{{ 'urgent.idle' | t }}</p>
                <p class="text-sm text-slate-muted">{{ 'urgent.idleText' | t }}</p>
              </div>
            } @else {
              @let r = request()!;
              <div class="flex flex-wrap items-center gap-2 text-sm">
                <mn-status-badge [status]="r.status" />
                <mn-status-badge [status]="r.priority" [label]="'urgent.priority' | t: { p: i18n.status(r.priority) }" />
                <span class="ms-auto flex items-center gap-1.5 text-xs" [class]="live() ? 'text-[#0F6B45]' : 'text-slate-muted'">
                  <span class="h-2 w-2 rounded-full" [class]="live() ? 'bg-success animate-pulse' : 'bg-slate-400'" aria-hidden="true"></span>
                  {{ (live() ? 'urgent.live' : 'urgent.liveOff') | t }}
                </span>
              </div>

              @if (!r.responses?.length) {
                <div class="rounded-2xl bg-ice-blue p-6 text-center" role="status">
                  <span class="mx-auto mb-3 block h-10 w-10 animate-spin rounded-full border-4 border-sky-brand border-t-transparent" aria-hidden="true"></span>
                  <p class="text-lg font-semibold">{{ 'urgent.reviewing' | t }}</p>
                  <p class="text-sm text-slate-muted">{{ (r.status === 'in_review' ? 'urgent.inReview' : 'urgent.reviewingText') | t }}</p>
                </div>
              }

              @for (resp of r.responses ?? []; track resp.id) {
                <article class="flex gap-3 rounded-2xl border border-slate-100 p-4 shadow-sm">
                  <span class="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ice-blue text-blue-action"><mn-icon name="stethoscope" [size]="24" /></span>
                  <div class="min-w-0 flex-1">
                    <p class="flex items-center gap-1 font-semibold">{{ 'urgent.team' | t }} <mn-icon name="badge-check" [size]="16" class="text-blue-action" /></p>
                    <p class="text-xs text-slate-muted">{{ resp.author }} · {{ i18n.relative(resp.created_at) }}</p>
                    <p class="mt-2 rounded-xl bg-ice-blue/60 p-3 text-sm">{{ resp.message }}</p>
                    <p class="mt-2 flex flex-wrap gap-3 text-xs font-medium text-navy-900">
                      @if (resp.hospital) { <span class="flex items-center gap-1"><mn-icon name="hospital" [size]="14" class="text-blue-action" />{{ 'urgent.assigned' | t: { name: resp.hospital } }}</span> }
                      @if (resp.eta_minutes) { <span class="flex items-center gap-1"><mn-icon name="clock" [size]="14" class="text-blue-action" />{{ 'urgent.eta' | t: { n: resp.eta_minutes } }}</span> }
                    </p>
                  </div>
                </article>
              }
            }
          </div>

          <div class="rounded-2xl bg-ice-blue p-4">
            <h3 class="mb-3 flex items-center gap-2 font-semibold"><mn-icon name="info" class="text-blue-action" />{{ 'urgent.alternatives' | t }}</h3>
            <ul class="space-y-3 text-sm">
              <li class="flex items-center gap-3"><mn-icon name="phone" [size]="18" class="text-navy-900" />
                <a [href]="'tel:' + hotline()" class="link font-semibold">{{ 'urgent.hotline' | t: { n: hotline() } }}</a></li>
              <li class="flex items-start gap-3"><mn-icon name="map-pin" [size]="18" class="mt-0.5 text-navy-900" />
                @if (nearest(); as h) { <span>{{ 'urgent.nearest' | t: { name: h.name, km: h.distance_km } }}</span> } @else { <span>{{ 'urgent.nearestUnknown' | t }}</span> }</li>
              <li class="flex items-center gap-3"><mn-icon name="car" [size]="18" class="text-navy-900" />
                <span>{{ 'urgent.transport' | t: { v: transportLabel() } }}</span></li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class UrgentPage {
  readonly requestId = input<string>();

  private api = inject(ApiService);
  private realtime = inject(RealtimeService);
  private router = inject(Router);
  private location = inject(Location);
  protected geo = inject(GeoService);
  protected i18n = inject(I18nService);

  readonly form = inject(FormBuilder).nonNullable.group({
    message: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    patient_name: ['', Validators.maxLength(120)],
    contact_phone: ['', Validators.pattern(/^[0-9+()\-\s]{6,20}$/)],
  });
  private messageValue = toSignal(this.form.controls.message.valueChanges, { initialValue: '' });
  readonly messageLength = computed(() => this.messageValue().length);

  readonly photo = signal<File | null>(null);
  readonly photoPreview = signal<string | null>(null);
  readonly photoError = signal(false);
  readonly dragging = signal(false);
  readonly sending = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');
  readonly notFound = signal(false);
  readonly request = signal<UrgentRequest | null>(null);
  readonly support = signal<SupportInfo | null>(null);
  readonly live = signal(false);
  readonly nearbyInfo = signal<SupportInfo['nearest_hospital']>(null);
  readonly hotline = signal('190');

  readonly messageInvalid = computed(() => this.submitted() && this.messageValue().trim().length < 5);
  readonly nearest = computed(() => this.support()?.nearest_hospital ?? this.nearbyInfo());
  readonly transportLabel = computed(() => {
    const h = this.nearest();
    if (!h) return '—';
    const amb = h.services.find((s) => s.key === 'ambulance');
    return this.i18n.t(amb && amb.status !== 'Unavailable' ? 'urgent.yes' : 'urgent.no');
  });
  readonly mapMarkers = computed<MapMarker[]>(() => {
    const h = this.request()?.assigned_hospital ?? this.nearest();
    return h ? [{ id: h.id, lat: h.latitude, lng: h.longitude, label: h.name, selected: true }] : [];
  });

  private unsubscribe: (() => void) | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.api.emergencyInfo().subscribe({ next: (i) => this.hotline.set(i.hotline), error: () => undefined });

    // Resume tracking when opening /urgent/:requestId (e.g. after a refresh).
    effect(() => {
      const id = this.requestId();
      if (!id || untracked(this.request)?.id === id) return;
      this.api.urgent(id).subscribe({
        next: (res) => this.track(res.data, res.support),
        error: () => this.notFound.set(true),
      });
    });

    // Show the nearest hospital as soon as the location is known.
    effect(() => {
      const p = this.geo.position();
      if (p) this.api.emergencyInfo(p.lat, p.lng).subscribe({ next: (i) => this.nearbyInfo.set(i.nearest_hospital), error: () => undefined });
    });

    inject(DestroyRef).onDestroy(() => this.stopTracking());
  }

  locate(): void {
    void this.geo.locate();
  }

  onFile(file: File | undefined): void {
    this.photoError.set(false);
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > MAX_PHOTO) {
      this.photoError.set(true);
      return;
    }
    this.photo.set(file);
    const reader = new FileReader();
    reader.onload = () => this.photoPreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    this.onFile(e.dataTransfer?.files?.[0]);
  }

  clearPhoto(): void {
    this.photo.set(null);
    this.photoPreview.set(null);
  }

  submit(): void {
    this.submitted.set(true);
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      document.getElementById('message')?.focus();
      return;
    }
    const v = this.form.getRawValue();
    const data = new FormData();
    data.append('message', v.message.trim());
    if (v.patient_name) data.append('patient_name', v.patient_name);
    if (v.contact_phone) data.append('contact_phone', v.contact_phone);
    const p = this.geo.position();
    if (p) {
      data.append('latitude', String(p.lat));
      data.append('longitude', String(p.lng));
    }
    const photo = this.photo();
    if (photo) data.append('photo', photo);

    this.sending.set(true);
    this.api.createUrgent(data).subscribe({
      next: (res) => {
        this.sending.set(false);
        this.track(res.data, res.support);
        // Keep the same component instance; just make the URL resumable after a refresh.
        this.location.replaceState(`/urgent/${res.data.id}`);
      },
      error: (err) => {
        this.sending.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  reset(): void {
    this.stopTracking();
    this.request.set(null);
    this.support.set(null);
    this.form.reset();
    this.submitted.set(false);
    this.clearPhoto();
    this.location.replaceState('/urgent');
  }

  back(): void {
    if (history.length > 1) this.location.back();
    else void this.router.navigateByUrl('/patient');
  }

  /** Follow the request in real time via Reverb, with polling as a safety net. */
  private track(r: UrgentRequest, support: SupportInfo): void {
    this.stopTracking();
    this.request.set(r);
    this.support.set(support);
    this.hotline.set(support.hotline);
    if (!this.form.controls.message.value) this.form.patchValue({ message: r.message });

    this.unsubscribe = this.realtime.listenPublic<{ request: UrgentRequest }>(`urgent.${r.id}`, 'urgent.updated', (payload) => this.request.set(payload.request));
    this.realtime.onStateChange((state) => this.live.set(state === 'connected'));
    this.live.set(this.realtime.state() === 'connected');

    this.poll = setInterval(() => {
      if (this.live() || this.request()?.status === 'closed') return;
      this.api.urgent(r.id).subscribe({ next: (res) => this.request.set(res.data), error: () => undefined });
    }, 10000);
  }

  private stopTracking(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.poll) clearInterval(this.poll);
    this.poll = null;
  }
}
