// Funciones de limpieza y validación de datos de Excel

export function limpiarFecha(valor: any): string | null {
  if (!valor) return null;
  
  // Caso texto DD/MM/YYYY
  if (typeof valor === 'string' && valor.includes('/')) {
    const partes = valor.split('/');
    if (partes.length === 3) {
      const [dia, mes, anio] = partes;
      return `${anio}-${mes}-${dia}`;
    }
  }

  // Caso número serial Excel
  if (typeof valor === 'number') {
    const fechaJS = new Date(Math.round((valor - 25569) * 86400 * 1000));
    return fechaJS.toISOString().split('T')[0];
  }
  return null;
}

export function limpiarNumero(valor: any): number {
  if (!valor) return 0;
  // Elimina puntos, comas y símbolos, deja solo números y guión negativo
  const numeroLimpio = String(valor).replace(/[^0-9-]/g, '');
  const numero = parseInt(numeroLimpio, 10);
  return isNaN(numero) ? 0 : numero;
}

export function limpiarTexto(valor: any): string | null {
  if (!valor) return null;
  return String(valor).trim();
}