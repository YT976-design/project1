import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../core/auth.interceptor';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'mn-reset-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page flex flex-1 items-start justify-center py-12">
      <section class="card-glass w-full max-w-[420px] p-6 sm:p-8" aria-labelledby="reset-title">
        <h1 id="reset-title" class="text-2xl font-bold">{{ 'reset.title' | t }}</h1>
        @if (!token() || !email()) {
          <p class="alert-error mt-4" role="alert">{{ 'reset.invalidLink' | t }}</p>
          <a routerLink="/forgot-password" class="btn-primary mt-4 w-full">{{ 'forgot.submit' | t }}</a>
        } @else if (message()) {
          <p class="alert-success mt-4" role="status"><mn-icon name="check-circle" [size]="18" />{{ message() }}</p>
          <a routerLink="/login" class="btn-primary mt-4 w-full">{{ 'login.submit' | t }}</a>
        } @else {
          <p class="mt-1 text-sm text-slate-200">{{ email() }}</p>
          @if (error()) { <p class="alert-error mt-4" role="alert">{{ error() }}</p> }
          <form [formGroup]="form" class="mt-6 space-y-4" (ngSubmit)="submit()" novalidate>
            <div>
              <label for="new-password" class="label-dark">{{ 'login.password' | t }}</label>
              <input id="new-password" type="password" formControlName="password" class="input-dark" autocomplete="new-password" aria-describedby="rule" />
              <p id="rule" class="mt-1 text-xs text-slate-300">{{ 'register.passwordRule' | t }}</p>
            </div>
            <div>
              <label for="new-confirm" class="label-dark">{{ 'register.confirm' | t }}</label>
              <input id="new-confirm" type="password" formControlName="password_confirmation" class="input-dark" autocomplete="new-password" />
            </div>
            <button type="submit" class="btn-primary h-12 w-full" [disabled]="loading()">{{ 'reset.submit' | t }}</button>
          </form>
        }
      </section>
    </div>
  `,
})
export class ResetPasswordPage {
  readonly token = input<string>();
  readonly email = input<string>();
  private auth = inject(AuthService);
  readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', Validators.required],
  });
  readonly loading = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await this.auth.resetPassword({ token: this.token()!, email: this.email()!, ...this.form.getRawValue() });
      this.message.set(res.message);
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
