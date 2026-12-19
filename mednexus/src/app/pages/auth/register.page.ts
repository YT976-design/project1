import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { apiErrorMessage, apiFieldErrors } from '../../core/auth.interceptor';
import { AuthService } from '../../core/auth.service';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('password_confirmation')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'mn-register-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page flex flex-1 items-start justify-center py-10">
      <section class="card-glass w-full max-w-[560px] p-6 sm:p-8" aria-labelledby="reg-title">
        @if (done()) {
          <div class="text-center" role="status">
            <span class="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-success/20 text-success"><mn-icon name="check-circle" [size]="32" /></span>
            <h1 id="reg-title" class="text-2xl font-bold">{{ 'register.success' | t }}</h1>
            <p class="mt-2 text-slate-200">{{ 'register.successText' | t }}</p>
            <a routerLink="/login" class="btn-primary mt-6">{{ 'forgot.backToLogin' | t }}</a>
          </div>
        } @else {
          <h1 id="reg-title" class="text-2xl font-bold">{{ 'register.title' | t }}</h1>
          <p class="mt-1 text-sm text-slate-200">{{ 'register.subtitle' | t }}</p>
          @if (error()) { <p class="alert-error mt-4" role="alert"><mn-icon name="alert" [size]="18" />{{ error() }}</p> }

          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 grid gap-4 sm:grid-cols-2" novalidate>
            <fieldset class="sm:col-span-2">
              <legend class="label-dark">{{ 'register.role' | t }}</legend>
              <div class="grid grid-cols-2 gap-3">
                @for (r of roles; track r.value) {
                  <label class="flex min-h-12 items-center gap-3 rounded-xl border px-4 text-sm"
                    [class]="form.controls.role.value === r.value ? 'border-sky-brand bg-sky-brand/15' : 'border-white/20 hover:bg-white/5'">
                    <input type="radio" formControlName="role" [value]="r.value" class="accent-sky-500" />
                    <mn-icon [name]="r.icon" [size]="18" /> {{ r.label | t }}
                  </label>
                }
              </div>
            </fieldset>
            <div>
              <label for="first_name" class="label-dark">{{ 'register.firstName' | t }}</label>
              <input id="first_name" formControlName="first_name" class="input-dark" autocomplete="given-name" />
            </div>
            <div>
              <label for="last_name" class="label-dark">{{ 'register.lastName' | t }}</label>
              <input id="last_name" formControlName="last_name" class="input-dark" autocomplete="family-name" />
            </div>
            <div class="sm:col-span-2">
              <label for="reg-email" class="label-dark">{{ 'login.email' | t }}</label>
              <input id="reg-email" type="email" formControlName="email" class="input-dark" autocomplete="email" [attr.aria-invalid]="!!fieldErrors()['email']" aria-describedby="reg-email-err" />
              @if (fieldErrors()['email']) { <p id="reg-email-err" class="field-error">{{ fieldErrors()['email'] }}</p> }
            </div>
            <div>
              <label for="hospital" class="label-dark">{{ 'register.hospital' | t }} <span class="text-slate-300">({{ 'common.optional' | t }})</span></label>
              <select id="hospital" formControlName="hospital_id" class="input-dark">
                <option [ngValue]="null">{{ 'register.hospitalNone' | t }}</option>
                @for (h of hospitals.value() ?? []; track h.id) { <option [ngValue]="h.id">{{ h.name }}</option> }
              </select>
            </div>
            <div>
              <label for="phone" class="label-dark">{{ 'register.phone' | t }} <span class="text-slate-300">({{ 'common.optional' | t }})</span></label>
              <input id="phone" type="tel" formControlName="phone" class="input-dark" autocomplete="tel" />
            </div>
            <div>
              <label for="reg-password" class="label-dark">{{ 'login.password' | t }}</label>
              <input id="reg-password" type="password" formControlName="password" class="input-dark" autocomplete="new-password" aria-describedby="pw-rule" />
              <p id="pw-rule" class="mt-1 text-xs text-slate-300">{{ 'register.passwordRule' | t }}</p>
            </div>
            <div>
              <label for="reg-confirm" class="label-dark">{{ 'register.confirm' | t }}</label>
              <input id="reg-confirm" type="password" formControlName="password_confirmation" class="input-dark" autocomplete="new-password" aria-describedby="pw-mismatch" />
              @if (form.hasError('mismatch') && form.controls.password_confirmation.touched) {
                <p id="pw-mismatch" class="field-error"><mn-icon name="alert" [size]="14" />{{ 'register.mismatch' | t }}</p>
              }
            </div>
            <div class="sm:col-span-2 space-y-3">
              <button type="submit" class="btn-primary h-12 w-full" [disabled]="loading()">{{ 'register.submit' | t }} <mn-icon name="arrow-right" [size]="18" class="rtl:rotate-180" /></button>
              <a routerLink="/login" class="link-dark flex min-h-11 items-center justify-center text-sm">{{ 'register.haveAccount' | t }}</a>
            </div>
          </form>
        }
      </section>
    </div>
  `,
})
export class RegisterPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private i18n = inject(I18nService);

  readonly roles = [
    { value: 'doctor', label: 'role.doctor' as const, icon: 'stethoscope' },
    { value: 'staff', label: 'role.staff' as const, icon: 'users' },
  ];
  readonly hospitals = rxResource({ stream: () => this.api.hospitals({ limit: 50 }) });
  readonly form = this.fb.group(
    {
      role: this.fb.nonNullable.control('doctor', Validators.required),
      first_name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
      last_name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
      email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
      hospital_id: this.fb.control<number | null>(null),
      phone: this.fb.nonNullable.control(''),
      password: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]),
      password_confirmation: this.fb.nonNullable.control('', Validators.required),
    },
    { validators: matchPasswords },
  );
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly error = signal('');
  readonly fieldErrors = signal<Record<string, string>>({});

  async submit(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t(this.form.hasError('mismatch') ? 'register.mismatch' : 'register.incomplete'));
      return;
    }
    this.loading.set(true);
    try {
      await this.auth.register(this.form.getRawValue());
      this.done.set(true);
    } catch (err) {
      this.fieldErrors.set(apiFieldErrors(err));
      this.error.set(apiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
