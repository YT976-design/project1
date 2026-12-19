import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { FooterComponent } from './layout/footer.component';
import { HeaderComponent } from './layout/header.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen flex-col">
      <mn-header />
      <main id="main" tabindex="-1" class="flex flex-1 flex-col focus:outline-none">
        <router-outlet />
      </main>
      <mn-footer />
    </div>
  `,
})
export class App {
  constructor() {
    void inject(AuthService).refresh();
  }
}
