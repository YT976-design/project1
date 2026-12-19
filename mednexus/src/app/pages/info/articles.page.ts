import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { ARTICLE_THEMES } from '../../shared/articles-feed.component';
import { IconComponent } from '../../shared/icon.component';
import { SpinnerComponent } from '../../shared/spinner.component';

@Component({
  selector: 'mn-articles-page',
  imports: [IconComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-page py-10">
      <h1 class="text-3xl font-bold">{{ 'articles.title' | t }}</h1>
      <p class="mt-1 text-slate-200">{{ 'articles.subtitle' | t }}</p>
      @if (articles.isLoading()) { <mn-spinner tone="text-slate-200" /> }
      <ul class="mt-6 grid gap-4 md:grid-cols-2">
        @for (a of articles.value()?.data ?? []; track a.id) {
          <li class="card-light flex gap-4 p-4">
            <span class="grid h-24 w-24 shrink-0 place-items-center rounded-2xl text-white" [style.background]="theme(a.theme).bg" aria-hidden="true"><mn-icon [name]="theme(a.theme).icon" [size]="36" /></span>
            <div class="min-w-0 flex-1">
              <span class="inline-block rounded-full bg-ice-blue px-2.5 py-0.5 text-xs font-medium text-blue-action">{{ a.category }}</span>
              <h2 class="mt-1 font-semibold">{{ a.title }}</h2>
              <p class="text-sm text-slate-muted">{{ a.source }} · {{ 'articles.added' | t: { when: i18n.relative(a.published_at) } }}</p>
              @if (a.summary) { <p class="mt-1 text-sm">{{ a.summary }}</p> }
              @if (a.url) { <a [href]="a.url" target="_blank" rel="noopener" class="link mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold">{{ 'dash.openArticle' | t }} <mn-icon name="external-link" [size]="14" /></a> }
            </div>
          </li>
        }
      </ul>
      @if ((articles.value()?.meta?.last_page ?? 1) > 1) {
        <nav class="mt-6 flex items-center justify-center gap-3" aria-label="Pagination">
          <button type="button" class="btn-secondary" [disabled]="page() <= 1" (click)="page.set(page() - 1)">{{ 'common.previous' | t }}</button>
          <span class="text-sm">{{ page() }} / {{ articles.value()?.meta?.last_page }}</span>
          <button type="button" class="btn-secondary" [disabled]="page() >= (articles.value()?.meta?.last_page ?? 1)" (click)="page.set(page() + 1)">{{ 'common.next' | t }}</button>
        </nav>
      }
    </div>
  `,
})
export class ArticlesPage {
  private api = inject(ApiService);
  protected i18n = inject(I18nService);
  readonly page = signal(1);
  readonly articles = rxResource({ params: () => this.page(), stream: ({ params }) => this.api.articles(6, params) });
  theme(t: string) {
    return ARTICLE_THEMES[t] ?? ARTICLE_THEMES['general'];
  }
}
