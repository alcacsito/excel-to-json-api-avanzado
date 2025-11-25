export interface Venta {
  fecha: string | null;
  numero: number;
  rut: string | null;
  nombre: string | null;
  exento: number;
  neto: number;
  iva: number;
  otros: number;
  total: number;

}