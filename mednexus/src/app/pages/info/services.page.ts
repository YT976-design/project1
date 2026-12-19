import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'mn-services-page',
  imports: [RouterLink, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page py-10">
      <h1 class="text-3xl font-bold">{{ 'services.title' | t }}</h1>
      <p class="mt-1 text-slate-200">{{ 'services.subtitle' | t }}</p>
      <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (s of services; track s.title) {
          <li>
            <a [routerLink]="s.link" class="card-light flex h-full flex-col gap-3 p-6 hover:ring-2 hover:ring-sky-brand">
              <span class="grid h-12 w-12 place-items-center rounded-xl" [class]="s.urgent ? 'bg-[#FDECEC] text-urgent' : 'bg-ice-blue text-blue-action'"><mn-icon [name]="s.icon" [size]="26" /></span>
              <h2 class="text-lg font-semibold">{{ s.title | t }}</h2>
              <p class="text-sm text-slate-muted">{{ s.text | t }}</p>
              <span class="link mt-auto inline-flex items-center gap-1 text-sm font-semibold"><mn-icon name="arrow-right" [size]="16" class="rtl:rotate-180" /></span>
            </a>
          </li>
        }
      </ul>
    </div>
  `,
})
export class ServicesPage {
  readonly services = [
    { icon: 'search', title: 'services.find' as const, text: 'services.findText' as const, link: '/patient', urgent: false },
    { icon: 'calendar-plus', title: 'services.book' as const, text: 'services.bookText' as const, link: '/patient/specialties', urgent: false },
    { icon: 'siren', title: 'services.urgent' as const, text: 'services.urgentText' as const, link: '/urgent', urgent: true },
    { icon: 'hospital', title: 'services.hospitals' as const, text: 'services.hospitalsText' as const, link: '/location', urgent: false },
    { icon: 'stethoscope', title: 'services.pros' as const, text: 'services.prosText' as const, link: '/login', urgent: false },
  ];
}
