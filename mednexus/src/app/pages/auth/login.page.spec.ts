import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  const login = vi.fn();

  beforeEach(() => {
    localStorage.setItem('mednexus.lang', 'en');
    login.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), { provide: AuthService, useValue: { login, homeFor: (r: string) => '/' + r } }],
    });
  });

  it('shows validation errors instead of calling the API', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(login).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Enter a valid email address.');
  });

  it('signs in and redirects to the role dashboard', async () => {
    login.mockResolvedValue({ role: 'staff' });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.componentInstance.form.setValue({ email: 'staff@mednexus.test', password: 'Password123' });
    await fixture.componentInstance.submit();
    expect(login).toHaveBeenCalledWith('staff@mednexus.test', 'Password123');
    expect(navigate).toHaveBeenCalledWith('/staff');
  });

  it('offers the patient direct-access path', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a[href="/patient"]');
    expect(link?.textContent).toContain('Continue as a patient');
  });
});
