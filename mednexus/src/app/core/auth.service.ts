import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from './config';
import { Role, User } from './models';

const TOKEN_KEY = 'mednexus.token';
const USER_KEY = 'mednexus.user';

/** Sanctum bearer-token authentication for doctors and medical staff. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private base = APP_CONFIG.apiUrl;

  private readonly _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly _user = signal<User | null>(readUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token() && !!this._user());
  readonly role = computed<Role | null>(() => this._user()?.role ?? null);

  homeFor(role: Role | null): string {
    return role === 'staff' ? '/staff' : role === 'doctor' ? '/doctor' : '/patient';
  }

  async login(email: string, password: string): Promise<User> {
    const res = await firstValueFrom(this.http.post<{ token: string; user: User }>(`${this.base}/auth/login`, { email, password }));
    this.store(res.token, res.user);
    return res.user;
  }

  register(body: Record<string, unknown>) {
    return firstValueFrom(this.http.post<{ message: string }>(`${this.base}/auth/register`, body));
  }

  forgotPassword(email: string) {
    return firstValueFrom(this.http.post<{ message: string }>(`${this.base}/auth/forgot-password`, { email }));
  }

  resetPassword(body: { token: string; email: string; password: string; password_confirmation: string }) {
    return firstValueFrom(this.http.post<{ message: string }>(`${this.base}/auth/reset-password`, body));
  }

  /** Re-validate the stored token on start-up. */
  async refresh(): Promise<void> {
    if (!this._token()) return;
    try {
      const res = await firstValueFrom(this.http.get<{ data: User }>(`${this.base}/auth/me`));
      this._user.set(res.data);
      localStorage.setItem(USER_KEY, JSON.stringify(res.data));
    } catch {
      this.clear();
    }
  }

  async logout(): Promise<void> {
    try {
      if (this._token()) await firstValueFrom(this.http.post(`${this.base}/auth/logout`, {}));
    } catch {
      /* token may already be invalid */
    }
    this.clear();
    await this.router.navigateByUrl('/login');
  }

  /** Called by the interceptor on 401. */
  clear(): void {
    this._token.set(null);
    this._user.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  private store(token: string, user: User): void {
    this._token.set(token);
    this._user.set(user);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

function readUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as User | null;
  } catch {
    return null;
  }
}
