import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'mn-forgot-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page flex flex-1 items-start justify-center py-12">
      <section class="card-glass w-full max-w-[420px] p-6 sm:p-8" aria-labelledby="forgot-title">
        <span class="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-sky-brand/15 text-sky-brand"><mn-icon name="lock" /></span>
        <h1 id="forgot-title" class="text-2xl font-bold">{{ 'forgot.title' | t }}</h1>
        @if (message()) {
          <div class="alert-success mt-4" role="status"><mn-icon name="check-circle" [size]="18" /><div><strong class="block">{{ 'forgot.sent' | t }}</strong>{{ message() }}</div></div>
        } @else {
          <p class="mt-1 text-sm text-slate-200">{{ 'forgot.subtitle' | t }}</p>
          @if (error()) { <p class="alert-error mt-4" role="alert">{{ error() }}</p> }
          <form class="mt-6 space-y-4" (ngSubmit)="submit()" novalidate>
            <div>
              <label for="forgot-email" class="label-dark">{{ 'login.email' | t }}</label>
              <div class="relative">
                <mn-icon name="mail" [size]="18" class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
                <input id="forgot-email" type="email" [formControl]="email" class="input-dark ps-10" autocomplete="email" [placeholder]="'login.emailPlaceholder' | t" />
              </div>
              @if (email.invalid && email.touched) { <p class="field-error">{{ 'login.emailRequired' | t }}</p> }
            </div>
            <button type="submit" class="btn-primary h-12 w-full" [disabled]="loading()">{{ 'forgot.submit' | t }}</button>
          </form>
        }
        <a routerLink="/login" class="link-dark mt-4 inline-flex min-h-11 items-center gap-1 text-sm"><mn-icon name="arrow-left" [size]="16" class="rtl:rotate-180" />{{ 'forgot.backToLogin' | t }}</a>
      </section>
    </div>
  `,
})
export class ForgotPasswordPage {
  private auth = inject(AuthService);
  readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
  readonly loading = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  async submit(): Promise<void> {
    this.email.markAsTouched();
    if (this.email.invalid) return;
    this.loading.set(true);
    this.error.set('');
    try {
      this.message.set((await this.auth.forgotPassword(this.email.value)).message);
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
