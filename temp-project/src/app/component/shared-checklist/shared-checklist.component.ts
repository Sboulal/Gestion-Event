import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { EventApiService } from '../../services/event-api';
import { finalize } from 'rxjs/operators';

export enum StatutItem {
  UNCHECKED = 'unchecked',
  CHECKED = 'checked'
}

export interface SharedItem {
  id: number;
  sectionId: number;
  titre: string;
  description: string;
  statut: StatutItem;
}

export interface SharedSection {
  id: number;
  titre: string;
  description: string;
  items: SharedItem[];
}

export interface SharedStand {
  id: number;
  nom: string;
  description?: string;
  dimensions?: string;
  image?: string;
  status: string;
  sections: SharedSection[];
}

export interface EventInfo {
  id: number;
  title: string;
  description?: string;
  date_start: string;
  date_end: string;
  ville: string;
}

@Component({
  selector: 'app-shared-checklist',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './shared-checklist.component.html',
  styleUrls: ['./shared-checklist.component.scss']
})
export class SharedChecklistComponent implements OnInit {
  event: EventInfo | null = null;
  stands: SharedStand[] = [];
  eventId: number = 0;
  isLoading = true;
  errorMessage = '';
  StatutItem = StatutItem;
  updatingItems = new Set<number>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventApi: EventApiService
  ) {}

  ngOnInit() {
    const eventIdParam = this.route.snapshot.paramMap.get('eventId');
    
    if (eventIdParam) {
      this.eventId = parseInt(eventIdParam, 10);
      this.chargerChecklist();
    } else {
      this.errorMessage = 'ID de l\'événement invalide';
      this.isLoading = false;
    }
  }

  chargerChecklist() {
    this.isLoading = true;
    this.errorMessage = '';

    console.log('🔄 Chargement de l\'événement ID:', this.eventId);

    this.eventApi.getPublicEventStands(this.eventId)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (response: any) => {
          console.log('✅ Réponse reçue:', response);
          this.event = response.event;
          this.stands = response.stands.map((apiStand: any) => 
            this.convertApiStandToShared(apiStand)
          );
          console.log('📊 Stands chargés:', this.stands.length);
        },
        error: (error: any) => {
          console.error('❌ Erreur lors du chargement:', error);
          
          if (error.status === 404) {
            this.errorMessage = 'Événement introuvable.';
          } else if (error.status === 0) {
            this.errorMessage = 'Impossible de contacter le serveur. Vérifiez votre connexion.';
          } else {
            this.errorMessage = 'Impossible de charger cette checklist. Veuillez réessayer.';
          }
        }
      });
  }

  convertApiStandToShared(apiStand: any): SharedStand {
    return {
      id: apiStand.id,
      nom: apiStand.name,
      description: apiStand.description,
      dimensions: apiStand.dimensions,
      image: apiStand.image,
      status: apiStand.status,
      sections: (apiStand.sections || []).map((apiSection: any) => ({
        id: apiSection.id,
        titre: apiSection.title,
        description: apiSection.description || '',
        items: (apiSection.items || []).map((apiItem: any) => ({
          id: apiItem.id,
          sectionId: apiSection.id,
          titre: apiItem.title,
          description: apiItem.description || '',
          statut: apiItem.status ? StatutItem.CHECKED : StatutItem.UNCHECKED
        }))
      }))
    };
  }

  toggleItem(item: SharedItem) {
    if (this.updatingItems.has(item.id)) {
      return;
    }

    this.updatingItems.add(item.id);
    const previousStatut = item.statut;

    item.statut = item.statut === StatutItem.CHECKED 
      ? StatutItem.UNCHECKED 
      : StatutItem.CHECKED;

    this.eventApi.togglePublicEventItem(this.eventId, item.id)
      .pipe(finalize(() => this.updatingItems.delete(item.id)))
      .subscribe({
        next: (updatedItem: any) => {
          item.statut = updatedItem.status ? StatutItem.CHECKED : StatutItem.UNCHECKED;
          console.log('✅ Item mis à jour:', updatedItem);
        },
        error: (error: any) => {
          console.error('❌ Erreur lors du toggle:', error);
          item.statut = previousStatut;
          alert('Erreur lors de la mise à jour de l\'item. Veuillez réessayer.');
        }
      });
  }

  getProgression(): number {
    if (this.stands.length === 0) return 0;

    const totalItems = this.stands.reduce((total, stand) => 
      total + stand.sections.reduce((acc, section) => 
        acc + section.items.length, 0), 0);
    
    if (totalItems === 0) return 0;
    
    const itemsCoches = this.stands.reduce((total, stand) => 
      total + stand.sections.reduce((acc, section) => 
        acc + section.items.filter(item => item.statut === StatutItem.CHECKED).length, 0), 0);
    
    return Math.round((itemsCoches / totalItems) * 100);
  }

  getStandProgression(stand: SharedStand): number {
    const totalItems = stand.sections.reduce((acc, section) => 
      acc + section.items.length, 0);
    
    if (totalItems === 0) return 0;
    
    const itemsCoches = stand.sections.reduce((acc, section) => 
      acc + section.items.filter(item => item.statut === StatutItem.CHECKED).length, 0);
    
    return Math.round((itemsCoches / totalItems) * 100);
  }

  isItemUpdating(itemId: number): boolean {
    return this.updatingItems.has(itemId);
  }

  retourEvenements() {
    this.router.navigate(['/public/events']);
  }
}