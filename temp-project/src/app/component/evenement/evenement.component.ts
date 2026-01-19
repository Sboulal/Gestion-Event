import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { EventApiService, ApiEvent } from '../../services/event-api';

interface Evenement {
  id: number;
  titre: string;
  description: string;
  dateDebut: Date | null;
  dateFin: Date | null;
  ville: string;
}

type EventStatus = 'upcoming' | 'ongoing' | 'past';

@Component({
  selector: 'app-evenement',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './evenement.component.html',
  styleUrls: ['./evenement.component.scss']
})
export class EvenementComponent implements OnInit {
  evenements: Evenement[] = [];
  isLoading = true;
  errorMessage = '';

  private readonly MONTHS = [
    'JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUN',
    'JUL', 'AOÛ', 'SEP', 'OCT', 'NOV', 'DÉC'
  ];

  private readonly STATUS_LABELS: Record<EventStatus, string> = {
    upcoming: 'À venir',
    ongoing: 'En cours',
    past: 'Terminé'
  };

  constructor(
    private router: Router,
    private eventApi: EventApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.chargerEvenements();
  }

  chargerEvenements(): void {
    this.resetState();
    console.log('🔄 Starting to load events...');

    this.eventApi.getAllEvents().subscribe({
      next: (apiEvents) => this.handleEventsSuccess(apiEvents),
      error: (error) => this.handleEventsError(error),
      complete: () => console.log('✅ Observable completed')
    });

    this.setLoadingTimeout();
  }

  private resetState(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.evenements = [];
  }

  private handleEventsSuccess(apiEvents: ApiEvent[]): void {
    console.log('✅ Raw API Response:', apiEvents);
    console.log('📊 Number of events:', apiEvents?.length || 0);

    if (!apiEvents || apiEvents.length === 0) {
      console.log('⚠️ No events returned from API');
      this.finishLoading();
      return;
    }

    this.evenements = apiEvents.map(this.mapApiEventToEvenement);
    console.log('✅ All converted events:', this.evenements);
    console.log('📊 Final evenements.length:', this.evenements.length);
    
    this.finishLoading();
  }

  private handleEventsError(error: any): void {
    console.error('❌ Error loading events:', error);
    this.errorMessage = 'Erreur lors du chargement des événements';
    this.finishLoading();
  }

  private finishLoading(): void {
    this.isLoading = false;
    this.cdr.detectChanges();
    console.log('✅ Loading finished, change detection triggered');
  }

  private mapApiEventToEvenement = (apiEvent: ApiEvent): Evenement => ({
    id: apiEvent.id!,
    titre: apiEvent.title ?? 'Sans titre',
    description: apiEvent.description ?? 'Aucune description',
    dateDebut: this.parseDate(apiEvent.date_start),
    dateFin: this.parseDate(apiEvent.date_end),
    ville: apiEvent.ville?.trim() || 'Ville non définie'
  });

  private parseDate(value?: string): Date | null {
    if (!value) return null;

    // Handle both ISO format and space-separated format
    const fixedValue = value.includes('T') ? value : value.replace(' ', 'T');
    const date = new Date(fixedValue);

    return isNaN(date.getTime()) ? null : date;
  }

  private setLoadingTimeout(): void {
    setTimeout(() => {
      if (this.isLoading) {
        console.warn('⚠️ Still loading after 10 seconds, forcing state change');
        this.finishLoading();
      }
    }, 10000);
  }

  // Navigation Methods
  voirDetails(evenement: Evenement): void {
    this.router.navigate(['/evenements', evenement.id]);
  }

  creerEvenement(): void {
    this.router.navigate(['/evenements/nouveau']);
  }

  // Date Formatting Methods
  formatDate(date: Date | null): string {
    if (!date) return 'Date non définie';

    try {
      if (isNaN(date.getTime())) return 'Date invalide';

      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (e) {
      console.error('Error formatting date:', date, e);
      return 'Date invalide';
    }
  }

  getDateStatus(debut: Date | null, fin: Date | null): EventStatus {
    if (!debut || !fin) return 'upcoming';

    const now = new Date();

    if (now < debut) return 'upcoming';
    if (now > fin) return 'past';
    return 'ongoing';
  }

  getStatusLabel(dateDebut: Date | null, dateFin: Date | null): string {
    return this.STATUS_LABELS[this.getDateStatus(dateDebut, dateFin)];
  }

  getStatusClass(dateDebut: Date | null, dateFin: Date | null): string {
    return `status-${this.getDateStatus(dateDebut, dateFin)}`;
  }

  getDay(date: Date | null): string {
    return date ? date.getDate().toString().padStart(2, '0') : '--';
  }

  getMonth(date: Date | null): string {
    return date ? this.MONTHS[date.getMonth()] : '---';
  }

  getTime(date: Date | null): string {
    return date
      ? date.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      : '--:--';
  }
}