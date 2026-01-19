// ============================================
// event-api.service.ts - FIXED VERSION
// ============================================

import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

// ==================== API INTERFACES (matching Flask backend) ====================

export interface ApiEvent {
  id?: number;
  code_identifier?: number;
  title: string;
  description?: string;
  date_start: string;  // Flask uses date_start
  date_end: string;    // Flask uses date_end
  ville: string;       // Flask uses ville
}

export interface ApiStand {
  id?: number;
  name: string;
  description?: string;
  dimensions?: string;
  image?: string;
  status: 'en attente' | 'en construction' | 'assemblé';
  event_id?: number;
}

export interface ApiSection {
  id?: number;
  title: string;
  description?: string;
  stand_id?: number;
}

export interface ApiItem {
  id?: number;
  title: string;
  description?: string;
  status: boolean;
  section_id?: number;
}

export interface StandComplet extends ApiStand {
  sections?: SectionComplete[];
}

export interface SectionComplete extends ApiSection {
  items?: ApiItem[];
}

export interface ShareTokenResponse {
  token: string;
  share_url: string;
}

@Injectable({ providedIn: 'root' })
export class EventApiService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient) {}

  // ==================== ERROR HANDLING ====================

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Une erreur est survenue';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = error.error?.error || error.message || `Erreur ${error.status}`;
    }
    
    console.error('API Error:', errorMessage, error);
    return throwError(() => new Error(errorMessage));
  }

  // ==================== EVENTS CRUD ====================

  createEvent(event: ApiEvent): Observable<ApiEvent> {
    const payload = {
      title: event.title,
      description: event.description || '',
      date_start: event.date_start,
      date_end: event.date_end,
      ville: event.ville
    };
    
    return this.http.post<ApiEvent>(`${this.apiUrl}/events`, payload)
      .pipe(catchError(this.handleError));
  }

  getAllEvents(): Observable<ApiEvent[]> {
    return this.http.get<ApiEvent[]>(`${this.apiUrl}/events`)
      .pipe(catchError(this.handleError));
  }

  getEvent(id: number): Observable<ApiEvent> {
    return this.http.get<ApiEvent>(`${this.apiUrl}/events/${id}`)
      .pipe(catchError(this.handleError));
  }

  updateEvent(eventId: number, event: Partial<ApiEvent>): Observable<ApiEvent> {
    const payload: any = {};
    
    if (event.title !== undefined) payload.title = event.title;
    if (event.description !== undefined) payload.description = event.description;
    if (event.date_start !== undefined) payload.date_start = event.date_start;
    if (event.date_end !== undefined) payload.date_end = event.date_end;
    if (event.ville !== undefined) payload.ville = event.ville;
    
    return this.http.put<ApiEvent>(`${this.apiUrl}/events/${eventId}`, payload)
      .pipe(catchError(this.handleError));
  }

  deleteEvent(eventId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/events/${eventId}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== STANDS CRUD ====================

  getStands(eventId: number): Observable<ApiStand[]> {
    return this.http.get<ApiStand[]>(`${this.apiUrl}/events/${eventId}/stands`)
      .pipe(catchError(this.handleError));
  }

  getStand(standId: number): Observable<ApiStand> {
    return this.http.get<ApiStand>(`${this.apiUrl}/stands/${standId}`)
      .pipe(catchError(this.handleError));
  }

  getStandComplete(standId: number): Observable<StandComplet> {
    return this.http.get<StandComplet>(`${this.apiUrl}/stands/${standId}/complete`)
      .pipe(catchError(this.handleError));
  }

  createStand(eventId: number, stand: ApiStand): Observable<ApiStand> {
    return this.http.post<ApiStand>(`${this.apiUrl}/events/${eventId}/stands`, stand)
      .pipe(catchError(this.handleError));
  }

  updateStand(standId: number, stand: Partial<ApiStand>): Observable<ApiStand> {
    return this.http.put<ApiStand>(`${this.apiUrl}/stands/${standId}`, stand)
      .pipe(catchError(this.handleError));
  }

  deleteStand(standId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/stands/${standId}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== SECTIONS CRUD ====================

  getSections(standId: number): Observable<ApiSection[]> {
    return this.http.get<ApiSection[]>(`${this.apiUrl}/stands/${standId}/sections`)
      .pipe(catchError(this.handleError));
  }

  createSection(standId: number, section: ApiSection): Observable<ApiSection> {
    return this.http.post<ApiSection>(`${this.apiUrl}/stands/${standId}/sections`, section)
      .pipe(catchError(this.handleError));
  }

  updateSection(sectionId: number, section: Partial<ApiSection>): Observable<ApiSection> {
    return this.http.put<ApiSection>(`${this.apiUrl}/sections/${sectionId}`, section)
      .pipe(catchError(this.handleError));
  }

  deleteSection(sectionId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/sections/${sectionId}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== ITEMS CRUD ====================

  getItems(sectionId: number): Observable<ApiItem[]> {
    return this.http.get<ApiItem[]>(`${this.apiUrl}/sections/${sectionId}/items`)
      .pipe(catchError(this.handleError));
  }

  createItem(sectionId: number, item: ApiItem): Observable<ApiItem> {
    return this.http.post<ApiItem>(`${this.apiUrl}/sections/${sectionId}/items`, item)
      .pipe(catchError(this.handleError));
  }

  updateItem(itemId: number, item: Partial<ApiItem>): Observable<ApiItem> {
    return this.http.put<ApiItem>(`${this.apiUrl}/items/${itemId}`, item)
      .pipe(catchError(this.handleError));
  }

  toggleItem(itemId: number): Observable<ApiItem> {
    return this.http.patch<ApiItem>(`${this.apiUrl}/items/${itemId}/toggle`, {})
      .pipe(catchError(this.handleError));
  }

  deleteItem(itemId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/items/${itemId}`)
      .pipe(catchError(this.handleError));
  }

  // ==================== SHARING ====================

  generateShareToken(standId: number): Observable<ShareTokenResponse> {
    return this.http.post<ShareTokenResponse>(`${this.apiUrl}/stands/${standId}/share`, {})
      .pipe(catchError(this.handleError));
  }

   getPublicStand(standId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/public/stands/${standId}`);
  }

  togglePublicItem(standId: number, itemId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/public/stands/${standId}/items/${itemId}/toggle`, {});
  }
 
 

// ✅ NOUVEAU
verifierAccesPublic(eventId: number): Observable<{enabled: boolean, event_id: number}> {
  return this.http.get<{enabled: boolean, event_id: number}>(
    `${this.apiUrl}/events/${eventId}/public-access`
  ).pipe(catchError(this.handleError));
}

togglePartagePublic(eventId: number, enabled: boolean): Observable<any> {
  return this.http.patch(
    `${this.apiUrl}/events/${eventId}/public-access`,
    { enabled: enabled }
  ).pipe(catchError(this.handleError));
}

  /**
   * Récupère un événement public (sans authentification)
   */
  getPublicEvent(eventId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/public/events/${eventId}`);
  }

  /**
   * Récupère les stands d'un événement public
   */
  getPublicEventStands(eventId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/public/events/${eventId}/stands`);
  }

  /**
   * Toggle un item dans un événement public
   */
  togglePublicEventItem(eventId: number, itemId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/public/events/${eventId}/items/${itemId}/toggle`, {});
  }
  
}