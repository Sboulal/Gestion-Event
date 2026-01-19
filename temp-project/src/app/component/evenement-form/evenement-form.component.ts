import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { EventApiService, ApiEvent } from '../../services/event-api';

@Component({
  selector: 'app-evenement-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './evenement-form.component.html',
  styleUrls: ['./evenement-form.component.scss']
})
export class EvenementFormComponent implements OnInit {
  eventForm!: FormGroup;
  isEditMode = false;
  eventId?: number;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private eventApi: EventApiService
  ) {}

  ngOnInit(): void {
    this.initForm();
    
    this.route.params.subscribe(params => {
      if (params['id'] && params['id'] !== 'nouveau') {
        this.isEditMode = true;
        this.eventId = +params['id'];
        this.loadEvent(this.eventId);
      }
    });
  }

  // Custom validator to ensure end date is after start date
  dateRangeValidator(control: AbstractControl): ValidationErrors | null {
    const dateDebut = control.get('dateDebut')?.value;
    const dateFin = control.get('dateFin')?.value;

    if (!dateDebut || !dateFin) {
      return null;
    }

    const startDate = new Date(dateDebut);
    const endDate = new Date(dateFin);

    if (endDate < startDate) {
      return { dateRange: true };
    }

    return null;
  }

  initForm(): void {
    this.eventForm = this.fb.group({
      titre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
      description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
      dateDebut: ['', Validators.required],
      dateFin: ['', Validators.required],
      ville: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]]
    }, { validators: this.dateRangeValidator });
  }

  loadEvent(id: number): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.eventApi.getEvent(id).subscribe({
      next: (apiEvent) => {
        console.log('Loaded event:', apiEvent);
        
        this.eventForm.patchValue({
          titre: apiEvent.title || '',
          description: apiEvent.description || '',
          dateDebut: this.formatDateForInput(apiEvent.date_start),
          dateFin: this.formatDateForInput(apiEvent.date_end),
          ville: apiEvent.ville || ''
        });
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading event:', error);
        this.errorMessage = 'Erreur lors du chargement de l\'événement. Veuillez réessayer.';
        this.isLoading = false;
      }
    });
  }

  // Format date for input[type="date"] (YYYY-MM-DD)
  private formatDateForInput(dateStr?: string): string {
    if (!dateStr) return '';
    
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return '';
      
      return date.toISOString().split('T')[0];
    } catch (e) {
      console.error('Error formatting date for input:', dateStr, e);
      return '';
    }
  }

  onSubmit(): void {
    if (this.eventForm.invalid) {
      this.markAllFieldsAsTouched();
      this.errorMessage = 'Veuillez corriger les erreurs dans le formulaire.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.eventForm.value;
    
    const apiEvent: ApiEvent = {
      title: formValue.titre.trim(),
      description: formValue.description.trim(),
      date_start: formValue.dateDebut,
      date_end: formValue.dateFin,
      ville: formValue.ville.trim()
    };

    console.log('Submitting event:', apiEvent);

    const request = this.isEditMode && this.eventId
      ? this.eventApi.updateEvent(this.eventId, apiEvent)
      : this.eventApi.createEvent(apiEvent);

    request.subscribe({
      next: (response) => {
        console.log('Event saved successfully:', response);
        this.successMessage = this.isEditMode 
          ? 'Événement modifié avec succès!' 
          : 'Événement créé avec succès!';
        this.isLoading = false;
        
        setTimeout(() => {
          this.router.navigate(['/evenements']);
        }, 1500);
      },
      error: (error) => {
        console.error('Error saving event:', error);
        this.errorMessage = this.getErrorMessage(error);
        this.isLoading = false;
      }
    });
  }

  private markAllFieldsAsTouched(): void {
    Object.keys(this.eventForm.controls).forEach(key => {
      this.eventForm.get(key)?.markAsTouched();
    });
  }

  private getErrorMessage(error: any): string {
    if (error.status === 400) {
      return 'Données invalides. Veuillez vérifier les informations saisies.';
    } else if (error.status === 404) {
      return 'Événement introuvable.';
    } else if (error.status === 500) {
      return 'Erreur serveur. Veuillez réessayer plus tard.';
    } else {
      return 'Erreur lors de l\'enregistrement de l\'événement. Veuillez réessayer.';
    }
  }

  onCancel(): void {
    if (this.eventForm.dirty && !confirm('Voulez-vous vraiment quitter sans enregistrer?')) {
      return;
    }
    this.router.navigate(['/evenements']);
  }

  getFieldError(fieldName: string): string {
    const field = this.eventForm.get(fieldName);
    
    if (field?.touched && field?.errors) {
      if (field.errors['required']) return 'Ce champ est requis';
      if (field.errors['minlength']) {
        return `Minimum ${field.errors['minlength'].requiredLength} caractères`;
      }
      if (field.errors['maxlength']) {
        return `Maximum ${field.errors['maxlength'].requiredLength} caractères`;
      }
    }

    if (fieldName === 'dateFin' && this.eventForm.errors?.['dateRange'] && field?.touched) {
      return 'La date de fin doit être après la date de début';
    }

    return '';
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.eventForm.get(fieldName);
    const hasFieldError = !!(field?.invalid && field?.touched);
    
    if (fieldName === 'dateFin') {
      return hasFieldError || !!(this.eventForm.errors?.['dateRange'] && field?.touched);
    }
    
    return hasFieldError;
  }
}