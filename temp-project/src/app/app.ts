import { Component, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NavComponent } from './component/nav/nav.component';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavComponent, CommonModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App {
  showNav = true;

  protected readonly title = signal('Front-sphereblueEvent');
    constructor(private router: Router) {
    // Listen to route changes
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      // Hide nav on login and register pages
      const hideNavRoutes = ['/login', '/register', '/verification', '/terms'];
      this.showNav = !hideNavRoutes.includes(event.urlAfterRedirects);
    });
  }
}
