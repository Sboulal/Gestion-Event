import { Routes } from '@angular/router';
import { LoginComponent } from './component/login/login.component';
import { RegisterComponent } from './component/register/register.component';
import { VerificationComponent } from './component/verification/verification.component';
import { TermsComponent } from './component/terms/terms.component';
import { EvenementComponent } from './component/evenement/evenement.component';
import { DetailEvenementComponent } from './component/detail-evenement/detail-evenement.component';
import { FormStandComponent } from './component/form-stand/form-stand.component';
import { EvenementFormComponent } from './component/evenement-form/evenement-form.component';
import { authGuard, guestGuard } from './auth.guard';
import { SharedChecklistComponent } from './component/shared-checklist/shared-checklist.component';

import { PublicEventStandsComponent } from './component/public-event-stands.component/public-event-stands.component';


export const routes: Routes = [
  // ========================================
  // Redirect root to public events list
  // ========================================
  { 
    path: '', 
    redirectTo: '/public/events', 
    pathMatch: 'full' 
  },

  // ========================================
  // Routes PUBLIQUES (sans authentification)
  // ========================================
  
 {
    path: 'public/events/:eventId/stands',
    component: PublicEventStandsComponent
  },
  
  // Vue des stands d'un événement (lecture seule)
  {
    path: 'public/events/:eventId/stands',
    component: SharedChecklistComponent,
    title: 'Stands de l\'événement'
  },

  // ========================================
  // Routes d'authentification (avec guestGuard)
  // ========================================
  { 
    path: 'login', 
    component: LoginComponent,
    canActivate: [guestGuard]
  },
  { 
    path: 'register', 
    component: RegisterComponent,
    canActivate: [guestGuard]
  },
  { 
    path: 'verification', 
    component: VerificationComponent 
  },
  { 
    path: 'terms', 
    component: TermsComponent 
  },

  // ========================================
  // Routes PROTÉGÉES (nécessitent authentification)
  // ========================================
  
  // Liste des événements (admin)
  { 
    path: 'evenements', 
    component: EvenementComponent,
    canActivate: [authGuard]
  },
  
  // Création d'un nouvel événement
  { 
    path: 'evenements/nouveau', 
    component: EvenementFormComponent,
    canActivate: [authGuard]
  },
  
  // Détails d'un événement
  { 
    path: 'evenements/:id', 
    component: DetailEvenementComponent,
    canActivate: [authGuard]
  },
  
  // Modification d'un événement
  { 
    path: 'evenements/:id/modifier', 
    component: EvenementFormComponent,
    canActivate: [authGuard]
  },

  // ========================================
  // Routes des stands (protégées)
  // ========================================
  
  // Création d'un nouveau stand
  { 
    path: 'evenements/:evenementId/stands/nouveau', 
    component: FormStandComponent,
    canActivate: [authGuard]
  },
  
  // Modification d'un stand
  { 
    path: 'evenements/:evenementId/stands/:standId/modifier', 
    component: FormStandComponent,
    canActivate: [authGuard]
  },
  
  // Édition d'un stand (alternative route)
  { 
    path: 'evenements/:evenementId/stands/:standId/edit', 
    component: FormStandComponent,
    canActivate: [authGuard] 
  },

   {
    path: 'evenements/:evenementId',
    component: DetailEvenementComponent
  },
  {
    path: 'evenements/:evenementId/stands/new',
    component: FormStandComponent
  },
  {
    path: 'evenements/:evenementId/stands/:standId/edit',
    component: FormStandComponent
  },
  // ========================================
  // Routes de checklist (anciennes - compatibilité)
  // ========================================
  
  // Checklist par stand ID (sans token)
  {
    path: 'checklist/:standId',
    component: SharedChecklistComponent
  },
  
  // Checklist par event ID
  {
    path: 'event/:eventId/checklist',
    component: SharedChecklistComponent
  },
  
  // Route publique pour checklist partagée avec token
  { 
    path: 'shared/:token',
    component: SharedChecklistComponent
  },

  // ========================================
  // Wildcard route - DOIT ÊTRE EN DERNIER
  // ========================================
  { 
    path: '**', 
    redirectTo: '/public/events'
  }
];