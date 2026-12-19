import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n/i18n.service';
import { IconComponent } from './icon.component';
import { SpinnerComponent } from './spinner.component';

export const ARTICLE_THEMES: Record<string, { icon: string; bg: string }> = {
  virology: { icon: 'activity', bg: 'linear-gradient(135deg,#0A5BD6,#4DB8FF)' },
  cardiology: { icon: 'heart-pulse', bg: 'linear-gradient(135deg,#7f1d1d,#E5484D)' },
  respiratory: { icon: 'wind', bg: 'linear-gradient(135deg,#0B6E99,#4DB8FF)' },
  endocrinology: { icon: 'droplet', bg: 'linear-gradient(135deg,#1B4F7A,#22A06B)' },
  general: { icon: 'book-open', bg: 'linear-gradient(135deg,#0F3557,#1B4F7A)' },
};

/** "Recent Research & Articles" card. */
@Component({
  selector: 'mn-articles-feed',
  imports: [RouterLink, IconComponent, TranslatePipe, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card-light p-5" aria-labelledby="articles-title">
      <header class="mb-4 flex items-center justify-between gap-3">
        <h2 id="articles-title" class="flex items-center gap-3 text-lg font-semibold text-navy-900">
          <mn-icon name="book-open" [size]="24" class="text-blue-action" /> {{ 'dash.articles' | t }}
        </h2>
        <a routerLink="/articles" class="link inline-flex min-h-11 items-center gap-1 text-sm font-semibold">
          {{ 'common.viewAll' | t }} <mn-icon name="arrow-right" [size]="16" class="rtl:rotate-180" />
        </a>
      </header>
      @if (articles.isLoading()) {
        <mn-spinner />
      } @else {
        <ul class="space-y-3">
          @for (a of articles.value() ?? []; track a.id) {
            <li class="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
              <span class="grid h-16 w-20 shrink-0 place-items-center rounded-xl text-white" [style.background]="theme(a.theme).bg" aria-hidden="true">
                <mn-icon [name]="theme(a.theme).icon" [size]="28" />
              </span>
              <div class="min-w-0 flex-1">
                <h3 class="truncate font-semibold text-navy-900">{{ a.title }}</h3>
                <p class="text-sm text-slate-muted">{{ a.source }} · {{ i18n.relative(a.published_at) }}</p>
                <span class="mt-1 inline-block rounded-full bg-ice-blue px-2.5 py-0.5 text-xs font-medium text-blue-action">{{ a.category }}</span>
              </div>
              @if (a.url) {
                <a [href]="a.url" target="_blank" rel="noopener" class="icon-btn text-blue-action" [attr.aria-label]="('dash.openArticle' | t) + ': ' + a.title">
                  <mn-icon name="external-link" />
                </a>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class ArticlesFeedComponent {
  readonly limit = input(3);
  private api = inject(ApiService);
  protected i18n = inject(I18nService);
  readonly articles = rxResource({ params: () => this.limit(), stream: ({ params }) => this.api.articles(params).pipe(map((r) => r.data)) });
  theme(t: string) {
    return ARTICLE_THEMES[t] ?? ARTICLE_THEMES['general'];
  }
}
