import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Service } from '../../services/service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class LoginComponent implements OnInit {
  themes = [
    { name: 'Barney', class: 'barney' },
    { name: 'Slate', class: 'slate' },
    { name: 'Candy', class: 'candy' },
    { name: 'Firewatch', class: 'firewatch' },
    { name: 'Citrus', class: 'citrus' },
    { name: 'Marsh', class: 'marsh' },
    { name: 'Frost', class: 'frost' }
  ];

  selectedTheme: string = 'marsh';
  isRotating: boolean = false;
  email: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';

  constructor(
    private router: Router,
    private service: Service
  ) {}

  ngOnInit(): void {
    this.setBodyTheme(this.selectedTheme);
    
    // Clear any stored email from previous sessions
    this.service.clearUserEmail();
  }

  onThemeChange(theme: string): void {
    if (this.isRotating || theme === this.selectedTheme) {
      return;
    }

    this.isRotating = true;

    setTimeout(() => {
      this.selectedTheme = theme;
      this.setBodyTheme(theme);
    }, 650);

    setTimeout(() => {
      this.isRotating = false;
    }, 1500);
  }

  private setBodyTheme(theme: string): void {
    this.themes.forEach(t => {
      document.body.classList.remove(t.class);
    });
    document.body.classList.add(theme);
  }

  onSubmit(): void {
    // Reset messages
    this.errorMessage = '';
    this.successMessage = '';

    // Validate email
    if (!this.email || !this.isValidEmail(this.email)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    this.isLoading = true;

    this.service.login(this.email).subscribe({
      next: (response) => {
        this.isLoading = false;

        if (response.success) {
          // Store email for verification page
          this.service.setUserEmail(this.email);
          
          // Show success message briefly before navigating
          this.successMessage = 'Verification code sent! Redirecting...';
          
          setTimeout(() => {
            this.router.navigate(['/verification']);
          }, 1000);
        } else {
          this.errorMessage = response.message || 'Login failed. Please try again.';
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Login error:', error);

        if (error.status === 404) {
          this.errorMessage = error.error?.message || 'User not found. Please register first.';
        } else if (error.status === 403) {
          // User needs to accept terms
          if (error.error?.require_terms_acceptance) {
            this.service.setUserEmail(this.email);
            this.router.navigate(['/terms']);
          } else {
            this.errorMessage = error.error?.message || 'Please accept terms and conditions first.';
          }
        } else if (error.status === 422) {
          this.errorMessage = error.error?.message || 'Invalid email format.';
        } else {
          this.errorMessage = 'An error occurred. Please try again.';
        }
      }
    });
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isThemeSelected(theme: string): boolean {
    return this.selectedTheme === theme;
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }
}