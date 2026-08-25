import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="nav">
      <strong style="font-size:1.1rem">🥖 Caja Panadería</strong>
      <nav>
        <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
        <a routerLink="/cierres" routerLinkActive="active">Cierres</a>
        <a routerLink="/reportes" routerLinkActive="active">Reportes</a>
        <a routerLink="/mensual" routerLinkActive="active">Mensual</a>
        <a routerLink="/movimientos" routerLinkActive="active">Movimientos</a>
      </nav>
    </header>
    <main style="max-width:1200px;margin:0 auto;padding:24px">
      <router-outlet></router-outlet>
    </main>
  `,
})
export class AppComponent {}
