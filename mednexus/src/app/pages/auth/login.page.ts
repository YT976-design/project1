import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'mn-login-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page flex flex-1 items-start justify-center py-10 sm:py-16">
      <div class="w-full max-w-[400px]">
        <section class="card-glass bg-gradient-to-b from-navy-800/80 to-navy-900/60 p-6 sm:p-8" aria-labelledby="login-title">
          <h1 id="login-title" class="text-center text-3xl font-bold">{{ 'login.title' | t }}</h1>
          <p class="mt-2 flex items-center justify-center gap-2 text-xl font-semibold">
            <span class="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-navy-800 text-sky-brand"><mn-icon name="activity" [size]="20" /></span> MedNexus
          </p>

          @if (expired()) { <p class="alert-info mt-5" role="status"><mn-icon name="info" [size]="18" class="text-blue-action" />{{ 'login.expired' | t }}</p> }
          @if (error()) { <p class="alert-error mt-5" role="alert"><mn-icon name="alert" [size]="18" />{{ error() }}</p> }

          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4" novalidate>
            <div>
              <label for="email" class="label-dark">{{ 'login.email' | t }}</label>
              <div class="relative">
                <mn-icon name="mail" [size]="18" class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
                <input id="email" type="email" formControlName="email" autocomplete="username" class="input-dark ps-10" [placeholder]="'login.emailPlaceholder' | t"
                  [attr.aria-invalid]="showError('email')" aria-describedby="email-error" />
              </div>
              @if (showError('email')) { <p id="email-error" class="field-error"><mn-icon name="alert" [size]="14" />{{ 'login.emailRequired' | t }}</p> }
            </div>
            <div>
              <label for="password" class="label-dark">{{ 'login.password' | t }}</label>
              <div class="relative">
                <mn-icon name="lock" [size]="18" class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
                <input id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" class="input-dark ps-10 pe-12"
                  [placeholder]="'login.passwordPlaceholder' | t" [attr.aria-invalid]="showError('password')" aria-describedby="password-error" />
                <button type="button" class="icon-btn absolute end-0.5 top-1/2 -translate-y-1/2 text-slate-200 hover:!bg-white/10" (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="(showPassword() ? 'login.hidePassword' : 'login.showPassword') | t" [attr.aria-pressed]="showPassword()">
                  <mn-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="18" />
                </button>
              </div>
              @if (showError('password')) { <p id="password-error" class="field-error"><mn-icon name="alert" [size]="14" />{{ 'login.passwordRequired' | t }}</p> }
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
              <a routerLink="/forgot-password" class="link-dark inline-flex min-h-11 items-center">{{ 'login.forgot' | t }}</a>
              <a routerLink="/register" class="link-dark inline-flex min-h-11 items-center">{{ 'login.noAccount' | t }}</a>
            </div>
            <button type="submit" class="btn-primary h-12 w-full" [disabled]="loading()">
              @if (loading()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-navy-900 border-t-transparent" aria-hidden="true"></span> }
              {{ 'login.submit' | t }} <mn-icon name="arrow-right" [size]="18" class="rtl:rotate-180" />
            </button>
            <p class="flex items-center justify-center gap-2 text-xs text-slate-200"><mn-icon name="shield-check" [size]="16" />{{ 'login.secure' | t }}</p>
          </form>
        </section>

        <div class="mt-6 space-y-3 text-center">
          <div class="flex items-center gap-3 text-xs text-slate-200" role="separator">
            <span class="h-px flex-1 bg-white/15"></span>{{ 'login.patientDivider' | t }}<span class="h-px flex-1 bg-white/15"></span>
          </div>
          <a routerLink="/patient" class="btn-secondary h-12 w-full">
            <mn-icon name="user-round" [size]="18" /> {{ 'login.continuePatient' | t }} <mn-icon name="arrow-right" [size]="18" class="rtl:rotate-180" />
          </a>
          <p class="text-sm text-slate-200">{{ 'login.patientHint' | t }}</p>
          <p class="pt-4 text-xs text-slate-300">{{ 'login.demo' | t }}</p>
        </div>
      </div>
    </div>
  `,
})
export class LoginPage {
  readonly returnUrl = input<string>();
  readonly expired = input<string>();

  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  private submitted = signal(false);

  showError(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      const user = await this.auth.login(email, password);
      const target = this.returnUrl()?.startsWith('/' + user.role) ? this.returnUrl()! : this.auth.homeFor(user.role);
      await this.router.navigateByUrl(target);
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
