import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { guestGuard, roleGuard } from './guards';

function setSession(role: 'doctor' | 'staff' | null) {
  localStorage.clear();
  if (role) {
    localStorage.setItem('mednexus.token', 'tok');
    localStorage.setItem('mednexus.user', JSON.stringify({ id: 1, name: 'X', email: 'x@y.z', role, hospital: null, doctor_id: 1 }));
  }
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
}

const run = (guard: ReturnType<typeof roleGuard>, url = '/doctor') =>
  TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)) as boolean | UrlTree;

describe('route guards', () => {
  it('sends anonymous users to /login with a returnUrl', () => {
    setSession(null);
    const result = run(roleGuard('doctor'));
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fdoctor');
  });

  it('allows the matching role', () => {
    setSession('doctor');
    expect(TestBed.inject(AuthService).role()).toBe('doctor');
    expect(run(roleGuard('doctor'))).toBe(true);
  });

  it('redirects another role to its own dashboard', () => {
    setSession('staff');
    expect(TestBed.inject(Router).serializeUrl(run(roleGuard('doctor')) as UrlTree)).toBe('/staff');
  });

  it('keeps signed-in professionals away from /login', () => {
    setSession('doctor');
    expect(TestBed.inject(Router).serializeUrl(run(guestGuard as ReturnType<typeof roleGuard>, '/login') as UrlTree)).toBe('/doctor');
    setSession(null);
    expect(run(guestGuard as ReturnType<typeof roleGuard>, '/login')).toBe(true);
  });
});
