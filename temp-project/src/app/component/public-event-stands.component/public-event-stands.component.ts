import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { EventApiService, StandComplet } from '../../services/event-api';
import { forkJoin } from 'rxjs';

export enum StatutStand {
  EN_ATTENTE = 'en_attente',
  EN_CONSTRUCTION = 'en_construction',
  ASSEMBLE = 'assemble'
}

export enum StatutItem {
  UNCHECKED = 'unchecked',
  CHECKED = 'checked'
}

export enum Priorite {
  BASSE = 'basse',
  MEDIUM = 'medium',
  HAUTE = 'haute'
}

export interface Item {
  id: number;
  sectionId: number;
  titre: string;
  description: string;
  statut: StatutItem;
  priorite?: Priorite;
}

export interface Section {
  id: number;
  standId: number;
  titre: string;
  description: string;
  items?: Item[];
}

export interface Stand {
  id: number;
  evenementId: number;
  nom: string;
  description?: string;
  dimensions: string;
  image?: string;
  statut: StatutStand;
  sections?: Section[];
}

export interface Evenement {
  id: number;
  titre: string;
  description: string;
  dateDebut: string;
  dateFin: string;
  ville: string;
  lieu?: string;
  organisateur?: string;
  image?: string;
  stands: Stand[];
}

@Component({
  selector: 'app-public-event-stands',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './public-event-stands.component.html',
  styleUrls: ['./public-event-stands.component.scss']
})
export class PublicEventStandsComponent implements OnInit {
  evenement: Evenement | null = null;
  standSelectionne: Stand | null = null;
  isLoading = true;
  errorMessage = '';
  isAccessDenied = false;
  
  StatutStand = StatutStand;
  StatutItem = StatutItem;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventApi: EventApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const eventId = this.route.snapshot.paramMap.get('eventId');
    if (eventId) {
      this.chargerEvenementPublic(+eventId);
    } else {
      this.errorMessage = 'ID d\'événement manquant';
      this.isLoading = false;
    }
  }

  chargerEvenementPublic(eventId: number): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.isAccessDenied = false;

    // ÉTAPE 1: Vérifier si l'accès public est activé
    this.eventApi.verifierAccesPublic(eventId).subscribe({
      next: (status) => {
        // this.partageActif = status.enabled;
        if (!status.enabled) {
          // L'accès est désactivé
          this.isAccessDenied = true;
          this.errorMessage = '🔒 Cet événement n\'est pas accessible publiquement pour le moment.';
          this.isLoading = false;
          this.cdr.detectChanges();
          return;
        }

        // ÉTAPE 2: Si l'accès est activé, charger les données
        this.chargerDonneesEvenement(eventId);
      },
      error: (error) => {
        console.error('❌ Erreur vérification accès:', error);
        this.errorMessage = 'Événement non trouvé ou accès refusé';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private chargerDonneesEvenement(eventId: number): void {
    // Récupérer l'événement
    this.eventApi.getEvent(eventId).subscribe({
      next: (apiEvent) => {
        this.evenement = {
          id: apiEvent.id!,
          titre: apiEvent.title,
          description: apiEvent.description || '',
          dateDebut: apiEvent.date_start,
          dateFin: apiEvent.date_end,
          ville: apiEvent.ville,
          stands: []
        };

        // Récupérer tous les stands de l'événement
        this.eventApi.getPublicEventStands(eventId).subscribe({
          next: (stands) => {
            if (stands.length === 0) {
              this.isLoading = false;
              this.cdr.detectChanges();
              return;
            }

            // Charger les détails complets de chaque stand
            const standRequests = stands.map((stand: any) =>
              this.eventApi.getStandComplete(stand.id)
            );

            forkJoin<StandComplet[]>(standRequests).subscribe({
              next: (completeStands: StandComplet[]) => {
                this.evenement!.stands = completeStands.map(stand =>
                  this.convertApiStandToAngular(stand)
                );
                this.isLoading = false;
                this.cdr.detectChanges();
              },
              error: (error) => {
                console.error('❌ Erreur chargement stands complets:', error);
                this.errorMessage = 'Erreur lors du chargement des détails des stands';
                this.isLoading = false;
                this.cdr.detectChanges();
              }
            });
          },
          error: (error) => {
            console.error('❌ Erreur chargement stands:', error);
            this.errorMessage = 'Erreur lors du chargement des stands';
            this.isLoading = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        console.error('❌ Erreur chargement événement:', error);
        this.errorMessage = 'Événement non trouvé ou accès refusé';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  voirStand(stand: Stand): void {
    this.standSelectionne = stand;
    this.cdr.detectChanges();
  }

  fermerModal(): void {
    this.standSelectionne = null;
    this.cdr.detectChanges();
  }

  toggleItemPublic(item: Item, event: Event): void {
    event.stopPropagation();
    event.preventDefault();

    if (!this.evenement) return;

    // Toggle l'item via l'API publique de l'événement
    this.eventApi.togglePublicEventItem(this.evenement.id, item.id).subscribe({
      next: (updatedItem) => {
        // Mettre à jour le statut de l'item
        const nouveauStatut = updatedItem.status ? StatutItem.CHECKED : StatutItem.UNCHECKED;
        item.statut = nouveauStatut;

        // Mettre à jour dans le stand sélectionné si ouvert
        if (this.standSelectionne) {
          const standInList = this.evenement!.stands.find(s => s.id === this.standSelectionne!.id);
          if (standInList && standInList.sections) {
            standInList.sections.forEach(section => {
              if (section.items) {
                const itemInList = section.items.find(i => i.id === item.id);
                if (itemInList) {
                  itemInList.statut = nouveauStatut;
                }
              }
            });
          }
        }

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Erreur toggle item:', error);
        alert('Erreur lors de la mise à jour de l\'item');
      }
    });
  }

  convertApiStandToAngular(apiStand: any): Stand {
    return {
      id: apiStand.id,
      evenementId: apiStand.event_id,
      nom: apiStand.name,
      description: apiStand.description ?? '',
      dimensions: apiStand.dimensions ?? '',
      image: apiStand.image,
      statut: this.convertStatutFromApi(apiStand.status),
      sections: (apiStand.sections ?? []).map((apiSection: any) => ({
        id: apiSection.id,
        standId: apiStand.id,
        titre: apiSection.title,
        description: apiSection.description ?? '',
        items: (apiSection.items ?? []).map((apiItem: any) => ({
          id: apiItem.id,
          sectionId: apiSection.id,
          titre: apiItem.title,
          description: apiItem.description ?? '',
          statut: apiItem.status ? StatutItem.CHECKED : StatutItem.UNCHECKED,
          priorite: Priorite.MEDIUM
        }))
      }))
    };
  }

  convertStatutFromApi(status: string): StatutStand {
    const mapping: Record<string, StatutStand> = {
      'en attente': StatutStand.EN_ATTENTE,
      'en construction': StatutStand.EN_CONSTRUCTION,
      'assemblé': StatutStand.ASSEMBLE
    };
    return mapping[status] ?? StatutStand.EN_ATTENTE;
  }

  getStatutClass(statut: StatutStand): string {
    const classes: Record<StatutStand, string> = {
      [StatutStand.EN_ATTENTE]: 'statut-en-attente',
      [StatutStand.EN_CONSTRUCTION]: 'statut-en-construction',
      [StatutStand.ASSEMBLE]: 'statut-assemble'
    };
    return classes[statut] || 'statut-en-attente';
  }

  getStatutLabel(statut: StatutStand): string {
    const labels: Record<StatutStand, string> = {
      [StatutStand.EN_ATTENTE]: 'En attente',
      [StatutStand.EN_CONSTRUCTION]: 'En construction',
      [StatutStand.ASSEMBLE]: 'Assemblé'
    };
    return labels[statut] || 'En attente';
  }

  getProgressionStand(stand: Stand): number {
    if (!stand.sections || stand.sections.length === 0) {
      return 0;
    }

    const totalItems = stand.sections.reduce((acc, section) => 
      acc + (section.items?.length || 0), 0
    );

    if (totalItems === 0) {
      return 0;
    }

    const itemsCompletes = stand.sections.reduce((acc, section) => 
      acc + (section.items?.filter(item => item.statut === StatutItem.CHECKED).length || 0), 0
    );

    return Math.round((itemsCompletes / totalItems) * 100);
  }

  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (e) {
      return dateString;
    }
  }

  retourAccueil(): void {
    // Rediriger vers la page d'accueil ou afficher un message
    window.location.href = '/';
  }
}