export interface Compra {
	fecha: string | null;
	// Guardamos el número como texto para evitar problemas de rango en la BD
	numero: string | null;
	rut: string | null;
	nombre: string | null;
	exento: number;
	neto: number;
	iva: number;
	iva_no_rec: number;
	otros: number;
	total: number;
}

