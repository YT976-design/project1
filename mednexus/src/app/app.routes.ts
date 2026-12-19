import { Routes } from '@angular/router';
import { guestGuard, roleGuard } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },

  // Login & identification
  { path: 'login', canActivate: [guestGuard], title: 'Login — MedNexus', loadComponent: () => import('./pages/auth/login.page').then((m) => m.LoginPage) },
  { path: 'register', canActivate: [guestGuard], title: 'Create account — MedNexus', loadComponent: () => import('./pages/auth/register.page').then((m) => m.RegisterPage) },
  { path: 'forgot-password', title: 'Forgot password — MedNexus', loadComponent: () => import('./pages/auth/forgot-password.page').then((m) => m.ForgotPasswordPage) },
  { path: 'reset-password', title: 'Reset password — MedNexus', loadComponent: () => import('./pages/auth/reset-password.page').then((m) => m.ResetPasswordPage) },
  // legacy paths from the first prototype
  { path: 'sign', redirectTo: 'register' },
  { path: 'forget', redirectTo: 'forgot-password' },

  // Patient (no sign-in)
  {
    path: 'patient',
    children: [
      { path: '', title: 'Find care — MedNexus', loadComponent: () => import('./pages/patient/home.page').then((m) => m.HomePage) },
      { path: 'specialties', title: 'Specialties — MedNexus', loadComponent: () => import('./pages/patient/specialties.page').then((m) => m.SpecialtiesPage) },
      { path: 'doctors', title: 'Doctors — MedNexus', loadComponent: () => import('./pages/patient/doctors.page').then((m) => m.DoctorsPage) },
      { path: 'doctors/:id', title: 'Doctor profile — MedNexus', loadComponent: () => import('./pages/patient/doctor-profile.page').then((m) => m.DoctorProfilePage) },
    ],
  },
  { path: 'urgent', title: 'Emergency assistance — MedNexus', loadComponent: () => import('./pages/urgent/urgent.page').then((m) => m.UrgentPage) },
  { path: 'urgent/:requestId', title: 'Emergency assistance — MedNexus', loadComponent: () => import('./pages/urgent/urgent.page').then((m) => m.UrgentPage) },

  // Professionals (role guards)
  { path: 'doctor', canActivate: [roleGuard('doctor')], title: 'Doctor dashboard — MedNexus', loadComponent: () => import('./pages/doctor/doctor-dashboard.page').then((m) => m.DoctorDashboardPage) },
  { path: 'staff', canActivate: [roleGuard('staff')], title: 'Medical staff dashboard — MedNexus', loadComponent: () => import('./pages/staff/staff-dashboard.page').then((m) => m.StaffDashboardPage) },
  { path: 'doc', redirectTo: 'doctor' },

  // Shared pages
  { path: 'articles', title: 'Research & articles — MedNexus', loadComponent: () => import('./pages/info/articles.page').then((m) => m.ArticlesPage) },
  { path: 'services', title: 'Services — MedNexus', loadComponent: () => import('./pages/info/services.page').then((m) => m.ServicesPage) },
  { path: 'location', title: 'Hospitals near you — MedNexus', loadComponent: () => import('./pages/info/location.page').then((m) => m.LocationPage) },
  { path: 'contact', title: 'Contact — MedNexus', loadComponent: () => import('./pages/info/contact.page').then((m) => m.ContactPage) },
  { path: '**', title: 'Not found — MedNexus', loadComponent: () => import('./pages/info/not-found.page').then((m) => m.NotFoundPage) },
];
