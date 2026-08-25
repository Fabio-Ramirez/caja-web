import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { ApiResponse, CajaActualResponse, CierreCaja, Movimiento, ResumenMensualResponse, ReporteAnualResponse } from '@caja/shared';

const API = 'http://localhost:3000';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  getCajaActual() {
    return this.http.get<ApiResponse<CajaActualResponse>>(`${API}/caja/actual`);
  }
  abrirCaja(saldoInicial: number) {
    return this.http.post<ApiResponse<CierreCaja>>(`${API}/caja/abrir`, { saldoInicial });
  }
  cerrarCaja(efectivoContado: number, observaciones?: string | null) {
    return this.http.post<ApiResponse<CierreCaja>>(`${API}/caja/cerrar`, { efectivoContado, observaciones });
  }
  reabrirCaja(id: string) {
    return this.http.post<ApiResponse<CierreCaja>>(`${API}/caja/${id}/reabrir`, {});
  }
  getCierres(desde?: string, hasta?: string) {
    let p = new HttpParams();
    if (desde) p = p.set('desde', desde);
    if (hasta) p = p.set('hasta', hasta);
    return this.http.get<ApiResponse<CierreCaja[]>>(`${API}/cierres`, { params: p });
  }
  getCierre(id: string) {
    return this.http.get<ApiResponse<{ cierre: CierreCaja; movimientos: Movimiento[] }>>(`${API}/cierres/${id}`);
  }
  getMovimientos(q: Record<string,string|undefined>={}) {
    let p = new HttpParams();
    for (const [k,v] of Object.entries(q)) if(v) p=p.set(k,v);
    return this.http.get<ApiResponse<Movimiento[]>>(`${API}/movimientos`, { params: p });
  }
  crearMovimiento(b: { tipo:string; monto:number; metodoPago:string; categoria:string; descripcion?:string|null; fecha?:string }) {
    return this.http.post<ApiResponse<Movimiento>>(`${API}/movimientos`, b);
  }
  patchMovimiento(id: string, b: Record<string,unknown>) {
    return this.http.patch<ApiResponse<Movimiento>>(`${API}/movimientos/${id}`, b);
  }
  deleteMovimiento(id: string) {
    return this.http.delete<ApiResponse<{ok:boolean}>>(`${API}/movimientos/${id}`);
  }
  getResumen(desde: string, hasta: string) {
    return this.http.get<ApiResponse<{ totalVentas:number; totalEgresos:number; totalExtracciones:number; resultado:number; porCategoria:Record<string,number>; porMetodoPago:Record<string,number>; cantidadMovimientos:number }>>(`${API}/reportes/resumen`, { params: new HttpParams().set('desde',desde).set('hasta',hasta) });
  }
  getMensual(anio:number, mes:number) {
    return this.http.get<ApiResponse<ResumenMensualResponse>>(`${API}/reportes/mensual`, { params: new HttpParams().set('anio',anio).set('mes',mes) as unknown as HttpParams });
  }
  getAnual(anio:number) {
    return this.http.get<ApiResponse<ReporteAnualResponse>>(`${API}/reportes/anual`, { params: new HttpParams().set('anio',anio) as unknown as HttpParams });
  }
}
