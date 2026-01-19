import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Service } from '../../services/service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class RegisterComponent implements OnInit {

  constructor(private service: Service,
    private authService: Service,
    private router: Router
  ) {}
  themes = [
    
    { name: 'marsh', class: 'marsh' }
  ];


  selectedTheme: string = 'marsh';
  isRotating: boolean = false;
  first_name: string = '';
  last_name: string = '';
  email: string = '';
  

  ngOnInit(): void {
    this.setBodyTheme(this.selectedTheme);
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
  this.service.register(this.first_name, this.last_name, this.email).subscribe({
    next: (response: any) => {
      console.log('Success:', response);
      
      // Store user email for terms acceptance
      this.authService.setUserEmail(this.email);
      
      // // Show success message (optional)
      // alert('Registration successful! Please accept our terms and conditions.');
      
      // Redirect to terms page
      this.router.navigate(['/terms']);
    },
    error: (error: any) => {
      console.log('Error:', error);
      // alert('Registration failed! ' + (error.error?.message || 'Please try again.'));
    }
  });
}
  isThemeSelected(theme: string): boolean {
    return this.selectedTheme === theme;
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }
}