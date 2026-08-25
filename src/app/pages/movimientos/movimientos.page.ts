import { Component, OnInit, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { pesos, fechaAR } from '../../core/format';
import type { Movimiento } from '@caja/shared';

@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h1 style="margin:0 0 16px">Movimientos — ABM completo</h1>

    <!-- Filtros -->
    <div class="card" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end">
      <label>Desde <input type="date" [value]="desde()" (change)="desde.set($any($event.target).value)" /></label>
      <label>Hasta <input type="date" [value]="hasta()" (change)="hasta.set($any($event.target).value)" /></label>
      <label>Tipo
        <select [value]="tipo()" (change)="tipo.set($any($event.target).value)">
          <option value="">Todos</option><option>VENTA</option><option>EGRESO</option><option>EXTRACCION</option>
        </select>
      </label>
      <label>Categoría <input placeholder="PAN, PROVEEDOR..." [value]="categoria()" (input)="categoria.set($any($event.target).value)" /></label>
      <button class="btn btn--primary" (click)="cargar()">Filtrar</button>
      <button class="btn" (click)="limpiar()">Limpiar</button>
      <span style="margin-left:auto">{{ movs().length }} movimientos</span>
    </div>

    <!-- Alta -->
    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 12px">Nuevo movimiento</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:12px">
        <label>Monto $ <input type="number" placeholder="1500" [value]="nuevoMonto()" (input)="nuevoMonto.set($any($event.target).value)" /></label>
        <label>Tipo
          <select [value]="nuevoTipo()" (change)="nuevoTipo.set($any($event.target).value); actualizarCats()">
            <option>VENTA</option><option>EGRESO</option><option>EXTRACCION</option>
          </select>
        </label>
        <label>Método
          <select [value]="nuevoMetodo()" (change)="nuevoMetodo.set($any($event.target).value)">
            <option>EFECTIVO</option><option>TRANSFERENCIA</option><option>DEBITO</option><option>CREDITO</option><option>MERCADO_PAGO</option>
          </select>
        </label>
        <label>Categoría
          <select [value]="nuevoCat()" (change)="nuevoCat.set($any($event.target).value)">
            @for (c of cats(); track c) { <option [value]="c">{{ c }}</option> }
          </select>
        </label>
        <label style="grid-column: span 3">Descripción <input placeholder="opcional" [value]="nuevoDesc()" (input)="nuevoDesc.set($any($event.target).value)" /></label>
        <button class="btn btn--primary" style="align-self:end" (click)="crear()">Crear</button>
      </div>
      @if (formError()) { <p style="color:#dc2626;margin-top:8px">{{ formError() }}</p> }
    </div>

    @if (loading()) { <p>Cargando...</p> }

    <!-- Tabla editable -->
    <div class="card" style="margin-top:16px;overflow:auto">
      <table>
        <thead><tr><th>Fecha</th><th>Tipo</th><th>Categoría</th><th>Método</th><th>Descripción</th><th style="text-align:right">Monto</th><th></th></tr></thead>
        <tbody>
          @for (m of movs(); track m._id) {
            <tr>
              <td>{{ fechaAR(m.fecha) }}</td>
              <td>
                @if (editId()===m._id) {
                  <select [value]="editTipo()" (change)="editTipo.set($any($event.target).value)"><option>VENTA</option><option>EGRESO</option><option>EXTRACCION</option></select>
                } @else { <span class="badge badge--{{m.tipo}}">{{ m.tipo }}</span> }
              </td>
              <td>
                @if (editId()===m._id) { <input [value]="editCat()" (input)="editCat.set($any($event.target).value)" style="width:120px" /> }
                @else { {{ m.categoria }} }
              </td>
              <td>
                @if (editId()===m._id) {
                  <select [value]="editMetodo()" (change)="editMetodo.set($any($event.target).value)"><option>EFECTIVO</option><option>TRANSFERENCIA</option><option>DEBITO</option><option>CREDITO</option><option>MERCADO_PAGO</option></select>
                } @else { {{ m.metodoPago }} }
              </td>
              <td>
                @if (editId()===m._id) { <input [value]="editDesc()" (input)="editDesc.set($any($event.target).value)" /> }
                @else { {{ m.descripcion || '—' }} }
              </td>
              <td style="text-align:right">
                @if (editId()===m._id) { <input type="number" [value]="editMonto()" (input)="editMonto.set($any($event.target).value)" style="width:100px;text-align:right" /> }
                @else { {{ pesos(m.monto) }} }
              </td>
              <td style="white-space:nowrap">
                @if (editId()===m._id) {
                  <button class="btn btn--primary" (click)="guardar(m._id)">Guardar</button>
                  <button class="btn" (click)="editId.set(null)">Cancelar</button>
                } @else {
                  <button class="btn" (click)="empezarEdit(m)">Editar</button>
                  <button class="btn" style="color:#dc2626" (click)="eliminar(m._id)">Eliminar</button>
                }
              </td>
            </tr>
          }
          @if (movs().length===0 && !loading()) { <tr><td colspan="7" style="text-align:center;opacity:0.6">Sin movimientos</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class MovimientosPage implements OnInit {
  private api = inject(ApiService);
  movs = signal<Movimiento[]>([]);
  loading = signal(false);
  desde = signal(''); hasta = signal(''); tipo = signal(''); categoria = signal('');
  pesos = pesos; fechaAR = fechaAR;

  // nuevo
  nuevoMonto = signal(''); nuevoTipo = signal('VENTA'); nuevoMetodo = signal('EFECTIVO'); nuevoCat = signal('PAN'); nuevoDesc = signal('');
  cats = signal<string[]>(['PAN','FACTURAS','BIZCOCHITOS','TORTAS','OTROS']);
  formError = signal<string|null>(null);

  // edición inline
  editId = signal<string|null>(null);
  editTipo = signal(''); editCat = signal(''); editMetodo = signal(''); editDesc = signal(''); editMonto = signal('');

  maps: Record<string,string[]> = {
    VENTA: ['PAN','FACTURAS','BIZCOCHITOS','TORTAS','OTROS'],
    EGRESO: ['PROVEEDOR','INSUMOS','IMPUESTOS','MANTENIMIENTO','OTROS'],
    EXTRACCION: ['EXTRACCION'],
  };

  ngOnInit(){ this.cargar(); this.actualizarCats(); }

  actualizarCats(){
    const c = this.maps[this.nuevoTipo()] ?? [];
    this.cats.set(c);
    if(!c.includes(this.nuevoCat())) this.nuevoCat.set(c[0] ?? '');
  }

  cargar(){
    this.loading.set(true);
    this.api.getMovimientos({ desde: this.desde()||undefined, hasta: this.hasta()||undefined, tipo: this.tipo()||undefined, categoria: this.categoria()||undefined }).subscribe({
      next: res => { if(res.ok) this.movs.set(res.data); this.loading.set(false); },
      error: _=> this.loading.set(false)
    });
  }
  limpiar(){ this.desde.set(''); this.hasta.set(''); this.tipo.set(''); this.categoria.set(''); this.cargar(); }

  crear(){
    const montoPesos = Number(this.nuevoMonto());
    if(!montoPesos || montoPesos<=0){ this.formError.set('Monto inválido'); return; }
    this.formError.set(null);
    this.api.crearMovimiento({
      tipo: this.nuevoTipo(),
      monto: Math.round(montoPesos*100),
      metodoPago: this.nuevoMetodo(),
      categoria: this.nuevoCat(),
      descripcion: this.nuevoDesc()||null,
    }).subscribe({
      next: _=> { this.nuevoMonto.set(''); this.nuevoDesc.set(''); this.cargar(); },
      error: e=> this.formError.set(e.error?.error?.message ?? e.message)
    });
  }

  empezarEdit(m: Movimiento){
    this.editId.set(m._id);
    this.editTipo.set(m.tipo);
    this.editCat.set(m.categoria);
    this.editMetodo.set(m.metodoPago);
    this.editDesc.set(m.descripcion ?? '');
    this.editMonto.set(String(m.monto/100));
  }
  guardar(id: string){
    const patch: Record<string,unknown> = {};
    if(this.editTipo()) patch['tipo']=this.editTipo();
    if(this.editCat()) patch['categoria']=this.editCat();
    if(this.editMetodo()) patch['metodoPago']=this.editMetodo();
    patch['descripcion']=this.editDesc()||null;
    if(this.editMonto()) patch['monto']=Math.round(Number(this.editMonto())*100);
    this.api.patchMovimiento(id, patch).subscribe({
      next: _=> { this.editId.set(null); this.cargar(); },
      error: e=> alert(e.error?.error?.message ?? e.message)
    });
  }
  eliminar(id: string){
    if(!confirm('¿Eliminar movimiento?')) return;
    this.api.deleteMovimiento(id).subscribe({ next: _=> this.cargar(), error: e=> alert(e.error?.error?.message ?? e.message) });
  }
}
