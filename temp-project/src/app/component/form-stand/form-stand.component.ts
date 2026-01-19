import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { EventApiService } from '../../services/event-api';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { Stand, Section, Item, StatutStand, StatutItem, Priorite } from '../detail-evenement/detail-evenement.component';

@Component({
  selector: 'app-form-stand',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './form-stand.component.html',
  styleUrls: ['./form-stand.component.scss']
})
export class FormStandComponent implements OnInit {
  standForm: FormGroup;
  isEditMode = false;
  evenementId: number | null = null;
  standId: number | null = null;
  imagePreview: string | null = null;
  isSubmitting = false;
  errorMessage = '';

  statutOptions = [
    { value: StatutStand.EN_ATTENTE, label: 'En attente' },
    { value: StatutStand.EN_CONSTRUCTION, label: 'En construction' },
    { value: StatutStand.ASSEMBLE, label: 'Assemblé' }
  ];

  prioriteOptions = [
    { value: Priorite.BASSE, label: 'Basse' },
    { value: Priorite.MEDIUM, label: 'Moyenne' },
    { value: Priorite.HAUTE, label: 'Haute' }
  ];

  StatutStand = StatutStand;
  StatutItem = StatutItem;
  Priorite = Priorite;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private eventApi: EventApiService
  ) {
    this.standForm = this.createStandForm();
  }

  ngOnInit() {
    this.evenementId = Number(this.route.snapshot.paramMap.get('evenementId'));
    this.standId = this.route.snapshot.paramMap.get('standId') 
      ? Number(this.route.snapshot.paramMap.get('standId')) 
      : null;
    
    this.isEditMode = !!this.standId;

    console.log('📍 Navigation:', { evenementId: this.evenementId, standId: this.standId, isEditMode: this.isEditMode });

    if (this.isEditMode && this.standId) {
      this.chargerStand(this.standId);
    }
  }

  createStandForm(): FormGroup {
    return this.fb.group({
      nom: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', Validators.required],
      dimensions: ['', Validators.required],
      image: [''],
      statut: [StatutStand.EN_ATTENTE, Validators.required],
      sections: this.fb.array([])
    });
  }

  get sections(): FormArray {
    return this.standForm.get('sections') as FormArray;
  }

  getItems(sectionIndex: number): FormArray {
    return this.sections.at(sectionIndex).get('items') as FormArray;
  }

  createSectionForm(section?: Section): FormGroup {
    return this.fb.group({
      id: [section?.id || null],
      titre: [section?.titre || '', [Validators.required, Validators.minLength(3)]],
      description: [section?.description || '', Validators.required],
      items: this.fb.array(section?.items?.map(item => this.createItemForm(item)) || [])
    });
  }

  createItemForm(item?: Item): FormGroup {
    return this.fb.group({
      id: [item?.id || null],
      titre: [item?.titre || '', [Validators.required, Validators.minLength(3)]],
      description: [item?.description || '', Validators.required],
      statut: [item?.statut === StatutItem.CHECKED],
      priorite: [item?.priorite || Priorite.MEDIUM, Validators.required]
    });
  }

  ajouterSection() {
    this.sections.push(this.createSectionForm());
  }

  supprimerSection(index: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette section et tous ses items ?')) {
      this.sections.removeAt(index);
    }
  }

  ajouterItem(sectionIndex: number) {
    this.getItems(sectionIndex).push(this.createItemForm());
  }

  supprimerItem(sectionIndex: number, itemIndex: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet item ?')) {
      this.getItems(sectionIndex).removeAt(itemIndex);
    }
  }

  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Veuillez sélectionner une image valide');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert('L\'image ne doit pas dépasser 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
        this.standForm.patchValue({ image: e.target.result });
      };
      reader.readAsDataURL(file);
    }
  }

  supprimerImage() {
    this.imagePreview = null;
    this.standForm.patchValue({ image: '' });
  }

  chargerStand(standId: number) {
    console.log('🔄 Chargement du stand:', standId);
    
    this.eventApi.getStandComplete(standId).subscribe({
      next: (apiStand) => {
        console.log('✅ Stand chargé:', apiStand);
        const stand = this.convertApiStandToAngular(apiStand);
        this.remplirFormulaire(stand);
      },
      error: (error) => {
        console.error('❌ Erreur chargement:', error);
        this.errorMessage = 'Erreur lors du chargement du stand';
        alert('Erreur lors du chargement du stand');
      }
    });
  }

  convertApiStandToAngular(apiStand: any): Stand {
    return {
      id: apiStand.id,
      evenementId: apiStand.event_id,
      nom: apiStand.name,
      description: apiStand.description || '',
      dimensions: apiStand.dimensions || '',
      image: apiStand.image,
      statut: this.convertStatutFromApi(apiStand.status),
      sections: (apiStand.sections || []).map((apiSection: any) => ({
        id: apiSection.id,
        standId: apiStand.id,
        titre: apiSection.title,
        description: apiSection.description || '',
        items: (apiSection.items || []).map((apiItem: any) => ({
          id: apiItem.id,
          sectionId: apiSection.id,
          titre: apiItem.title,
          description: apiItem.description || '',
          statut: apiItem.status ? StatutItem.CHECKED : StatutItem.UNCHECKED,
          priorite: Priorite.MEDIUM
        }))
      }))
    };
  }

  convertStatutFromApi(status: string): StatutStand {
    const mapping: any = {
      'en attente': StatutStand.EN_ATTENTE,
      'en construction': StatutStand.EN_CONSTRUCTION,
      'assemblé': StatutStand.ASSEMBLE
    };
    return mapping[status] || StatutStand.EN_ATTENTE;
  }

  convertStatutToApi(statut: StatutStand): 'en attente' | 'en construction' | 'assemblé' {
    const mapping: any = {
      [StatutStand.EN_ATTENTE]: 'en attente',
      [StatutStand.EN_CONSTRUCTION]: 'en construction',
      [StatutStand.ASSEMBLE]: 'assemblé'
    };
    return mapping[statut] || 'en attente';
  }

  remplirFormulaire(stand: Stand) {
    this.standForm.patchValue({
      nom: stand.nom,
      description: stand.description,
      dimensions: stand.dimensions,
      image: stand.image,
      statut: stand.statut
    });

    if (stand.image) {
      this.imagePreview = stand.image;
    }

    if (stand.sections) {
      stand.sections.forEach(section => {
        this.sections.push(this.createSectionForm(section));
      });
    }
    
    console.log('✅ Formulaire rempli:', this.standForm.value);
  }

  onSubmit() {
    console.log('📝 Soumission du formulaire');
    console.log('Valide?', this.standForm.valid);
    console.log('Valeur:', this.standForm.value);

    if (this.standForm.invalid) {
      this.marquerTousLesChamps(this.standForm);
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const formValue = this.standForm.value;

    if (this.isEditMode && this.standId) {
      this.updateStand(formValue);
    } else {
      this.createStand(formValue);
    }
  }

  createStand(formValue: any) {
    const apiStand = {
      name: formValue.nom,
      description: formValue.description,
      dimensions: formValue.dimensions,
      image: formValue.image || undefined,
      status: this.convertStatutToApi(formValue.statut)
    };

    console.log('🚀 Création stand:', apiStand);

    this.eventApi.createStand(this.evenementId!, apiStand).subscribe({
      next: (createdStand) => {
        console.log('✅ Stand créé, ID:', createdStand.id);
        
        if (formValue.sections && formValue.sections.length > 0) {
          this.createAllSectionsAndItems(createdStand.id!, formValue.sections);
        } else {
          this.isSubmitting = false;
          alert('Stand créé avec succès!');
          this.router.navigate(['/evenements', this.evenementId]);
        }
      },
      error: (error) => {
        console.error('❌ Erreur création stand:', error);
        this.isSubmitting = false;
        alert('Erreur lors de la création du stand');
      }
    });
  }

  createAllSectionsAndItems(standId: number, sections: any[]) {
    if (sections.length === 0) {
      this.finishCreation();
      return;
    }

    console.log(`🔄 Création de ${sections.length} sections...`);
    
    let completedSections = 0;
    const totalSections = sections.length;

    sections.forEach((section, index) => {
      const apiSection = {
        title: section.titre,
        description: section.description
      };

      console.log(`📝 Section ${index + 1}/${totalSections}:`, apiSection);

      this.eventApi.createSection(standId, apiSection).subscribe({
        next: (createdSection) => {
          console.log(`✅ Section créée, ID:`, createdSection.id);

          if (section.items && section.items.length > 0) {
            this.createAllItemsForSection(createdSection.id!, section.items, () => {
              completedSections++;
              console.log(`📊 Progression: ${completedSections}/${totalSections} sections`);
              if (completedSections === totalSections) {
                this.finishCreation();
              }
            });
          } else {
            completedSections++;
            console.log(`📊 Progression: ${completedSections}/${totalSections} sections`);
            if (completedSections === totalSections) {
              this.finishCreation();
            }
          }
        },
        error: (error) => {
          console.error(`❌ Erreur section ${index + 1}:`, error);
          completedSections++;
          if (completedSections === totalSections) {
            this.finishCreation();
          }
        }
      });
    });
  }

  createAllItemsForSection(sectionId: number, items: any[], onComplete: () => void) {
    if (items.length === 0) {
      onComplete();
      return;
    }

    console.log(`📋 Création de ${items.length} items pour section ${sectionId}...`);
    
    let completedItems = 0;
    const totalItems = items.length;

    items.forEach((item, index) => {
      const apiItem = {
        title: item.titre,
        description: item.description,
        status: item.statut === true
      };

      console.log(`  Item ${index + 1}/${totalItems}:`, apiItem);

      this.eventApi.createItem(sectionId, apiItem).subscribe({
        next: (createdItem) => {
          console.log(`  ✅ Item créé, ID:`, createdItem.id);
          completedItems++;
          if (completedItems === totalItems) {
            onComplete();
          }
        },
        error: (error) => {
          console.error(`  ❌ Erreur item ${index + 1}:`, error);
          completedItems++;
          if (completedItems === totalItems) {
            onComplete();
          }
        }
      });
    });
  }

  finishCreation() {
    console.log('🎉 Création terminée!');
    this.isSubmitting = false;
    alert('Stand créé avec succès avec toutes les sections et items!');
    this.router.navigate(['/evenements', this.evenementId]);
  }

  updateStand(formValue: any) {
    console.log('🔄 Modification du stand...');
    
    const apiStand = {
      name: formValue.nom,
      description: formValue.description,
      dimensions: formValue.dimensions,
      image: formValue.image || undefined,
      status: this.convertStatutToApi(formValue.statut)
    };

    this.eventApi.updateStand(this.standId!, apiStand).subscribe({
      next: () => {
        console.log('✅ Stand mis à jour');
        
        this.eventApi.getStandComplete(this.standId!).subscribe({
          next: (stand) => {
            const deletePromises: any[] = [];
            
            if (stand.sections && stand.sections.length > 0) {
              console.log(`🗑️ Suppression de ${stand.sections.length} anciennes sections`);
              stand.sections.forEach((section: any) => {
                deletePromises.push(
                  this.eventApi.deleteSection(section.id).pipe(
                    catchError(() => of(null))
                  )
                );
              });
            }

            if (deletePromises.length > 0) {
              forkJoin(deletePromises).subscribe({
                next: () => {
                  console.log('✅ Anciennes sections supprimées');
                  if (formValue.sections && formValue.sections.length > 0) {
                    this.createAllSectionsAndItems(this.standId!, formValue.sections);
                  } else {
                    this.finishCreation();
                  }
                },
                error: () => {
                  console.log('⚠️ Erreur suppression, création quand même...');
                  if (formValue.sections && formValue.sections.length > 0) {
                    this.createAllSectionsAndItems(this.standId!, formValue.sections);
                  } else {
                    this.finishCreation();
                  }
                }
              });
            } else {
              if (formValue.sections && formValue.sections.length > 0) {
                this.createAllSectionsAndItems(this.standId!, formValue.sections);
              } else {
                this.finishCreation();
              }
            }
          },
          error: () => {
            if (formValue.sections && formValue.sections.length > 0) {
              this.createAllSectionsAndItems(this.standId!, formValue.sections);
            } else {
              this.finishCreation();
            }
          }
        });
      },
      error: (error) => {
        console.error('❌ Erreur mise à jour stand:', error);
        this.isSubmitting = false;
        alert('Erreur lors de la modification du stand');
      }
    });
  }

  marquerTousLesChamps(formGroup: FormGroup | FormArray) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      if (control instanceof FormGroup || control instanceof FormArray) {
        this.marquerTousLesChamps(control);
      } else {
        control?.markAsTouched();
      }
    });
  }

  annuler() {
    if (confirm('Êtes-vous sûr de vouloir annuler ? Les modifications non enregistrées seront perdues.')) {
      this.router.navigate(['/evenements', this.evenementId]);
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.standForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  isSectionFieldInvalid(sectionIndex: number, fieldName: string): boolean {
    const field = this.sections.at(sectionIndex).get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  isItemFieldInvalid(sectionIndex: number, itemIndex: number, fieldName: string): boolean {
    const field = this.getItems(sectionIndex).at(itemIndex).get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getErrorMessage(fieldName: string): string {
    const field = this.standForm.get(fieldName);
    if (field?.hasError('required')) {
      return 'Ce champ est obligatoire';
    }
    if (field?.hasError('minlength')) {
      return `Minimum ${field.errors?.['minlength'].requiredLength} caractères`;
    }
    return '';
  }
}