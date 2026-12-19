import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { I18nService, LANGS, Lang, TranslatePipe } from '../core/i18n/i18n.service';
import { AvatarComponent } from '../shared/avatar.component';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'mn-header',
  imports: [RouterLink, RouterLinkActive, IconComponent, AvatarComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[1000] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-navy-900">
      {{ 'nav.skip' | t }}
    </a>
    <header class="sticky top-0 z-[500] border-b border-white/10 bg-navy-900/90 backdrop-blur-md">
      <div class="container-page flex h-[72px] items-center justify-between gap-3">
        <a [routerLink]="home()" class="flex min-h-11 items-center gap-2.5 text-xl font-bold text-white" [attr.aria-label]="'MedNexus — ' + ('nav.home' | t)">
          <span class="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-navy-800 text-sky-brand"><mn-icon name="activity" [size]="22" /></span>
          <span>MedNexus</span>
        </a>

        <nav class="flex items-center gap-1 sm:gap-2" [attr.aria-label]="'nav.menu' | t">
          <ul class="hidden items-center gap-1 md:flex">
            @for (l of links; track l.path) {
              <li><a [routerLink]="l.path" routerLinkActive="!text-sky-brand" ariaCurrentWhenActive="page" class="inline-flex min-h-11 items-center rounded-xl px-3 text-sm text-slate-200 hover:text-white">{{ l.key | t }}</a></li>
            }
          </ul>

          <a routerLink="/urgent" class="btn-urgent !px-3 sm:!px-4" routerLinkActive="!bg-urgent/30" ariaCurrentWhenActive="page">
            <mn-icon name="siren" [size]="18" /> <span>{{ 'nav.urgent' | t }}</span>
          </a>

          <div class="relative">
            <label class="sr-only" for="lang-select">{{ 'nav.language' | t }}</label>
            <mn-icon name="globe" [size]="18" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-300" />
            <select id="lang-select" class="h-11 appearance-none rounded-xl border border-white/15 bg-transparent ps-9 pe-3 text-sm text-white hover:bg-white/10"
              [value]="i18n.lang()" (change)="setLang($any($event.target).value)">
              @for (l of langs; track l.code) { <option [value]="l.code" class="text-navy-900">{{ l.code.toUpperCase() }}</option> }
            </select>
          </div>

          @if (auth.user(); as user) {
            <div class="relative">
              <button type="button" class="flex min-h-11 items-center gap-2 rounded-xl px-2 hover:bg-white/10" (click)="menuOpen.set(!menuOpen())"
                [attr.aria-expanded]="menuOpen()" aria-haspopup="menu" aria-controls="profile-menu" [attr.aria-label]="'nav.profile' | t">
                <span class="relative"><mn-avatar [name]="user.name" [size]="36" />
                  <span class="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-navy-900 bg-success" aria-hidden="true"></span></span>
                <span class="hidden text-start text-sm lg:block"><span class="block font-medium">{{ user.name }}</span><span class="block text-xs text-slate-300">{{ (user.role === 'staff' ? 'role.staff' : 'role.doctor') | t }}</span></span>
                <mn-icon name="chevron-down" [size]="16" />
              </button>
              @if (menuOpen()) {
                <ul id="profile-menu" role="menu" class="card-light absolute end-0 mt-2 w-60 p-2 text-sm">
                  <li class="border-b border-slate-100 px-3 py-2 text-slate-muted" role="none">{{ user.email }}@if (user.hospital) {<br />{{ user.hospital.name }}}</li>
                  <li role="none"><a role="menuitem" [routerLink]="home()" (click)="menuOpen.set(false)" class="flex min-h-11 items-center gap-2 rounded-xl px-3 hover:bg-ice-blue"><mn-icon name="activity" [size]="18" class="text-blue-action" />{{ 'nav.dashboard' | t }}</a></li>
                  <li role="none"><button role="menuitem" type="button" (click)="logout()" class="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-start hover:bg-ice-blue"><mn-icon name="log-out" [size]="18" class="text-blue-action" />{{ 'nav.signOut' | t }}</button></li>
                </ul>
              }
            </div>
          } @else {
            <a routerLink="/login" class="hidden min-h-11 items-center rounded-xl px-3 text-sm text-slate-200 hover:text-white sm:inline-flex">{{ 'nav.signIn' | t }}</a>
          }

          <button type="button" class="icon-btn text-white hover:!bg-white/10 md:hidden" (click)="mobileOpen.set(!mobileOpen())"
            [attr.aria-expanded]="mobileOpen()" aria-controls="mobile-nav" [attr.aria-label]="'nav.menu' | t">
            <mn-icon [name]="mobileOpen() ? 'x' : 'menu'" />
          </button>
        </nav>
      </div>
      @if (mobileOpen()) {
        <ul id="mobile-nav" class="container-page grid gap-1 pb-3 md:hidden">
          @for (l of links; track l.path) {
            <li><a [routerLink]="l.path" (click)="mobileOpen.set(false)" class="flex min-h-11 items-center rounded-xl px-3 text-slate-100 hover:bg-white/10">{{ l.key | t }}</a></li>
          }
          @if (!auth.user()) {
            <li><a routerLink="/login" (click)="mobileOpen.set(false)" class="flex min-h-11 items-center rounded-xl px-3 text-slate-100 hover:bg-white/10">{{ 'nav.signIn' | t }}</a></li>
          }
        </ul>
      }
    </header>
  `,
})
export class HeaderComponent {
  protected auth = inject(AuthService);
  protected i18n = inject(I18nService);
  private router = inject(Router);
  private el = inject(ElementRef<HTMLElement>);

  readonly langs = LANGS;
  readonly links = [
    { path: '/services', key: 'nav.services' as const },
    { path: '/location', key: 'nav.location' as const },
    { path: '/contact', key: 'nav.contact' as const },
  ];
  readonly menuOpen = signal(false);
  readonly mobileOpen = signal(false);
  readonly home = computed(() => this.auth.homeFor(this.auth.role()));

  constructor() {
    // close menus on navigation
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.menuOpen.set(false);
      this.mobileOpen.set(false);
    });
  }

  setLang(code: Lang): void {
    this.i18n.setLang(code);
  }

  logout(): void {
    this.menuOpen.set(false);
    void this.auth.logout();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
    this.mobileOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (this.menuOpen() && !this.el.nativeElement.contains(e.target as Node)) this.menuOpen.set(false);
  }
}
