import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { pesos, fechaAR } from '../../core/format';
import type { CajaActualResponse } from '@caja/shared';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <h1 style="margin:0 0 16px">Dashboard</h1>

    @if (loading()) { <p>Cargando...</p> }
    @if (error()) { <div class="card" style="border-color:#fecaca;background:#fef2f2">{{ error() }}</div> }

    @if (data(); as d) {
      @if (!d.cierre) {
        <div class="card" style="text-align:center;padding:32px">
          <p>No hay caja abierta.</p>
          <button class="btn btn--primary" (click)="abrir()">Abrir caja</button>
        </div>
      } @else {
        <div class="grid-3">
          <div class="card kpi kpi--ok"><p>Vendido hoy</p><h2>{{ pesos(d.totales!.totalVentas) }}</h2><small>Resultado {{ pesos(d.totales!.resultadoDia) }}</small></div>
          <div class="card kpi kpi--danger"><p>Gastado hoy</p><h2>{{ pesos(d.totales!.totalEgresos) }}</h2><small>Extracciones {{ pesos(d.totales!.totalExtracciones) }}</small></div>
          <div class="card kpi kpi--warn"><p>Efectivo esperado</p><h2>{{ pesos(d.totales!.efectivoEsperado) }}</h2><small>Saldo inicial {{ pesos(d.cierre.saldoInicial) }}</small></div>
        </div>

        <div style="display:flex;gap:8px;margin:16px 0">
          <a routerLink="/movimientos" class="btn btn--primary">ABM movimientos</a>
          <a routerLink="/cierre" class="btn">Ir a cierres</a>
          <a routerLink="/mensual" class="btn">Ver mensual</a>
        </div>

        <div class="card">
          <h3 style="margin:0 0 12px">Movimientos de hoy ({{ d.movimientos.length }}) — más recientes primero</h3>
          <table>
            <thead><tr><th>Hora</th><th>Tipo</th><th>Categoría</th><th>Método</th><th style="text-align:right">Monto</th></tr></thead>
            <tbody>
              @for (m of d.movimientos; track m._id) {
                <tr>
                  <td>{{ fechaAR(m.fecha) }}</td>
                  <td><span class="badge badge--{{m.tipo}}">{{ m.tipo }}</span></td>
                  <td>{{ m.categoria }}</td>
                  <td>{{ m.metodoPago }}</td>
                  <td style="text-align:right;font-weight:700;color:{{m.tipo==='EGRESO'||m.tipo==='EXTRACCION'?'#dc2626':'#16a34a'}}">{{ (m.tipo==='EGRESO'||m.tipo==='EXTRACCION'?'−':'') + pesos(m.monto) }}</td>
                </tr>
              }
              @if (d.movimientos.length===0) { <tr><td colspan="5" style="text-align:center;opacity:0.6">Sin movimientos</td></tr> }
            </tbody>
          </table>
        </div>
      }
    }
  `,
})
export class DashboardPage implements OnInit {
  private api = inject(ApiService);
  data = signal<CajaActualResponse | null>(null);
  loading = signal(false);
  error = signal<string|null>(null);
  pesos = pesos; fechaAR = fechaAR;

  ngOnInit(){ this.cargar(); }

  cargar(){
    this.loading.set(true);
    this.api.getCajaActual().subscribe({
      next: res => { if(!res.ok) this.error.set(res.error.message); else this.data.set(res.data); this.loading.set(false); },
      error: e => { this.error.set(e.message); this.loading.set(false); }
    });
  }
  abrir(){
    const s = prompt('Saldo inicial en pesos (ej: 15000)');
    if(s===null) return;
    const centavos = Math.round(Number(s)*100);
    this.api.abrirCaja(centavos).subscribe({ next: _=> this.cargar(), error: e=> alert(e.error?.error?.message ?? e.message) });
  }
}
