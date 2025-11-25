export interface Honorario {
  rut: string | null;
  nombre: string | null;
  numero: number;
  unidad_negocio: string | null;
  fecha: string | null;
  monto: number;
  retencion: number;
  retencion_adicional: number;
  liquido: number;
  comentarios: string | null;
}
