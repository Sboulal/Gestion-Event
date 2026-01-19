import { Component, OnInit, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { EventApiService, ApiEvent } from '../../services/event-api';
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
  selector: 'app-detail-evenement',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './detail-evenement.component.html',
  styleUrls: ['./detail-evenement.component.scss']
})
export class DetailEvenementComponent implements OnInit, AfterViewInit {
  evenement: Evenement | null = null;
  standSelectionne: Stand | null = null;
  sectionSelectionnee: Section | null = null;
  showModalPartageEvenement = false;
  lienPartageEvenement = '';
  partageActif = false;
  
  showModalCreationStand = false;
  showModalModificationStand = false;
  showModalModificationEvenement = false;
  
  isLoading = true;
  errorMessage = '';

  nouveauStand = {
    nom: '',
    description: '',
    dimensions: '',
    image: '',
    statut: StatutStand.EN_ATTENTE
  };

  evenementModif = {
    titre: '',
    description: '',
    dateDebut: '',
    dateFin: '',
    ville: '',
    lieu: '',
    organisateur: '',
    image: ''
  };

  standModif = {
    nom: '',
    description: '',
    dimensions: '',
    image: '',
    statut: StatutStand.EN_ATTENTE
  };

  StatutStand = StatutStand;
  StatutItem = StatutItem;
  Priorite = Priorite;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventApi: EventApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.chargerEvenement(+id);
    }
  }

  ngAfterViewInit(): void {
    window.scrollTo(0, 0);
    this.cdr.detectChanges();
  }

  ouvrirModalModificationEvenement(): void {
    if (!this.evenement) return;

    this.evenementModif = {
      titre: this.evenement.titre,
      description: this.evenement.description,
      dateDebut: this.formatDateForInput(this.evenement.dateDebut),
      dateFin: this.formatDateForInput(this.evenement.dateFin),
      ville: this.evenement.ville,
      lieu: this.evenement.lieu || '',
      organisateur: this.evenement.organisateur || '',
      image: this.evenement.image || ''
    };

    this.showModalModificationEvenement = true;
    this.cdr.detectChanges();
  }

  fermerModalModificationEvenement(): void {
    this.showModalModificationEvenement = false;
    this.cdr.detectChanges();
  }


  
  modifierEvenement(): void {
    if (!this.evenement || !this.evenementModif.titre || !this.evenementModif.ville) {
      return;
    }

    const apiEvent = {
      title: this.evenementModif.titre,
      description: this.evenementModif.description,
      date_start: this.evenementModif.dateDebut,
      date_end: this.evenementModif.dateFin,
      ville: this.evenementModif.ville
    };

    this.eventApi.updateEvent(this.evenement.id, apiEvent).subscribe({
      next: (updatedEvent) => {
        this.evenement!.titre = updatedEvent.title;
        this.evenement!.description = updatedEvent.description || '';
        this.evenement!.dateDebut = updatedEvent.date_start;
        this.evenement!.dateFin = updatedEvent.date_end;
        this.evenement!.ville = updatedEvent.ville;
        
        this.fermerModalModificationEvenement();
        this.cdr.detectChanges();
        alert('Événement modifié avec succès !');
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        alert('Erreur lors de la modification.');
      }
    });
  }

  supprimerEvenement(): void {
    if (!this.evenement) return;

    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'événement "${this.evenement.titre}" ?`)) {
      return;
    }

    this.eventApi.deleteEvent(this.evenement.id).subscribe({
      next: () => {
        alert('Événement supprimé avec succès !');
        this.router.navigate(['/evenements']);
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        alert('Erreur lors de la suppression.');
      }
    });
  }

  ouvrirModalCreationStand(): void {
    this.nouveauStand = {
      nom: '',
      description: '',
      dimensions: '',
      image: '',
      statut: StatutStand.EN_ATTENTE
    };
    this.showModalCreationStand = true;
    this.cdr.detectChanges();
  }

  fermerModalCreationStand(): void {
    this.showModalCreationStand = false;
    this.cdr.detectChanges();
  }

  creerStand(): void {
    if (!this.evenement || !this.nouveauStand.nom || !this.nouveauStand.dimensions) {
      return;
    }

    const apiStand = {
      name: this.nouveauStand.nom,
      description: this.nouveauStand.description || '',
      dimensions: this.nouveauStand.dimensions,
      image: this.nouveauStand.image || undefined,
      status: this.convertStatutToApi(this.nouveauStand.statut)
    };

    this.eventApi.createStand(this.evenement.id, apiStand).subscribe({
      next: (createdStand) => {
        const newStand: Stand = {
          id: createdStand.id!,
          evenementId: this.evenement!.id,
          nom: createdStand.name,
          description: createdStand.description ?? '',
          dimensions: createdStand.dimensions ?? '',
          image: createdStand.image,
          statut: this.convertStatutFromApi(createdStand.status),
          sections: []
        };
        
        this.evenement!.stands.push(newStand);
        this.fermerModalCreationStand();
        this.cdr.detectChanges();
        
        alert('Stand créé avec succès ! Ajoutez maintenant des sections.');
        this.editerStand(newStand);
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        alert('Erreur lors de la création du stand.');
      }
    });
  }

  ouvrirModalModificationStand(stand: Stand): void {
    this.standModif = {
      nom: stand.nom,
      description: stand.description || '',
      dimensions: stand.dimensions,
      image: stand.image || '',
      statut: stand.statut
    };
    this.standSelectionne = stand;
    this.showModalModificationStand = true;
    this.cdr.detectChanges();
  }

  fermerModalModificationStand(): void {
    this.showModalModificationStand = false;
    this.standSelectionne = null;
    this.cdr.detectChanges();
  }

  creerNouveauStand(): void {
  if (!this.evenement) return;
  
  // Redirection vers le formulaire de création (sans standId)
  this.router.navigate(['/evenements', this.evenement.id, 'stands', 'new']);
}



  modifierStand(): void {
    if (!this.standSelectionne || !this.standModif.nom || !this.standModif.dimensions) {
      return;
    }

    const apiStand = {
      name: this.standModif.nom,
      description: this.standModif.description || '',
      dimensions: this.standModif.dimensions,
      image: this.standModif.image || undefined,
      status: this.convertStatutToApi(this.standModif.statut)
    };

    this.eventApi.updateStand(this.standSelectionne.id, apiStand).subscribe({
      next: (updatedStand) => {
        this.standSelectionne!.nom = updatedStand.name;
        this.standSelectionne!.description = updatedStand.description ?? '';
        this.standSelectionne!.dimensions = updatedStand.dimensions ?? '';
        this.standSelectionne!.image = updatedStand.image;
        this.standSelectionne!.statut = this.convertStatutFromApi(updatedStand.status);
        
        this.fermerModalModificationStand();
        this.cdr.detectChanges();
        alert('Stand modifié avec succès !');
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        alert('Erreur lors de la modification.');
      }
    });
  }

  supprimerStand(stand: Stand, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }

    if (!confirm(`Êtes-vous sûr de vouloir supprimer le stand "${stand.nom}" ?`)) {
      return;
    }

    this.eventApi.deleteStand(stand.id).subscribe({
      next: () => {
        const index = this.evenement!.stands.findIndex(s => s.id === stand.id);
        if (index > -1) {
          this.evenement!.stands.splice(index, 1);
        }
        
        if (this.standSelectionne?.id === stand.id) {
          this.standSelectionne = null;
        }
        
        this.cdr.detectChanges();
        alert('Stand supprimé avec succès !');
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        alert('Erreur lors de la suppression.');
      }
    });
  }

 editerStand(stand: Stand, event?: Event): void {
  if (event) {
    event.stopPropagation();
  }
  // Redirection vers le formulaire d'édition
  this.router.navigate(['/evenements', this.evenement!.id, 'stands', stand.id, 'edit']);
}

  voirStand(stand: Stand): void {
    this.standSelectionne = stand;
    this.cdr.detectChanges();
  }

  fermerModal(): void {
    this.standSelectionne = null;
    this.cdr.detectChanges();
  }

  toggleItemInModal(item: Item, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    
    this.eventApi.toggleItem(item.id).subscribe({
      next: (updatedItem) => {
        item.statut = updatedItem.status ? StatutItem.CHECKED : StatutItem.UNCHECKED;
        
        if (this.standSelectionne && this.evenement) {
          const standInList = this.evenement.stands.find(s => s.id === this.standSelectionne!.id);
          if (standInList && standInList.sections) {
            standInList.sections.forEach(section => {
              if (section.items) {
                const itemInList = section.items.find(i => i.id === item.id);
                if (itemInList) {
                  itemInList.statut = item.statut;
                }
              }
            });
          }
        }
        
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        alert('Erreur lors de la mise à jour.');
      }
    });
  }

  chargerEvenement(eventId: number): void {
    this.isLoading = true;
    this.errorMessage = '';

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
        
        this.cdr.detectChanges();

        this.eventApi.getStands(eventId).subscribe({
          next: (apiStands) => {
            if (apiStands.length === 0) {
              this.isLoading = false;
              this.cdr.detectChanges();
              return;
            }

            const standRequests = apiStands.map(apiStand =>
              this.eventApi.getStandComplete(apiStand.id!)
            );

            forkJoin(standRequests).subscribe({
              next: (completeStands) => {
                this.evenement!.stands = completeStands.map(stand =>
                  this.convertApiStandToAngular(stand)
                );
                this.isLoading = false;
                this.cdr.detectChanges();
              },
              error: (error) => {
                console.error('❌ Erreur:', error);
                this.isLoading = false;
                this.cdr.detectChanges();
              }
            });
          },
          error: (error) => {
            console.error('❌ Erreur:', error);
            this.errorMessage = 'Erreur lors du chargement des stands';
            this.isLoading = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        console.error('❌ Erreur:', error);
        this.errorMessage = 'Erreur lors du chargement de l\'événement';
        this.isLoading = false;
        this.cdr.detectChanges();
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

  convertStatutToApi(statut: StatutStand): 'en attente' | 'en construction' | 'assemblé' {
    const mapping: Record<StatutStand, 'en attente' | 'en construction' | 'assemblé'> = {
      [StatutStand.EN_ATTENTE]: 'en attente',
      [StatutStand.EN_CONSTRUCTION]: 'en construction',
      [StatutStand.ASSEMBLE]: 'assemblé'
    };
    return mapping[statut] ?? 'en attente';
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

  formatDateForInput(dateString: string): string {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      
      return date.toISOString().split('T')[0];
    } catch (e) {
      return '';
    }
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

  /**
 * Génère un lien de partage pour l'événement complet
 */
genererLienPartageEvenement(): void {
  if (!this.evenement) return;

  // Générer l'URL publique
  const baseUrl = window.location.origin;
  this.lienPartageEvenement = `${baseUrl}/public/events/${this.evenement.id}/stands`;
  
  this.showModalPartageEvenement = true;
  this.cdr.detectChanges();
}





  retour(): void {
    this.router.navigate(['/evenements']);
  }



// ✅ NOUVEAU CODE (CORRIGÉ)
togglePartagePublic(): void {
  if (!this.evenement) return;

  // ✅ Utiliser directement la valeur du checkbox (partageActif est déjà mis à jour par ngModel)
  const nouvelEtat = this.partageActif;
  
  this.eventApi.togglePartagePublic(this.evenement.id, nouvelEtat).subscribe({
    next: (response) => {
      console.log('✅ Partage mis à jour:', response);
      
      const message = nouvelEtat 
        ? '✅ Le lien de partage est maintenant actif. Les travailleurs peuvent accéder à l\'événement.'
        : '🔒 Le lien de partage est maintenant désactivé. Les travailleurs ne peuvent plus accéder à l\'événement.';
      
      alert(message);
      this.cdr.detectChanges();
    },
    error: (error) => {
      // ✅ Remettre l'état précédent en cas d'erreur
      this.partageActif = !nouvelEtat;
      
      console.error('❌ Erreur toggle partage:', error);
      alert('Erreur lors de la modification du statut de partage');
      this.cdr.detectChanges();
    }
  });
}

  /**
   * Copie le lien dans le presse-papier
   */
  copierLienPartage(): void {
    if (!this.partageActif) {
      alert('⚠️ Le lien est actuellement désactivé. Activez-le d\'abord pour le partager.');
      return;
    }
    
    if (!this.lienPartageEvenement) return;

    navigator.clipboard.writeText(this.lienPartageEvenement).then(() => {
      alert('✅ Lien copié dans le presse-papier !');
    }).catch(err => {
      console.error('Erreur lors de la copie:', err);
      alert('Erreur lors de la copie du lien');
    });
  }

  /**
   * Ferme la modal de partage
   */
  fermerModalPartage(): void {
    this.showModalPartageEvenement = false;
    this.lienPartageEvenement = '';
    this.cdr.detectChanges();
  }

  /**
   * Prévisualise le lien public
   */
  previsualiserLienPublic(): void {
    if (!this.partageActif) {
      alert('⚠️ Le lien est actuellement désactivé. Activez-le d\'abord pour le prévisualiser.');
      return;
    }
    
    if (!this.lienPartageEvenement) return;
    window.open(this.lienPartageEvenement, '_blank');
  }
}