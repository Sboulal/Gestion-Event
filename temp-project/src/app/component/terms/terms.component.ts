import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Service } from '../../services/service';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './terms.component.html',
  styleUrls: ['./terms.component.scss']
})
export class TermsComponent implements OnInit {
  isAccepted = false;
  isLoading = false;
  errorMessage = '';
  userEmail = '';

  constructor(
    private router: Router,
    private authService: Service
  ) {}

  ngOnInit(): void {
    // Get user email from storage (set during registration)
    this.userEmail = this.authService.getUserEmail() || '';
    
    // if (!this.userEmail) {
    //   // If no email found, redirect to register
    //   this.router.navigate(['/register']);
    // }
  }
  onAccept(): void {
    if (!this.isAccepted) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.acceptConditions(this.userEmail, true).subscribe({
      next: (response) => {
        if (response.success) {
          // Success - navigate to login page
          this.router.navigate(['/login']);
        } else {
          this.errorMessage = response.message || 'Failed to accept conditions';
        }
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        
        if (error.status === 404) {
          this.errorMessage = 'User not found. Please register again.';
        } else if (error.status === 409) {
          this.errorMessage = 'Terms already accepted.';
          // Navigate to verification anyway
          setTimeout(() => {
            this.router.navigate(['/verification']);
          }, 2000);
        } else if (error.status === 422) {
          this.errorMessage = error.error.message || 'Validation error';
        } else {
          this.errorMessage = error.error.message || 'An error occurred. Please try again.';
        }
      }
    });
  }

  onDecline(): void {
    // Navigate back to register or login
    this.router.navigate(['/register']);
  }

  toggleAcceptance(): void {
    this.isAccepted = !this.isAccepted;
  }
}