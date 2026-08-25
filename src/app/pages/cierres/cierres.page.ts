import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { pesos, fechaDia } from '../../core/format';
import type { CierreCaja } from '@caja/shared';

@Component({
  selector: 'app-cierres',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <h1 style="margin:0 0 16px">Historial de cierres</h1>

    <div class="card" style="display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin-bottom:16px">
      <label>Desde <input type="date" [value]="desde()" (change)="desde.set($any($event.target).value)" /></label>
      <label>Hasta <input type="date" [value]="hasta()" (change)="hasta.set($any($event.target).value)" /></label>
      <button class="btn btn--primary" (click)="cargar()">Filtrar</button>
      <button class="btn" (click)="limpiar()">Limpiar</button>
      <span style="margin-left:auto;opacity:0.6">{{ cierres().length }} cierres</span>
    </div>

    @if (loading()) { <p>Cargando...</p> }

    <div class="card" style="overflow:auto">
      <table>
        <thead>
          <tr>
            <th (click)="orden='fecha';dir=dir==='asc'?'desc':'asc'">Fecha ↕</th>
            <th>Estado</th>
            <th (click)="orden='ventas';dir=dir==='asc'?'desc':'asc'">Ventas ↕</th>
            <th>Egresos</th>
            <th>Extracciones</th>
            <th>Resultado</th>
            <th>Diferencia</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (c of ordenados(); track c._id) {
            <tr>
              <td>{{ fechaDia(c.fecha) }}</td>
              <td><span class="badge badge--{{c.estado}}">{{ c.estado }}</span></td>
              <td>{{ pesos(c.totalVentas) }}</td>
              <td>{{ pesos(c.totalEgresos) }}</td>
              <td>{{ pesos(c.totalExtracciones) }}</td>
              <td>{{ pesos(c.resultadoDia) }}</td>
              <td [class]="c.diferencia != null ? (c.diferencia! >=0 ? 'diff--pos' : 'diff--neg') : ''">{{ pesos(c.diferencia) }}</td>
              <td><a [routerLink]="['/cierres', c._id]">Ver</a></td>
            </tr>
          }
          @if (cierres().length===0 && !loading()) { <tr><td colspan="8" style="text-align:center;opacity:0.6">Sin cierres en el rango</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class CierresPage implements OnInit {
  private api = inject(ApiService);
  cierres = signal<CierreCaja[]>([]);
  loading = signal(false);
  desde = signal(''); hasta = signal('');
  orden: 'fecha'|'ventas' = 'fecha'; dir: 'asc'|'desc' = 'desc';
  pesos = pesos; fechaDia = fechaDia;

  ngOnInit(){ this.cargar(); }

  cargar(){
    this.loading.set(true);
    this.api.getCierres(this.desde()||undefined, this.hasta()||undefined).subscribe({
      next: res => { if(res.ok) this.cierres.set(res.data); this.loading.set(false); },
      error: _=> this.loading.set(false)
    });
  }
  limpiar(){ this.desde.set(''); this.hasta.set(''); this.cargar(); }

  ordenados(): CierreCaja[] {
    const arr = [...this.cierres()];
    arr.sort((a,b)=>{
      let va: number, vb: number;
      if(this.orden==='ventas'){ va=a.totalVentas??-1; vb=b.totalVentas??-1; }
      else { va=new Date(a.fecha).getTime(); vb=new Date(b.fecha).getTime(); }
      return this.dir==='asc' ? va-vb : vb-va;
    });
    return arr;
  }
}
