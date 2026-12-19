import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { apiErrorMessage, apiFieldErrors, authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

@Component({ template: '' })
class Blank {}

describe('authInterceptor', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mednexus.token', 'secret-token');
    localStorage.setItem('mednexus.user', JSON.stringify({ id: 1, name: 'X', email: 'x@y.z', role: 'staff' }));
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'login', component: Blank }]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
  });

  it('adds the bearer token to API calls only', () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    http.get('/api/specialties').subscribe();
    http.get('https://tile.openstreetmap.org/1/1/1.png').subscribe();
    expect(ctrl.expectOne('/api/specialties').request.headers.get('Authorization')).toBe('Bearer secret-token');
    expect(ctrl.expectOne('https://tile.openstreetmap.org/1/1/1.png').request.headers.has('Authorization')).toBe(false);
  });

  it('clears the session on 401', () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    http.get('/api/auth/me').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/auth/me').flush({ message: 'Unauthenticated.' }, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
  });

  it('extracts Laravel validation messages', () => {
    const err = new HttpErrorResponse({ status: 422, error: { message: 'The given data was invalid.', errors: { email: ['The email is taken.'] } } });
    expect(apiErrorMessage(err)).toBe('The email is taken.');
    expect(apiFieldErrors(err)).toEqual({ email: 'The email is taken.' });
    expect(apiErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach');
  });
});
