import { Component, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { pesos } from '../../core/format';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h1 style="margin:0 0 16px">Reportes</h1>

    <div class="card" style="display:flex;gap:12px;align-items:end;flex-wrap:wrap">
      <label>Desde <input type="date" [value]="desde()" (change)="desde.set($any($event.target).value)" /></label>
      <label>Hasta <input type="date" [value]="hasta()" (change)="hasta.set($any($event.target).value)" /></label>
      <button class="btn btn--primary" (click)="cargar()">Consultar</button>
    </div>

    @if (loading()) { <p style="margin-top:16px">Cargando...</p> }
    @if (error()) { <div class="card" style="background:#fef2f2;margin-top:12px">{{ error() }}</div> }

    @if (data(); as d) {
      <div class="grid-3" style="margin-top:16px">
        <div class="card kpi kpi--ok"><p>Ventas</p><h2>{{ pesos(d.totalVentas) }}</h2></div>
        <div class="card kpi kpi--danger"><p>Egresos</p><h2>{{ pesos(d.totalEgresos) }}</h2></div>
        <div class="card kpi" [class]="d.resultado>=0?'kpi--ok':'kpi--danger'"><p>Resultado</p><h2>{{ pesos(d.resultado) }}</h2><small>Extracciones {{ pesos(d.totalExtracciones) }} · {{ d.cantidadMovimientos }} movs</small></div>
      </div>

      <div class="grid-2" style="margin-top:16px">
        <div class="card">
          <h3 style="margin:0 0 12px">Por categoría</h3>
          <table>
            <thead><tr><th>Categoría</th><th style="text-align:right">Monto</th><th>Barra</th></tr></thead>
            <tbody>
              @for (e of entries(d.porCategoria); track e[0]) {
                <tr>
                  <td>{{ e[0] }}</td>
                  <td style="text-align:right">{{ pesos(e[1]) }}</td>
                  <td style="width:40%"><div class="bar" [style.width.%]="barPct(e[1], maxCat())"></div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3 style="margin:0 0 12px">Por método de pago</h3>
          <table>
            <thead><tr><th>Método</th><th style="text-align:right">Monto</th><th>Barra</th></tr></thead>
            <tbody>
              @for (e of entries(d.porMetodoPago); track e[0]) {
                <tr>
                  <td>{{ e[0] }}</td>
                  <td style="text-align:right">{{ pesos(e[1]) }}</td>
                  <td style="width:40%"><div class="bar" style="background:#3b82f6" [style.width.%]="barPct(e[1], maxMetodo())"></div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
})
export class ReportesPage {
  private api = inject(ApiService);
  desde = signal(''); hasta = signal('');
  data = signal<{ totalVentas:number; totalEgresos:number; totalExtracciones:number; resultado:number; porCategoria:Record<string,number>; porMetodoPago:Record<string,number>; cantidadMovimientos:number }|null>(null);
  loading = signal(false); error = signal<string|null>(null);
  pesos = pesos;

  cargar(){
    if(!this.desde() || !this.hasta()) { this.error.set('Elegí desde y hasta'); return; }
    this.loading.set(true); this.error.set(null);
    this.api.getResumen(this.desde(), this.hasta()).subscribe({
      next: res => { if(!res.ok) this.error.set(res.error.message); else this.data.set(res.data); this.loading.set(false); },
      error: e => { this.error.set(e.error?.error?.message ?? e.message); this.loading.set(false); }
    });
  }

  entries(o: Record<string,number>): [string,number][] { return o ? Object.entries(o).sort((a,b)=>b[1]-a[1]) : []; }
  maxCat(){ const v = this.entries(this.data()?.porCategoria ?? {}).map(e=>e[1]); return Math.max(...v,1); }
  maxMetodo(){ const v = this.entries(this.data()?.porMetodoPago ?? {}).map(e=>e[1]); return Math.max(...v,1); }
  barPct(v:number, max:number){ return Math.round((v/max)*100); }
}
