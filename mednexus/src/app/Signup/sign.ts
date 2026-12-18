import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './sign.html',
})
export class SignComponent {
  fname = '';
  lname = '';
  email = '';
  password = '';
  confirmPassword = '';
  bday = '';

  errorMessage = '';
  submitted = false;

  showPassword = false;
  showConfirmPassword = false;

  constructor(private router: Router) {}

  onSubmit(form: NgForm) {
    this.submitted = true;
    this.errorMessage = '';

    if (form.invalid) {
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match!';
      return;
    }

    this.router.navigate(['/login']);
  }
}