import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface AcceptConditionsRequest {
  email: string;
  accept_conditions: boolean;
}

export interface AcceptConditionsResponse {
  success: boolean;
  email?: string;
  status?: number;
  message?: string;
  errors?: any;
}

export interface VerifyEmailRequest {
  email: string;
  code: string;
  type?: string; // 'register' or 'login'
}

export interface VerifyEmailResponse {
  success: boolean;
  access_token?: string;
  token_type?: string;
  message?: string;
  errors?: any;
}

export interface LoginRequest {
  email: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  terms_accepted?: boolean;
  require_terms_acceptance?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class Service {

  private apiUrl = 'http://localhost/api/auth';
  
  constructor(private http: HttpClient) {}

  register(first_name: string, last_name: string, email: string): Observable<any> {
    const userData = {
      first_name: first_name,
      last_name: last_name,
      email: email
    };

    return this.http.post(`${this.apiUrl}/register`, userData);
  }

  login(email: string, language: string = 'en'): Observable<LoginResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept-Language': language
    });

    const body: LoginRequest = {
      email: email
    };

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      body,
      { headers }
    );
  }

  acceptConditions(email: string, acceptConditions: boolean, language: string = 'en'): Observable<AcceptConditionsResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept-Language': language
    });

    const body: AcceptConditionsRequest = {
      email: email,
      accept_conditions: acceptConditions
    };

    return this.http.post<AcceptConditionsResponse>(
      `${this.apiUrl}/accept-conditions`,
      body,
      { headers }
    );
  }

  verifyEmail(email: string, code: string, type: string = 'login', language: string = 'en'): Observable<VerifyEmailResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept-Language': language
    });

    const body: VerifyEmailRequest = {
      email: email,
      code: code,
      type: type
    };

    return this.http.post<VerifyEmailResponse>(
      `${this.apiUrl}/verify-email`,
      body,
      { 
        headers,
        withCredentials: true // Important to receive the refresh_token cookie
      }
    );
  }

  resendVerificationCode(email: string, language: string = 'en'): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept-Language': language
    });

    return this.http.post(
      `${this.apiUrl}/resend-code`,
      { email: email },
      { headers }
    );
  }

  // User email management
  setUserEmail(email: string): void {
    sessionStorage.setItem('user_email', email);
  }

  getUserEmail(): string | null {
    return sessionStorage.getItem('user_email');
  }

  clearUserEmail(): void {
    sessionStorage.removeItem('user_email');
  }

  // Token management
  setAccessToken(token: string): void {
    sessionStorage.setItem('access_token', token);
  }

  getAccessToken(): string | null {
    return sessionStorage.getItem('access_token');
  }

  clearAccessToken(): void {
    sessionStorage.removeItem('access_token');
  }

  // Clear all session data
  clearSession(): void {
    this.clearUserEmail();
    this.clearAccessToken();
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }
}