import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'mn-not-found-page',
  imports: [RouterLink, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page flex flex-1 flex-col items-center justify-center py-20 text-center">
      <mn-icon name="map" [size]="48" class="text-sky-brand" />
      <h1 class="mt-4 text-3xl font-bold">{{ 'notFound.title' | t }}</h1>
      <p class="mt-2 text-slate-200">{{ 'notFound.text' | t }}</p>
      <a routerLink="/" class="btn-primary mt-6">{{ 'notFound.home' | t }}</a>
    </div>
  `,
})
export class NotFoundPage {}
