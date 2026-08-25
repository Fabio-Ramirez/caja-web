import { Component, OnInit, signal, inject, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { pesos, fechaAR } from '../../core/format';
import type { CierreCaja, Movimiento } from '@caja/shared';

@Component({
  selector: 'app-cierre-detalle',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a routerLink="/cierres" class="btn" style="margin-bottom:12px;display:inline-block">← Volver</a>

    @if (loading()) { <p>Cargando...</p> }
    @if (error()) { <div class="card" style="background:#fef2f2">{{ error() }}</div> }

    @if (cierre(); as c) {
      <div class="card">
        <h2 style="margin:0">{{ fechaAR(c.fecha) }} — <span class="badge badge--{{c.estado}}">{{ c.estado }}</span></h2>
        <div class="grid-3" style="margin-top:12px">
          <div>Saldo inicial: <b>{{ pesos(c.saldoInicial) }}</b></div>
          <div>Ventas: <b>{{ pesos(c.totalVentas) }}</b></div>
          <div>Egresos: <b>{{ pesos(c.totalEgresos) }}</b></div>
          <div>Extracciones: <b>{{ pesos(c.totalExtracciones) }}</b></div>
          <div>Resultado: <b>{{ pesos(c.resultadoDia) }}</b></div>
          <div>Esperado: <b>{{ pesos(c.efectivoEsperado) }}</b> · Contado: <b>{{ pesos(c.efectivoContado) }}</b> · Dif: <b [class]="c.diferencia!=null?(c.diferencia!>=0?'diff--pos':'diff--neg'):''">{{ pesos(c.diferencia) }}</b></div>
        </div>
        @if (c.observaciones) { <p style="margin-top:8px"><i>{{ c.observaciones }}</i></p> }
        @if (c.estado==='CERRADO') { <button class="btn" style="margin-top:12px" (click)="reabrir(c._id)">Reabrir caja</button> }
      </div>

      <div class="card" style="margin-top:16px;overflow:auto">
        <h3 style="margin:0 0 12px">Movimientos ({{ movimientos().length }})</h3>
        <table>
          <thead><tr><th>Hora</th><th>Tipo</th><th>Categoría</th><th>Método</th><th>Descripción</th><th style="text-align:right">Monto</th></tr></thead>
          <tbody>
            @for (m of movimientos(); track m._id) {
              <tr>
                <td>{{ fechaAR(m.fecha) }}</td>
                <td><span class="badge badge--{{m.tipo}}">{{ m.tipo }}</span></td>
                <td>{{ m.categoria }}</td>
                <td>{{ m.metodoPago }}</td>
                <td>{{ m.descripcion || '—' }}</td>
                <td style="text-align:right;font-weight:700">{{ pesos(m.monto) }}</td>
              </tr>
            }
            @if (movimientos().length===0) { <tr><td colspan="6" style="text-align:center;opacity:0.6">Sin movimientos</td></tr> }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class CierreDetallePage implements OnInit {
  @Input() id!: string;
  private api = inject(ApiService);
  cierre = signal<CierreCaja|null>(null);
  movimientos = signal<Movimiento[]>([]);
  loading = signal(false);
  error = signal<string|null>(null);
  pesos = pesos; fechaAR = fechaAR;

  ngOnInit(){ this.cargar(); }
  cargar(){
    this.loading.set(true);
    this.api.getCierre(this.id).subscribe({
      next: res => {
        if(!res.ok) this.error.set(res.error.message);
        else { this.cierre.set(res.data.cierre); this.movimientos.set(res.data.movimientos); }
        this.loading.set(false);
      },
      error: e=> { this.error.set(e.message); this.loading.set(false); }
    });
  }
  reabrir(id: string){
    this.api.reabrirCaja(id).subscribe({ next: _=> this.cargar(), error: e=> alert(e.error?.error?.message ?? e.message) });
  }
}
