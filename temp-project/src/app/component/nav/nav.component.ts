import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './nav.component.html',
  styleUrls: ['./nav.component.scss'],
})
export class NavComponent implements OnInit {
  isMenuOpen = false;
  isScrolled = false;
  activeLink = 'evenements';
  showNav = true; // Contrôle si la nav doit être affichée

  // Routes publiques où la nav ne doit pas apparaître
  private publicRoutes = ['/login', '/register', '/verification', '/terms'];

  navItems = [
    { label: 'Événements', route: '/evenements', id: 'evenements' },
    { label: 'Nouveau', route: '/evenements/nouveau', id: 'nouveau' }
  ];

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Vérifier la route actuelle au chargement
    this.checkRouteVisibility(this.router.url);
    this.updateActiveLinkFromRoute(this.router.url);

    // Écouter les changements de route
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.checkRouteVisibility(event.urlAfterRedirects);
        this.updateActiveLinkFromRoute(event.urlAfterRedirects);
      });
  }

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isScrolled = window.scrollY > 50;
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  closeMenu(): void {
    this.isMenuOpen = false;
  }

  setActiveLink(id: string): void {
    this.activeLink = id;
    this.closeMenu();
  }

  isActive(id: string): boolean {
    return this.activeLink === id;
  }

  /**
   * Déconnexion
   */
  logout(): void {
    this.authService.logout();
  }

  /**
   * Vérifie si la navigation doit être affichée
   */
  private checkRouteVisibility(url: string): void {
    const cleanUrl = url.split('?')[0];
    
    // Masquer la nav sur les pages publiques
    this.showNav = !this.publicRoutes.some(route => cleanUrl.startsWith(route));
  }

  /**
   * Met à jour le lien actif en fonction de l'URL actuelle
   */
  private updateActiveLinkFromRoute(url: string): void {
    const cleanUrl = url.split('?')[0];

    const matchingItem = this.navItems.find(item => {
      if (item.route === cleanUrl) {
        return true;
      }
      if (item.id === 'evenements' && cleanUrl.startsWith('/evenements') && !cleanUrl.includes('/nouveau')) {
        return true;
      }
      return false;
    });

    if (matchingItem) {
      this.activeLink = matchingItem.id;
    } else {
      this.activeLink = 'evenements';
    }
  }
}