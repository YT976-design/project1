import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { AuthService } from '../../core/auth.service';
import { I18nService, TranslatePipe, isoDate, parseLocal } from '../../core/i18n/i18n.service';
import { Appointment } from '../../core/models';
import { RealtimeService } from '../../core/realtime.service';
import { AiChatComponent } from '../../shared/ai-chat.component';
import { ArticlesFeedComponent } from '../../shared/articles-feed.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { IconComponent } from '../../shared/icon.component';
import { SpinnerComponent } from '../../shared/spinner.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'mn-doctor-dashboard',
  imports: [ReactiveFormsModule, AiChatComponent, ArticlesFeedComponent, AvatarComponent, IconComponent, SpinnerComponent, StatusBadgeComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page space-y-6 py-8">
      <h1 class="text-2xl font-bold">{{ 'dash.hello' | t: { name: auth.user()?.name } }}</h1>
      @if (toast()) { <p class="alert-success" role="status" aria-live="polite"><mn-icon name="bell" [size]="18" />{{ toast() }}</p> }

      <div class="grid gap-6 lg:grid-cols-[7fr_5fr]">
        <mn-ai-chat />
        <mn-articles-feed [limit]="3" />
      </div>

      <div class="grid gap-6 lg:grid-cols-[7fr_5fr]">
        <!-- Patients for Today -->
        <section class="card-light p-5" aria-labelledby="today-title">
          <header class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="today-title" class="flex items-center gap-3 text-xl font-semibold"><mn-icon name="users" [size]="26" class="text-blue-action" />
              {{ isToday() ? ('dash.patientsToday' | t) : ('dash.scheduleFor' | t: { date: dayLabel() }) }}</h2>
            <button type="button" class="link inline-flex min-h-11 items-center gap-1 font-semibold" (click)="showSchedule.set(!showSchedule())" [attr.aria-expanded]="showSchedule()" aria-controls="day-nav">
              {{ 'dash.viewSchedule' | t }} <mn-icon name="arrow-right" [size]="16" class="rtl:rotate-180" />
            </button>
          </header>
          @if (showSchedule()) {
            <div id="day-nav" class="mb-4 flex items-center gap-2 rounded-xl bg-ice-blue p-2">
              <button type="button" class="icon-btn text-blue-action" (click)="shiftDay(-1)" [attr.aria-label]="'common.previous' | t"><mn-icon name="chevron-left" class="rtl:rotate-180" /></button>
              <label class="flex-1"><span class="sr-only">{{ 'dash.date' | t }}</span>
                <input type="date" class="input-light !h-11" [value]="day()" (change)="day.set($any($event.target).value || today)" /></label>
              <button type="button" class="icon-btn text-blue-action" (click)="shiftDay(1)" [attr.aria-label]="'common.next' | t"><mn-icon name="chevron-right" class="rtl:rotate-180" /></button>
              <button type="button" class="btn-outline !min-h-11" (click)="day.set(today)">{{ 'common.today' | t }}</button>
            </div>
          }
          @if (appointments.isLoading()) { <mn-spinner /> }
          <ul class="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
            @for (a of appointments.value() ?? []; track a.id) {
              <li class="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap" [class.bg-ice-blue]="historyPatient() === a.patient_id">
                <mn-avatar [name]="a.patient_name" [size]="48" />
                <div class="min-w-0 flex-1">
                  <p class="truncate font-semibold">{{ a.patient_name }}</p>
                  <p class="truncate text-sm text-slate-muted">{{ a.reason }}</p>
                </div>
                <p class="flex items-center gap-1.5 text-sm font-medium"><mn-icon name="clock" [size]="16" class="text-slate-muted" /><time [attr.datetime]="a.starts_at">{{ a.time }}</time></p>
                <mn-status-badge [status]="a.status" />
                @if (a.status === 'Pending') {
                  <button type="button" class="btn-outline !min-h-11 !px-3 text-xs" (click)="setStatus(a, 'Confirmed')">{{ 'dash.confirm' | t }}</button>
                }
                <button type="button" class="icon-btn text-blue-action" (click)="openHistory(a)" [attr.aria-label]="'dash.openPatient' | t: { name: a.patient_name }">
                  <mn-icon name="chevron-right" class="rtl:rotate-180" />
                </button>
              </li>
            } @empty {
              @if (!appointments.isLoading()) { <li class="p-6 text-center text-sm text-slate-muted">{{ 'dash.noPatients' | t }}</li> }
            }
          </ul>
        </section>

        <div class="space-y-4">
          <!-- Patient Medical History -->
          <section class="card-light" aria-labelledby="history-title">
            <h2 id="history-title">
              <button type="button" class="flex w-full items-center gap-4 p-5 text-start" (click)="historyOpen.set(!historyOpen())" [attr.aria-expanded]="historyOpen()" aria-controls="history-panel">
                <span class="grid h-12 w-12 place-items-center rounded-xl bg-ice-blue text-blue-action"><mn-icon name="file-heart" [size]="26" /></span>
                <span class="flex-1"><span class="block text-lg font-semibold">{{ 'dash.history' | t }}</span><span class="block text-sm font-normal text-slate-muted">{{ 'dash.historyHint' | t }}</span></span>
                <mn-icon name="chevron-down" class="text-blue-action transition-transform" [class.rotate-180]="historyOpen()" />
              </button>
            </h2>
            @if (historyOpen()) {
              <div id="history-panel" class="space-y-4 border-t border-slate-100 p-5">
                <label class="block"><span class="label-light">{{ 'dash.patient' | t }}</span>
                  <select class="input-light" [value]="historyPatient() ?? ''" (change)="historyPatient.set(+$any($event.target).value || null)">
                    <option value="">{{ 'dash.historyPick' | t }}</option>
                    @for (p of patients.value() ?? []; track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                  </select>
                </label>
                @if (history.isLoading()) { <mn-spinner /> }
                @if (history.value(); as h) {
                  <div class="flex items-center gap-3 rounded-2xl bg-ice-blue p-3">
                    <mn-avatar [name]="h.patient.name" [size]="44" />
                    <div class="text-sm">
                      <p class="font-semibold">{{ h.patient.name }}</p>
                      <p class="text-slate-muted">
                        @if (h.patient.age) { {{ 'dash.age' | t: { n: h.patient.age } }} · }
                        @if (h.patient.blood_type) { {{ 'dash.bloodType' | t: { t: h.patient.blood_type } }} }
                      </p>
                      @if (h.patient.allergies) { <p class="text-[#A5212A]">{{ 'dash.allergies' | t: { a: h.patient.allergies } }}</p> }
                    </div>
                  </div>
                  <div>
                    <h3 class="mb-2 text-sm font-semibold">{{ 'dash.records' | t }}</h3>
                    <ol class="space-y-2 border-s-2 border-ice-blue ps-4">
                      @for (r of h.records; track r.id) {
                        <li class="relative text-sm">
                          <span class="absolute -start-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-blue-action" aria-hidden="true"></span>
                          <p class="font-semibold">{{ r.diagnosis }} <time class="font-normal text-slate-muted" [attr.datetime]="r.date">· {{ shortDate(r.date) }}</time></p>
                          @if (r.details) { <p class="text-slate-muted">{{ r.details }}</p> }
                          @if (r.prescription) { <p><span class="font-medium">{{ 'dash.prescription' | t }}:</span> {{ r.prescription }}</p> }
                        </li>
                      } @empty { <li class="text-sm text-slate-muted">{{ 'dash.historyEmpty' | t }}</li> }
                    </ol>
                  </div>
                  <details class="rounded-2xl border border-slate-100 p-3">
                    <summary class="min-h-11 content-center font-semibold text-blue-action">{{ 'dash.visits' | t }} ({{ h.visits.length }})</summary>
                    <ul class="mt-2 space-y-1 text-sm">
                      @for (v of h.visits; track v.id) {
                        <li class="flex items-center justify-between gap-2"><span>{{ shortDate(v.date) }} {{ v.time }} — {{ v.reason }}</span><mn-status-badge [status]="v.status" /></li>
                      }
                    </ul>
                  </details>
                  <form [formGroup]="recordForm" (ngSubmit)="addRecord(h.patient.id)" class="space-y-2 rounded-2xl border border-slate-100 p-3">
                    <h3 class="text-sm font-semibold">{{ 'dash.addRecord' | t }}</h3>
                    <label class="block"><span class="sr-only">{{ 'dash.diagnosis' | t }}</span><input formControlName="diagnosis" class="input-light" [placeholder]="'dash.diagnosis' | t" /></label>
                    <label class="block"><span class="sr-only">{{ 'dash.details' | t }}</span><textarea formControlName="details" rows="2" class="input-light" [placeholder]="'dash.details' | t"></textarea></label>
                    <button type="submit" class="btn-action w-full" [disabled]="recordForm.invalid || savingRecord()">{{ 'common.save' | t }}</button>
                    @if (recordMsg()) { <p class="text-sm text-[#0F6B45]" role="status">{{ recordMsg() }}</p> }
                  </form>
                }
              </div>
            }
          </section>

          <!-- Follow-up -->
          <section class="card-light" aria-labelledby="followup-title">
            <h2 id="followup-title">
              <button type="button" class="flex w-full items-center gap-4 p-5 text-start" (click)="followOpen.set(!followOpen())" [attr.aria-expanded]="followOpen()" aria-controls="followup-panel">
                <span class="grid h-12 w-12 place-items-center rounded-xl bg-ice-blue text-blue-action"><mn-icon name="calendar-plus" [size]="26" /></span>
                <span class="flex-1"><span class="block text-lg font-semibold">{{ 'dash.followUp' | t }}</span><span class="block text-sm font-normal text-slate-muted">{{ 'dash.followUpHint' | t }}</span></span>
                <mn-icon name="chevron-down" class="text-blue-action transition-transform" [class.rotate-180]="followOpen()" />
              </button>
            </h2>
            @if (followOpen()) {
              <form id="followup-panel" [formGroup]="followForm" (ngSubmit)="bookFollowUp()" class="grid gap-3 border-t border-slate-100 p-5 sm:grid-cols-2">
                <label class="sm:col-span-2"><span class="label-light">{{ 'dash.patient' | t }}</span>
                  <select formControlName="patient_id" class="input-light">
                    <option [ngValue]="null">{{ 'dash.historyPick' | t }}</option>
                    @for (p of patients.value() ?? []; track p.id) { <option [ngValue]="p.id">{{ p.name }}</option> }
                  </select>
                </label>
                <label><span class="label-light">{{ 'dash.date' | t }}</span>
                  <input type="date" formControlName="date" class="input-light" [min]="today" (change)="followDate.set(followForm.controls.date.value)" /></label>
                <label><span class="label-light">{{ 'dash.slot' | t }}</span>
                  <select formControlName="slot_id" class="input-light">
                    <option [ngValue]="null">{{ freeSlots.isLoading() ? ('common.loading' | t) : freeSlots.value()?.length ? '—' : ('dash.noFreeSlots' | t) }}</option>
                    @for (s of freeSlots.value() ?? []; track s.id) { <option [ngValue]="s.id">{{ s.time }} – {{ s.end_time }}</option> }
                  </select>
                </label>
                <label class="sm:col-span-2"><span class="label-light">{{ 'dash.reason' | t }}</span>
                  <input formControlName="reason" class="input-light" maxlength="255" /></label>
                @if (followError()) { <p class="alert-error sm:col-span-2" role="alert">{{ followError() }}</p> }
                @if (followDone()) { <p class="alert-success sm:col-span-2" role="status"><mn-icon name="check-circle" [size]="18" />{{ followDone() }}</p> }
                <button type="submit" class="btn-action sm:col-span-2" [disabled]="followForm.invalid || bookingFollow()">{{ 'dash.book' | t }}</button>
              </form>
            }
          </section>
        </div>
      </div>
    </div>
  `,
})
export class DoctorDashboardPage {
  protected auth = inject(AuthService);
  private api = inject(ApiService);
  private i18n = inject(I18nService);
  private realtime = inject(RealtimeService);
  private fb = inject(FormBuilder);

  readonly today = isoDate(new Date());
  readonly day = signal(this.today);
  readonly isToday = computed(() => this.day() === this.today);
  readonly dayLabel = computed(() => this.i18n.formatDate(this.day(), { weekday: 'long', day: 'numeric', month: 'long' }));
  readonly showSchedule = signal(false);
  readonly toast = signal('');

  readonly appointments = rxResource({ params: () => this.day(), stream: ({ params }) => this.api.myAppointments(params) });
  readonly patients = rxResource({ stream: () => this.api.myPatients() });

  // history
  readonly historyOpen = signal(false);
  readonly historyPatient = signal<number | null>(null);
  readonly history = rxResource({ params: () => this.historyPatient(), stream: ({ params }) => (params ? this.api.patientHistory(params) : of(undefined)) });
  readonly recordForm = this.fb.nonNullable.group({ diagnosis: ['', [Validators.required, Validators.maxLength(255)]], details: [''] });
  readonly savingRecord = signal(false);
  readonly recordMsg = signal('');

  // follow-up
  readonly followOpen = signal(false);
  readonly followForm = this.fb.group({
    patient_id: this.fb.control<number | null>(null, Validators.required),
    date: this.fb.nonNullable.control(this.addDays(this.today, 14)),
    slot_id: this.fb.control<number | null>(null, Validators.required),
    reason: this.fb.nonNullable.control('Follow-up'),
  });
  readonly followDate = linkedSignal(() => this.followForm.controls.date.value);
  readonly freeSlots = rxResource({ params: () => this.followDate(), stream: ({ params }) => this.api.mySlots(params) });
  readonly bookingFollow = signal(false);
  readonly followError = signal('');
  readonly followDone = signal('');

  constructor() {
    // Live: new bookings appear in "Patients for Today" without reloading.
    effect((onCleanup) => {
      const doctorId = this.auth.user()?.doctor_id;
      if (!doctorId) return;
      const stop = this.realtime.listenPrivate<{ appointment: Appointment }>(`doctor.${doctorId}`, {
        'appointment.booked': ({ appointment }) => {
          if (appointment.date === this.day()) this.appointments.reload();
          this.patients.reload();
          this.toast.set(this.i18n.t('dash.newAppointment', { name: appointment.patient_name, time: `${this.shortDate(appointment.date)} ${appointment.time}` }));
          setTimeout(() => this.toast.set(''), 6000);
        },
      });
      onCleanup(stop);
    });
    this.followForm.controls.date.valueChanges.subscribe(() => this.followForm.controls.slot_id.setValue(null));
    inject(DestroyRef).onDestroy(() => this.toast.set(''));
  }

  shiftDay(delta: number): void {
    this.day.set(this.addDays(this.day(), delta));
  }

  openHistory(a: Appointment): void {
    this.historyOpen.set(true);
    this.historyPatient.set(a.patient_id);
    this.followForm.controls.patient_id.setValue(a.patient_id);
    setTimeout(() => document.getElementById('history-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  setStatus(a: Appointment, status: string): void {
    this.api.updateAppointment(a.id, { status }).subscribe({ next: () => this.appointments.reload() });
  }

  addRecord(patientId: number): void {
    if (this.recordForm.invalid) return;
    this.savingRecord.set(true);
    this.api.addRecord(patientId, this.recordForm.getRawValue()).subscribe({
      next: () => {
        this.savingRecord.set(false);
        this.recordForm.reset();
        this.recordMsg.set(this.i18n.t('dash.recordSaved'));
        this.history.reload();
      },
      error: (e) => {
        this.savingRecord.set(false);
        this.recordMsg.set(apiErrorMessage(e));
      },
    });
  }

  bookFollowUp(): void {
    const v = this.followForm.getRawValue();
    if (!v.patient_id || !v.slot_id) return;
    this.bookingFollow.set(true);
    this.followError.set('');
    this.followDone.set('');
    this.api.followUp({ patient_id: v.patient_id, slot_id: v.slot_id, reason: v.reason }).subscribe({
      next: (a) => {
        this.bookingFollow.set(false);
        this.followDone.set(this.i18n.t('dash.booked', { name: a.patient_name, date: this.shortDate(a.date), time: a.time }));
        this.followForm.controls.slot_id.setValue(null);
        this.freeSlots.reload();
        if (a.date === this.day()) this.appointments.reload();
      },
      error: (e) => {
        this.bookingFollow.set(false);
        this.followError.set(apiErrorMessage(e));
        this.freeSlots.reload();
      },
    });
  }

  shortDate(date: string): string {
    return this.i18n.formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  private addDays(date: string, n: number): string {
    const d = parseLocal(date);
    return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
  }
}
