export const _verificarTabla = `
  SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_name = 'LIBRO DE REMUNERACIONES'
    AND table_schema = 'public'
  );
`;

export const _obtenerTodos = `
  SELECT * FROM "LIBRO DE REMUNERACIONES" 
  ORDER BY id ASC;
`;

export const _insertarRemuneracion = `
  INSERT INTO "LIBRO DE REMUNERACIONES" (
    numero, rut, apellido_paterno, apellido_materno, nombres, cargo, unidad_negocio,
    tipo_contrato, fecha_inicio_contrato, fecha_termino_contrato, tipo_jornada,
    "n_afp", "n_salud", dias_trabajados, dias_licencia, 
    sueldo_base_contrato, colacion_contrato, movilizacion_contrato,
    sueldo_base, gratificacion, bono_produccion, bono_venta, bono_navidad, 
    bono_anual_imponible, bono_imponible, aguinaldo_imponible,
    colacion, movilizacion, asignacion_movil, movilizacion_2,
    num_cargas_familiares, cargas_familiares,
    afp, salud, adicional_salud, seguro_cesantia, apv, impuesto_unico,
    anticipo, ccaf_prestamo, prestamo_empresa, retencion_adicional_ley_21252,
    base_imponible, total_tributable, total_haberes_no_imp, total_haberes, 
    total_descuentos, liquido_a_pago
  ) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
    $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29,
    $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40, $41, $42, $43, 
    $44, $45, $46, $47, $48
  ) RETURNING *;
`;