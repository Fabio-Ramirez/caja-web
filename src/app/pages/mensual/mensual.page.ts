import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { pesos, toCsv, descargarCsv } from '../../core/format';
import type { ResumenMensualResponse } from '@caja/shared';

@Component({
  selector: 'app-mensual',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <h1 style="margin:0">Resumen mensual</h1>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
        <button class="btn" (click)="cambiar(-1)">←</button>
        <span style="font-weight:700;min-width:140px;text-align:center">{{ titulo() }}</span>
        <button class="btn" (click)="cambiar(1)">→</button>
      </div>
      <button class="btn btn--primary" (click)="exportarCsv()" [disabled]="!data()">Exportar CSV</button>
    </div>

    @if (loading()) { <p>Cargando...</p> }
    @if (error()) { <div class="card" style="background:#fef2f2;margin-top:12px">{{ error() }}</div> }

    @if (data(); as d) {
      @if (d.totales.diasAbiertos>0) {
        <div class="card" style="background:#fef3c7;margin-top:12px">⚠️ Hay {{ d.totales.diasAbiertos }} día(s) con caja ABIERTA. El mes no está completo.</div>
      }

      <div class="grid-2" style="margin-top:16px">
        <!-- Tabla día por día -->
        <div class="card" style="overflow:auto">
          <table>
            <thead><tr><th>Fecha</th><th style="text-align:right">Ventas</th><th style="text-align:right">Egresos</th><th style="text-align:right">Extracc.</th><th style="text-align:right">Resultado</th><th style="text-align:right">Diferencia</th><th>Estado</th></tr></thead>
            <tbody>
              @for (dia of d.dias; track dia.fecha) {
                <tr>
                  <td>{{ dia.fecha }}</td>
                  <td style="text-align:right">{{ pesos(dia.totalVentas) }}</td>
                  <td style="text-align:right">{{ pesos(dia.totalEgresos) }}</td>
                  <td style="text-align:right">{{ pesos(dia.totalExtracciones) }}</td>
                  <td style="text-align:right;font-weight:700;color:{{dia.resultadoDia>=0?'#16a34a':'#dc2626'}}">{{ pesos(dia.resultadoDia) }}</td>
                  <td style="text-align:right" [class]="dia.diferencia!=null?(dia.diferencia!>=0?'diff--pos':'diff--neg'):''">{{ pesos(dia.diferencia) }}</td>
                  <td><span class="badge badge--{{dia.estado}}">{{ dia.estado }}</span></td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td>TOTAL</td>
                <td style="text-align:right">{{ pesos(d.totales.totalVentas) }}</td>
                <td style="text-align:right">{{ pesos(d.totales.totalEgresos) }}</td>
                <td style="text-align:right">{{ pesos(d.totales.totalExtracciones) }}</td>
                <td style="text-align:right">{{ pesos(d.totales.resultado) }}</td>
                <td></td>
                <td>{{ d.totales.diasCerrados }}/{{ d.totales.diasTotales }}</td>
              </tr>
            </tfoot>
          </table>
          <p style="opacity:0.6;font-size:0.85rem;margin-top:8px">Promedio diario ventas: {{ pesos(d.totales.promedioDiarioVentas) }}
            @if (d.totales.mejorDia) { · Mejor {{ d.totales.mejorDia.fecha }} ({{ pesos(d.totales.mejorDia.totalVentas) }}) }
            @if (d.totales.peorDia) { · Peor {{ d.totales.peorDia.fecha }} ({{ pesos(d.totales.peorDia.totalVentas) }}) }
          </p>
        </div>

        <!-- Costado: desglose + gráfico -->
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card">
            <h3 style="margin:0 0 8px">Desglose por categoría</h3>
            <table>
              @for (e of entries(d.totales.porCategoria); track e[0]) {
                <tr><td>{{ e[0] }}</td><td style="text-align:right">{{ pesos(e[1]) }}</td></tr>
              }
              @if (entries(d.totales.porCategoria).length===0) { <tr><td style="opacity:0.6">Sin datos</td></tr> }
            </table>
          </div>
          <div class="card">
            <h3 style="margin:0 0 8px">Por método de pago</h3>
            <table>
              @for (e of entries(d.totales.porMetodoPago); track e[0]) {
                <tr><td>{{ e[0] }}</td><td style="text-align:right">{{ pesos(e[1]) }}</td></tr>
              }
            </table>
          </div>
          <div class="card">
            <h3 style="margin:0 0 12px">Ventas por día</h3>
            <div style="display:flex;align-items:end;gap:2px;height:120px">
              @for (dia of d.dias; track dia.fecha) {
                <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px">
                  <div class="bar" [style.height.px]="barH(dia.totalVentas, maxVentas())" [style.width.%]="90" [title]="dia.fecha + ': ' + pesos(dia.totalVentas)"></div>
                  <span style="font-size:0.6rem;transform:rotate(-45deg);white-space:nowrap">{{ dia.fecha.slice(8) }}</span>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class MensualPage implements OnInit {
  private api = inject(ApiService);
  anio = signal(new Date().getFullYear());
  mes = signal(new Date().getMonth()+1);
  data = signal<ResumenMensualResponse|null>(null);
  loading = signal(false); error = signal<string|null>(null);
  pesos = pesos;

  titulo = computed(()=> new Intl.DateTimeFormat('es-AR',{month:'long', year:'numeric'}).format(new Date(this.anio(), this.mes()-1, 1)));

  ngOnInit(){ this.cargar(); }

  cargar(){
    this.loading.set(true); this.error.set(null);
    this.api.getMensual(this.anio(), this.mes()).subscribe({
      next: res => { if(!res.ok) this.error.set(res.error.message); else this.data.set(res.data); this.loading.set(false); },
      error: e=> { this.error.set(e.error?.error?.message ?? e.message); this.loading.set(false); }
    });
  }
  cambiar(d: number){
    let m = this.mes()+d, a=this.anio();
    if(m<1){ m=12; a--; } if(m>12){ m=1; a++; }
    this.mes.set(m); this.anio.set(a); this.cargar();
  }
  entries(o: Record<string,number> | null | undefined): [string,number][] { return o ? Object.entries(o).sort((a,b)=>b[1]-a[1]) : []; }
  maxVentas(){ const v = this.data()?.dias.map(d=>d.totalVentas) ?? [0]; return Math.max(...v,1); }
  barH(v:number, max:number){ return Math.round((v/max)*100); }

  exportarCsv(){
    const d = this.data(); if(!d) return;
    const rows: string[][] = [
      ['Fecha','Ventas','Egresos','Extracciones','Resultado','Diferencia','Estado'],
      ...d.dias.map(x=>[x.fecha, String(x.totalVentas), String(x.totalEgresos), String(x.totalExtracciones), String(x.resultadoDia), String(x.diferencia ?? ''), x.estado]),
      ['TOTAL', String(d.totales.totalVentas), String(d.totales.totalEgresos), String(d.totales.totalExtracciones), String(d.totales.resultado), '', `${d.totales.diasCerrados}/${d.totales.diasTotales}`],
    ];
    descargarCsv(`mensual-${d.anio}-${String(d.mes).padStart(2,'0')}.csv`, toCsv(rows));
  }
}
