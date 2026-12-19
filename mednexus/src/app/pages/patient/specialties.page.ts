import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';
import { SpinnerComponent } from '../../shared/spinner.component';

@Component({
  selector: 'mn-specialties-page',
  imports: [RouterLink, IconComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page py-8">
      <a routerLink="/patient" class="link-dark inline-flex min-h-11 items-center gap-1 text-sm"><mn-icon name="arrow-left" [size]="16" class="rtl:rotate-180" />{{ 'doctors.findCare' | t }}</a>
      <h1 class="mt-2 text-3xl font-bold">{{ 'specialties.title' | t }}</h1>
      <p class="mt-1 text-slate-200">{{ 'specialties.subtitle' | t }}</p>
      @if (specialties.isLoading()) { <mn-spinner tone="text-slate-200" /> }
      <ul class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        @for (s of specialties.value() ?? []; track s.id) {
          <li>
            <a [routerLink]="['/patient/doctors']" [queryParams]="{ specialty: s.slug }" class="card-light flex min-h-[88px] items-center gap-4 p-4 hover:ring-2 hover:ring-sky-brand">
              <span class="grid h-12 w-12 place-items-center rounded-xl bg-ice-blue text-blue-action"><mn-icon [name]="s.icon ?? 'stethoscope'" [size]="24" /></span>
              <span class="flex-1">
                <span class="block font-semibold">{{ s.practitioner }}</span>
                <span class="block text-sm text-slate-muted">{{ s.tagline }} · {{ 'specialties.doctors' | t: { n: s.doctors_count ?? 0 } }}</span>
              </span>
              <mn-icon name="chevron-right" class="text-blue-action rtl:rotate-180" />
            </a>
          </li>
        }
      </ul>
    </div>
  `,
})
export class SpecialtiesPage {
  private api = inject(ApiService);
  readonly specialties = rxResource({ stream: () => this.api.specialties() });
}
