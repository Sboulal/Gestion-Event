import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';

interface AuthResponse {
  success: boolean;
  access_token: string;
  token_type: string;
  message?: string;
}

interface User {
  id: string;
  uid?: string;
  email: string;
  name: string;
  first_name?: string;
  last_name?: string;
  status?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user_data';
  private apiUrl = 'http://localhost/api'; // URL de votre API Laravel

  private currentUserSubject = new BehaviorSubject<User | null>(this.getUserFromStorage());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  /**
   * Vérifie si l'utilisateur est authentifié
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    // Vérifier si le token n'est pas expiré
    return !this.isTokenExpired(token);
  }

  /**
   * Enregistre les informations d'authentification après vérification
   * Appelé depuis VerificationComponent après succès
   */
  setAuthData(token: string): void {
    // Sauvegarder le token
    this.setToken(token);
    
    // Décoder le token pour extraire les infos utilisateur
    const user = this.decodeToken(token);
    
    if (user) {
      this.setUser(user);
      this.currentUserSubject.next(user);
    }
  }

  /**
   * Décoder le JWT token pour extraire les informations utilisateur
   */
  private decodeToken(token: string): User | null {
    try {
      const parts = token.split('.');
      
      if (parts.length !== 3) {
        console.error('Invalid JWT format');
        return null;
      }

      // Décoder la partie payload
      const payload = JSON.parse(atob(parts[1]));
      
      // Extraire les données selon votre backend Laravel
      return {
        id: payload.uid,
        uid: payload.uid,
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

  /**
   * Connexion de l'utilisateur (envoie le code de vérification)
   */
  login(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { email });
  }

  /**
   * Vérification de l'email avec le code
   */
  verifyEmail(email: string, code: string, type: 'login' | 'register' = 'login'): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/verify-email`, { 
      email, 
      code,
      type
    }).pipe(
      tap(response => {
        if (response.success && response.access_token) {
          this.setAuthData(response.access_token);
        }
      })
    );
  }

  /**
   * Inscription de l'utilisateur
   */
  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, userData);
  }

  /**
   * Renvoyer le code de vérification
   */
  resendVerificationCode(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/send-verification-code`, { email });
  }

  /**
   * Déconnexion de l'utilisateur
   */
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  /**
   * Récupère le token d'authentification
   */
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /**
   * Sauvegarde le token (méthode publique pour être utilisée si nécessaire)
   */
  setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  /**
   * Récupère les données utilisateur courantes
   */
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  /**
   * Met à jour les données utilisateur
   */
  setUser(user: User): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  /**
   * Récupère les données utilisateur du localStorage
   */
  private getUserFromStorage(): User | null {
    const userData = localStorage.getItem(this.USER_KEY);
    return userData ? JSON.parse(userData) : null;
  }

  /**
   * Vérifie si le token est expiré
   */
  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      
      // Si pas d'expiration dans le token, considérer comme valide
      if (!payload.exp) {
        return false;
      }
      
      const expirationDate = payload.exp * 1000;
      const now = Date.now();
      
      return now > expirationDate;
    } catch (e) {
      console.error('Error checking token expiration:', e);
      return true;
    }
  }

  /**
   * Rafraîchir le token (si vous implémentez le refresh token)
   */
  refreshToken(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/refresh-token`, {})
      .pipe(
        tap(response => {
          if (response.success && response.access_token) {
            this.setAuthData(response.access_token);
          }
        })
      );
  }

  /**
   * Vérifier si le token est toujours valide côté serveur
   */
  checkToken(): Observable<any> {
    return this.http.get(`${this.apiUrl}/check-token`);
  }
}