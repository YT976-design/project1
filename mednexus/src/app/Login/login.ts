import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html'
})
export class LoginComponent {
  private router = inject(Router);

  email = '';
  password = '';
  showPassword = false;

  onLogin() {
    if (!this.email || !this.password) return;

    if (this.email.trim().toLowerCase().startsWith('staff')) {
      this.router.navigate(['/staff']);
    } else {
      this.router.navigate(['/doc']);
    }
  }
}