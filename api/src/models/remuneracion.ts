import pool from "../utils/database";
import { _verificarTabla, _obtenerTodos, _insertarRemuneracion } from "../queries/remuneracion";
import { Remuneracion } from "../interfaces/remuneracion";

export const verificarTablaExiste = async (): Promise<boolean> => {
  const result = await pool.query(_verificarTabla);
  return result.rows[0].exists;
};

export const obtenerTodos = async (): Promise<Remuneracion[]> => {
  const result = await pool.query(_obtenerTodos);
  return result.rows;
};

export const insertarRemuneracion = async (datos: Remuneracion): Promise<Remuneracion | null> => {
  const values = [
    datos.numero,
    datos.rut,
    datos.apellido_paterno,
    datos.apellido_materno,
    datos.nombres,
    datos.cargo,
    datos.unidad_negocio,
    datos.tipo_contrato,
    datos.fecha_inicio_contrato,
    datos.fecha_termino_contrato,
    datos.tipo_jornada,
    datos.afp_nombre,
    datos.salud_nombre,
    datos.dias_trabajados,
    datos.dias_licencia,
    datos.sueldo_base_contrato,
    datos.colacion_contrato,
    datos.movilizacion_contrato,
    datos.sueldo_base,
    datos.gratificacion,
    datos.bono_produccion,
    datos.bono_venta,
    datos.bono_navidad,
    datos.bono_anual_imponible,
    datos.bono_imponible,
    datos.aguinaldo_imponible,
    datos.colacion_real,
    datos.movilizacion_real,
    datos.asignacion_movil,
    datos.movilizacion_2,
    datos.num_cargas,
    datos.monto_cargas,
    datos.afp_monto,
    datos.salud_monto,
    datos.adicional_salud,
    datos.seguro_cesantia,
    datos.apv,
    datos.impuesto_unico,
    datos.anticipo,
    datos.prestamo_ccaf,
    datos.prestamo_empresa,
    datos.retencion_adicional_ley_21252,
    datos.base_imponible,
    datos.total_tributable,
    datos.total_haberes_no_imp,
    datos.total_haberes,
    datos.total_descuentos,
    datos.liquido_a_pago,
  ];

  const result = await pool.query(_insertarRemuneracion, values);
  return (typeof result.rowCount === 'number' && result.rowCount > 0) ? result.rows[0] : null;
};