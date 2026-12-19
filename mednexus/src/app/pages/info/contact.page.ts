import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'mn-contact-page',
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page py-10">
      <h1 class="text-3xl font-bold">{{ 'contact.title' | t }}</h1>
      <p class="mt-1 text-slate-200">{{ 'contact.subtitle' | t }}</p>
      <p class="alert-error mt-6 max-w-3xl" role="note"><mn-icon name="siren" [size]="18" />{{ 'contact.emergency' | t: { n: '190' } }}</p>
      <div class="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <form [formGroup]="form" (ngSubmit)="send()" class="card-light grid gap-4 p-6 sm:grid-cols-2" novalidate>
          <label><span class="label-light">{{ 'contact.name' | t }}</span><input formControlName="name" class="input-light" autocomplete="name" /></label>
          <label><span class="label-light">{{ 'contact.email' | t }}</span><input type="email" formControlName="email" class="input-light" autocomplete="email" /></label>
          <label class="sm:col-span-2"><span class="label-light">{{ 'contact.message' | t }}</span><textarea formControlName="message" rows="5" class="input-light" maxlength="2000"></textarea></label>
          <button type="submit" class="btn-action sm:col-span-2" [disabled]="form.invalid"><mn-icon name="mail" [size]="18" />{{ 'contact.send' | t }}</button>
        </form>
        <ul class="card-glass space-y-4 p-6 text-sm">
          <li class="flex items-center gap-3"><mn-icon name="phone" class="text-sky-brand" /><span><span class="block text-slate-200">{{ 'contact.phone' | t }}</span><a href="tel:+21671000000" class="link-dark font-semibold">+216 71 000 000</a></span></li>
          <li class="flex items-center gap-3"><mn-icon name="mail" class="text-sky-brand" /><span><span class="block text-slate-200">{{ 'contact.mail' | t }}</span><a href="mailto:contact@mednexus.test" class="link-dark font-semibold">contact&#64;mednexus.test</a></span></li>
          <li class="flex items-center gap-3"><mn-icon name="map-pin" class="text-sky-brand" /><span><span class="block text-slate-200">{{ 'contact.address' | t }}</span>24 Willow Street, Riverside, Tunis</span></li>
        </ul>
      </div>
    </div>
  `,
})
export class ContactPage {
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  /** No backend mailbox in this project: hand the message to the user's mail client. */
  send(): void {
    const { name, email, message } = this.form.getRawValue();
    const body = encodeURIComponent(`${message}\n\n— ${name} <${email}>`);
    window.location.href = `mailto:contact@mednexus.test?subject=${encodeURIComponent('MedNexus contact')}&body=${body}`;
  }
}
