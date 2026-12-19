import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { I18nService, TranslatePipe, isoDate } from '../../core/i18n/i18n.service';
import { Appointment, Slot } from '../../core/models';
import { AvatarComponent } from '../../shared/avatar.component';
import { CalendarComponent } from '../../shared/calendar.component';
import { IconComponent } from '../../shared/icon.component';
import { SpinnerComponent } from '../../shared/spinner.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'mn-doctor-profile-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, AvatarComponent, CalendarComponent, StatusBadgeComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page space-y-6 py-8">
      <nav aria-label="Breadcrumb">
        <ol class="flex flex-wrap items-center gap-2 text-sm text-slate-200">
          <li><a routerLink="/patient/doctors" [queryParams]="{ specialty: doctor.value()?.specialty?.slug, date: selectedDate() }" class="inline-flex min-h-11 items-center gap-1 hover:text-white">
            <mn-icon name="arrow-left" [size]="16" class="rtl:rotate-180" />{{ 'profile.breadcrumb' | t }}</a></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" class="text-white">{{ doctor.value()?.name }}</li>
        </ol>
      </nav>

      @if (doctor.isLoading()) { <mn-spinner tone="text-slate-200" /> }
      @if (doctor.error()) { <p class="alert-error" role="alert">{{ 'profile.notFound' | t }}</p> }

      @if (doctor.value(); as d) {
        <div class="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <section class="card-light flex flex-col gap-6 p-6 sm:flex-row" aria-labelledby="doc-name">
            <mn-avatar [name]="d.name" [size]="160" [square]="true" />
            <div class="flex-1 space-y-3">
              <mn-status-badge [status]="hasAvailability() ? 'Available' : 'Unavailable'" />
              <div>
                <h1 id="doc-name" class="text-2xl font-bold text-navy-900 sm:text-3xl">{{ d.name }}</h1>
                <p class="font-semibold text-blue-action">{{ d.title }}</p>
              </div>
              <p class="flex flex-wrap items-center gap-3 text-sm text-navy-900">
                <span class="flex items-center gap-1"><mn-icon name="star" [size]="16" class="text-warning" />{{ 'profile.reviews' | t: { rating: d.rating, n: d.reviews_count } }}</span>
                @if (d.verified) { <span class="flex items-center gap-1 border-s border-slate-200 ps-3"><mn-icon name="badge-check" [size]="16" class="text-blue-action" />{{ 'profile.verified' | t }}</span> }
              </p>
              <ul class="space-y-2 text-sm text-navy-900">
                <li class="flex items-center gap-2"><mn-icon name="graduation" [size]="18" class="text-slate-muted" />{{ d.education }}</li>
                <li class="flex items-center gap-2"><mn-icon name="clock" [size]="18" class="text-slate-muted" />{{ 'profile.experience' | t: { n: d.experience_years } }}</li>
                <li class="flex items-center gap-2"><mn-icon name="map-pin" [size]="18" class="text-slate-muted" />{{ d.hospital?.name }}, {{ d.hospital?.district }}</li>
                <li class="flex items-center gap-2"><mn-icon name="languages" [size]="18" class="text-slate-muted" /><span class="sr-only">{{ 'profile.languages' | t }}:</span>{{ d.languages.join(', ') }}</li>
              </ul>
              <p class="border-t border-slate-100 pt-3 text-sm text-navy-900">{{ d.bio }}</p>
            </div>
          </section>

          <section class="card-light space-y-4 p-6" aria-labelledby="about-title">
            <h2 id="about-title" class="text-lg font-semibold">{{ 'profile.about' | t }}</h2>
            <ul class="grid grid-cols-3 gap-3 text-center text-xs font-medium text-navy-900">
              <li class="flex flex-col items-center gap-1 rounded-2xl bg-ice-blue p-3"><mn-icon name="heart" class="text-blue-action" />{{ 'profile.specialty' | t: { name: d.specialty?.name } }}</li>
              <li class="flex flex-col items-center gap-1 rounded-2xl bg-ice-blue p-3"><mn-icon name="calendar" class="text-blue-action" />{{ 'profile.yearsExperience' | t: { n: d.experience_years } }}</li>
              <li class="flex flex-col items-center gap-1 rounded-2xl bg-ice-blue p-3"><mn-icon name="users" class="text-blue-action" />{{ 'profile.patients' | t: { n: compact(d.patients_count) } }}</li>
            </ul>
            @if (d.quote) { <blockquote class="rounded-2xl bg-ice-blue p-4 text-sm italic text-navy-900">“{{ d.quote }}”</blockquote> }
            @if (d.reviews?.length) {
              <div>
                <h3 class="mb-2 text-sm font-semibold">{{ 'profile.recentReviews' | t }}</h3>
                <ul class="space-y-2">
                  @for (r of d.reviews; track r.id) {
                    <li class="rounded-xl border border-slate-100 p-3 text-sm">
                      <p class="flex items-center justify-between font-medium"><span>{{ r.author_name }}</span>
                        <span class="flex items-center gap-1 text-xs" [attr.aria-label]="r.rating + '/5'"><mn-icon name="star" [size]="14" class="text-warning" />{{ r.rating }}/5</span></p>
                      <p class="text-slate-muted">{{ r.comment }}</p>
                    </li>
                  }
                </ul>
              </div>
            }
          </section>
        </div>

        <section class="card-light p-6" aria-labelledby="book-title">
          <header class="mb-5 flex items-center gap-4">
            <span class="grid h-12 w-12 place-items-center rounded-xl bg-ice-blue text-blue-action"><mn-icon name="calendar-days" [size]="24" /></span>
            <div><h2 id="book-title" class="text-lg font-semibold">{{ 'profile.book' | t }}</h2><p class="text-sm text-slate-muted">{{ 'profile.bookHint' | t }}</p></div>
          </header>

          @if (booked(); as b) {
            <div class="alert-success" role="status" aria-live="assertive">
              <mn-icon name="check-circle" [size]="22" />
              <div>
                <p class="font-semibold">{{ 'profile.booked' | t }}</p>
                <p>{{ 'profile.bookedText' | t: { ref: b.reference, doctor: d.name, date: longDate(b.date), time: b.time } }}</p>
                <a routerLink="/patient" class="link mt-2 inline-flex min-h-11 items-center font-semibold">{{ 'nav.home' | t }}</a>
              </div>
            </div>
          } @else {
            <div class="grid gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
              <mn-calendar [month]="month()" [selected]="selectedDate()" [availability]="availability.value() ?? {}"
                (select)="pickDate($event)" (monthChange)="month.set($event)" />

              <div>
                <h3 class="mb-1 flex items-center gap-2 font-semibold"><mn-icon name="clock" class="text-blue-action" />{{ 'profile.slotsTitle' | t }}</h3>
                <p class="mb-3 text-sm text-slate-muted capitalize">{{ longDate(selectedDate()) }}</p>
                @if (slots.isLoading()) { <mn-spinner /> }
                @else {
                  <ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4" [attr.aria-label]="'profile.slotsTitle' | t">
                    @for (s of slots.value() ?? []; track s.id) {
                      <li>
                        <button type="button" class="slot flex w-full items-center justify-center gap-1" [class.slot-selected]="s.id === selectedSlot()?.id"
                          [disabled]="!s.available" (click)="selectSlot(s)" [attr.aria-pressed]="s.id === selectedSlot()?.id"
                          [attr.aria-label]="s.time + ' – ' + s.end_time + (s.available ? '' : ' (' + ('profile.slotTaken' | t) + ')')">
                          {{ s.time }} – {{ s.end_time }}
                          @if (s.id === selectedSlot()?.id) { <mn-icon name="check-circle" [size]="16" /> }
                        </button>
                      </li>
                    } @empty {
                      <li class="col-span-full alert-info"><mn-icon name="info" [size]="18" class="text-blue-action" />{{ 'profile.noSlots' | t }}</li>
                    }
                  </ul>
                }

                @if (error()) { <p class="alert-error mt-4" role="alert"><mn-icon name="alert" [size]="18" />{{ error() }}</p> }

                @if (!showForm()) {
                  <button type="button" class="btn-primary mt-5 h-12 w-full" (click)="openForm()" [attr.aria-describedby]="selectedSlot() ? null : 'slot-hint'">
                    <mn-icon name="calendar-plus" [size]="18" /> {{ 'profile.make' | t }}
                  </button>
                  @if (!selectedSlot() && formHint()) { <p id="slot-hint" class="field-error-light" role="alert">{{ 'profile.selectSlot' | t }}</p> }
                } @else {
                  <form [formGroup]="form" (ngSubmit)="confirm()" class="mt-5 grid gap-4 rounded-2xl border border-slate-100 p-4 sm:grid-cols-2" novalidate>
                    <h4 class="sm:col-span-2 font-semibold">{{ 'profile.yourDetails' | t }} — {{ longDate(selectedDate()) }}, {{ selectedSlot()?.time }}</h4>
                    <div>
                      <label for="pname" class="label-light">{{ 'profile.fullName' | t }} *</label>
                      <input id="pname" formControlName="patient_name" class="input-light" autocomplete="name" [attr.aria-invalid]="invalid('patient_name')" />
                    </div>
                    <div>
                      <label for="pphone" class="label-light">{{ 'profile.phone' | t }} *</label>
                      <input id="pphone" type="tel" formControlName="patient_phone" class="input-light" autocomplete="tel" placeholder="+216 …" [attr.aria-invalid]="invalid('patient_phone')" />
                    </div>
                    <div>
                      <label for="pemail" class="label-light">{{ 'profile.email' | t }}</label>
                      <input id="pemail" type="email" formControlName="patient_email" class="input-light" autocomplete="email" [attr.aria-invalid]="invalid('patient_email')" />
                    </div>
                    <div>
                      <label for="preason" class="label-light">{{ 'profile.reason' | t }}</label>
                      <input id="preason" formControlName="reason" class="input-light" maxlength="255" />
                    </div>
                    <div class="flex flex-wrap gap-3 sm:col-span-2">
                      <button type="submit" class="btn-action h-12 flex-1" [disabled]="saving()">
                        @if (saving()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true"></span> }
                        {{ 'profile.confirmBooking' | t }}
                      </button>
                      <button type="button" class="btn-outline h-12" (click)="showForm.set(false)">{{ 'common.cancel' | t }}</button>
                    </div>
                  </form>
                }
              </div>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class DoctorProfilePage {
  readonly id = input.required<string>();
  readonly date = input<string>();
  readonly slot = input<string>();

  private api = inject(ApiService);
  private i18n = inject(I18nService);
  private today = isoDate(new Date());

  readonly selectedDate = linkedSignal(() => (this.date() && this.date()! >= this.today ? this.date()! : this.today));
  readonly month = linkedSignal(() => this.selectedDate().slice(0, 7));
  readonly selectedSlot = signal<Slot | null>(null);
  readonly showForm = signal(false);
  readonly formHint = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly booked = signal<Appointment | null>(null);
  private submitted = signal(false);

  readonly doctor = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.doctor(params) });
  readonly availability = rxResource({ params: () => ({ id: Number(this.id()), month: this.month() }), stream: ({ params }) => this.api.availability(params.id, params.month) });
  readonly slots = rxResource({ params: () => ({ id: Number(this.id()), date: this.selectedDate() }), stream: ({ params }) => this.api.doctorSlots(params.id, params.date) });
  readonly hasAvailability = computed(() => Object.values(this.availability.value() ?? {}).some((n) => n > 0));

  readonly form = inject(FormBuilder).nonNullable.group({
    patient_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    patient_phone: ['', [Validators.required, Validators.pattern(/^[0-9+()\-\s]{6,20}$/)]],
    patient_email: ['', Validators.email],
    reason: [''],
  });

  constructor() {
    // Pre-select the slot chosen on the list page (?slot=ID).
    effect(() => {
      const list = this.slots.value();
      const wanted = Number(untracked(this.slot) ?? 0);
      if (list && wanted && !untracked(this.selectedSlot)) {
        const s = list.find((x) => x.id === wanted && x.available);
        if (s) this.selectedSlot.set(s);
      }
    });
  }

  pickDate(date: string): void {
    this.selectedDate.set(date);
    this.selectedSlot.set(null);
    this.showForm.set(false);
    this.error.set('');
  }

  selectSlot(s: Slot): void {
    this.selectedSlot.set(s);
    this.error.set('');
    this.formHint.set(false);
  }

  openForm(): void {
    if (!this.selectedSlot()) {
      this.formHint.set(true);
      return;
    }
    this.showForm.set(true);
    setTimeout(() => document.getElementById('pname')?.focus(), 0);
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  confirm(): void {
    this.submitted.set(true);
    const slot = this.selectedSlot();
    if (!slot || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    this.api.book({ slot_id: slot.id, doctor_id: Number(this.id()), ...v, patient_email: v.patient_email || undefined, reason: v.reason || undefined }).subscribe({
      next: (a) => {
        this.booked.set(a);
        this.saving.set(false);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.error.set(this.i18n.t('profile.taken'));
          this.selectedSlot.set(null);
          this.showForm.set(false);
          this.slots.reload();
          this.availability.reload();
        } else {
          this.error.set(apiErrorMessage(err));
        }
      },
    });
  }

  longDate(date: string): string {
    return this.i18n.formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  compact(n: number): string {
    return new Intl.NumberFormat(this.i18n.locale(), { notation: 'compact' }).format(n) + '+';
  }
}
