import { Routes } from '@angular/router';
import { LoginComponent } from './Login/login';
import { SignComponent } from './Signup/sign';
import { ForgetComponent } from './Forget/forget';
import { Doc } from './doc/doc';
import { Staff } from './staff/staff';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'sign', component: SignComponent },
  { path: 'forget', component: ForgetComponent },
  { path: 'doc', component: Doc },
  { path: 'staff', component: Staff }
];