import { Component, ViewChildren, QueryList, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Service } from '../../services/service';

@Component({
  selector: 'app-verification',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './verification.component.html',
  styleUrls: ['./verification.component.scss']
})
export class VerificationComponent implements OnInit, AfterViewInit {
  @ViewChildren('codeInput') codeInputs!: QueryList<ElementRef>;
  
  code: string[] = ['', '', '', '', '', ''];
  isVerifying = false;
  errorMessage = '';
  userEmail = '';
  isResending = false;
  resendSuccess = false;
  verificationType: 'register' | 'login' = 'login'; // Default to login

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private service: Service
  ) {}

  ngOnInit(): void {
    const email = this.service.getUserEmail();
    if (!email) {
      this.router.navigate(['/login']);
      return;
    }
    this.userEmail = email;

    // Check if we're verifying for registration or login
    this.route.queryParams.subscribe(params => {
      if (params['type'] === 'register') {
        this.verificationType = 'register';
      }
    });
  }

  ngAfterViewInit(): void {
    // Ensure all inputs are cleared on init
    setTimeout(() => {
      this.codeInputs.toArray().forEach(input => {
        input.nativeElement.value = '';
      });
      // Focus first input
      const firstInput = this.codeInputs.toArray()[0];
      if (firstInput) {
        firstInput.nativeElement.focus();
      }
    });
  }

  trackByIndex(index: number): number {
    return index;
  }

  onInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/\D/g, '').slice(-1);

    // Update code array
    this.code[index] = value;
    
    // Force input to show only this value
    input.value = value;

    // Auto-focus next input if value entered
    if (value && index < 5) {
      const nextInput = this.codeInputs.toArray()[index + 1];
      if (nextInput) {
        nextInput.nativeElement.focus();
      }
    }

    // Auto-verify when all fields are filled
    if (this.code.every(digit => digit !== '')) {
      setTimeout(() => {
        this.verifyCode();
      }, 100);
    }
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    const input = event.target as HTMLInputElement;
    
    // Handle backspace
    if (event.key === 'Backspace') {
      event.preventDefault();
      
      // Clear current field
      this.code[index] = '';
      input.value = '';
      
      // Move to previous field if current was already empty
      if (index > 0) {
        const prevInput = this.codeInputs.toArray()[index - 1];
        if (prevInput) {
          prevInput.nativeElement.focus();
        }
      }
    }
    
    // Handle Delete key
    if (event.key === 'Delete') {
      event.preventDefault();
      this.code[index] = '';
      input.value = '';
    }
    
    // Handle arrow keys
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      const prevInput = this.codeInputs.toArray()[index - 1];
      if (prevInput) {
        prevInput.nativeElement.focus();
      }
    }
    
    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      const nextInput = this.codeInputs.toArray()[index + 1];
      if (nextInput) {
        nextInput.nativeElement.focus();
      }
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text') || '';
    const digits = pastedData.replace(/\D/g, '').split('').slice(0, 6);

    // Clear all first
    this.code = ['', '', '', '', '', ''];
    this.codeInputs.toArray().forEach(input => {
      input.nativeElement.value = '';
    });

    // Update with pasted digits
    setTimeout(() => {
      digits.forEach((digit, index) => {
        this.code[index] = digit;
        const input = this.codeInputs.toArray()[index];
        if (input) {
          input.nativeElement.value = digit;
        }
      });

      // Focus appropriate input
      const focusIndex = Math.min(digits.length, 5);
      const targetInput = this.codeInputs.toArray()[focusIndex];
      if (targetInput) {
        targetInput.nativeElement.focus();
      }

      // Auto-verify if all filled
      if (digits.length === 6) {
        setTimeout(() => {
          this.verifyCode();
        }, 150);
      }
    }, 0);
  }

  verifyCode(): void {
    if (this.isVerifying) {
      return;
    }

    this.isVerifying = true;
    this.errorMessage = '';

    const enteredCode = this.code.join('');

    this.service.verifyEmail(this.userEmail, enteredCode, this.verificationType).subscribe({
      next: (response) => {
        this.isVerifying = false;
        
        if (response.success && response.access_token) {
          // ✅ CORRECTION 1: Sauvegarder le token dans localStorage
          localStorage.setItem('auth_token', response.access_token);
          
          // ✅ CORRECTION 2: Décoder et sauvegarder les données utilisateur
          const user = this.decodeJwtToken(response.access_token);
          if (user) {
            localStorage.setItem('user_data', JSON.stringify(user));
          }
          
          // ✅ CORRECTION 3: Nettoyer l'email temporaire
          this.service.clearUserEmail();
          
          // ✅ CORRECTION 4: Rediriger vers les événements
          this.router.navigate(['/evenements']);
        } else {
          this.errorMessage = response.message || 'Verification failed. Please try again.';
          this.clearCode();
        }
      },
      error: (error) => {
        this.isVerifying = false;
        console.error('Verification error:', error);
        
        if (error.status === 400) {
          this.errorMessage = error.error?.message || 'Invalid verification code.';
        } else if (error.status === 404) {
          this.errorMessage = error.error?.message || 'No verification record found.';
        } else {
          this.errorMessage = 'An error occurred. Please try again.';
        }
        
        this.clearCode();
      }
    });
  }

  /**
   * ✅ NOUVELLE MÉTHODE: Décoder le JWT pour extraire les infos utilisateur
   * Votre backend Laravel retourne: uid, first_name, last_name, email, status
   */
  private decodeJwtToken(token: string): any {
    try {
      // Un JWT a 3 parties: header.payload.signature
      const parts = token.split('.');
      
      if (parts.length !== 3) {
        console.error('Invalid JWT format');
        return null;
      }

      // Décoder la partie payload (partie centrale)
      const payload = JSON.parse(atob(parts[1]));
      
      // Retourner les données utilisateur selon votre backend
      return {
        id: payload.uid,
        email: payload.email,
        name: `${payload.first_name || ''} ${payload.last_name || ''}`.trim(),
        first_name: payload.first_name,
        last_name: payload.last_name,
        status: payload.status
      };
      
    } catch (e) {
      console.error('Error decoding JWT token:', e);
      return null;
    }
  }

  clearCode(): void {
    this.code = ['', '', '', '', '', ''];
    
    setTimeout(() => {
      this.codeInputs.toArray().forEach((input, index) => {
        input.nativeElement.value = '';
        if (index === 0) {
          input.nativeElement.focus();
        }
      });
    }, 0);
  }

  resendCode(): void {
    this.errorMessage = '';
    this.isResending = true;
    this.resendSuccess = false;

    this.service.resendVerificationCode(this.userEmail).subscribe({
      next: (response) => {
        this.resendSuccess = true;
        this.isResending = false;
        
        setTimeout(() => {
          this.resendSuccess = false;
        }, 3000);
      },
      error: (error) => {
        console.error('Resend error:', error);
        this.errorMessage = 'Failed to resend code. Please try again.';
        this.isResending = false;
      }
    });
  }

  goBack(): void {
    this.service.clearUserEmail();
    this.router.navigate(['/login']);
  }
}