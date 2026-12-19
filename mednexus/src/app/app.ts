import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { APP_CONFIG } from './core/config';
import { TranslatePipe } from './core/i18n/i18n.service';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { FooterComponent } from './layout/footer.component';
import { HeaderComponent } from './layout/header.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen flex-col">
      <mn-header />
      @if (demo) {
        <div role="note" class="border-b border-warning/40 bg-[#FEF3C7] text-[#5C3206]">
          <p class="container-page flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
            <span>{{ 'demo.banner' | t }}</span>
            <button type="button" class="min-h-11 rounded-xl px-3 font-semibold underline underline-offset-2 hover:bg-black/5" (click)="resetDemo()">{{ 'demo.reset' | t }}</button>
          </p>
        </div>
      }
      <main id="main" tabindex="-1" class="flex flex-1 flex-col focus:outline-none">
        <router-outlet />
      </main>
      <mn-footer />
    </div>
  `,
})
export class App {
  protected readonly demo = APP_CONFIG.demo;

  protected async resetDemo(): Promise<void> {
    (await import('./demo/demo-backend')).resetDemo();
    localStorage.removeItem('mednexus.token');
    localStorage.removeItem('mednexus.user');
    location.reload();
  }

  constructor() {
    void inject(AuthService).refresh();
  }
}
