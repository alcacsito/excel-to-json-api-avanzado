import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import XLSX from "xlsx";
import fs from "fs/promises";
import pool from "../utils/database";
import sendResponse from "../utils/sendResponse";
import { limpiarFecha, limpiarNumero, limpiarTexto } from "../utils/helpers";
import * as RemuneracionModel from "../models/remuneracion";
import { Remuneracion } from "../interfaces/remuneracion";

export const verificarTabla = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const existe = await RemuneracionModel.verificarTablaExiste();
    sendResponse(req, res, { existe });
  } catch (e: any) {
    return next(boom.badImplementation(e.message));
  }
};

export const procesarExcel = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.file) {
    return next(boom.badRequest("No se envió ningún archivo"));
  }

  const client = await pool.connect();

  try {
    // 1. Verificar que la tabla existe
    const tablaExiste = await RemuneracionModel.verificarTablaExiste();
    if (!tablaExiste) {
      return next(boom.notFound("La tabla 'LIBRO DE REMUNERACIONES' no existe en la base de datos"));
    }

    // 2. Leer y procesar Excel
    const workbook = XLSX.readFile(req.file.path);
    const primeraHoja = workbook.SheetNames[0];
    const hoja = workbook.Sheets[primeraHoja];
    let datosCrudos = XLSX.utils.sheet_to_json(hoja, { range: 5 });

    // Ignorar última fila (totales)
    if (datosCrudos.length > 0) datosCrudos.pop();

    // 3. Limpiar datos
    const datosLimpios: Remuneracion[] = datosCrudos.map((fila: any) => {
      return {
        numero: limpiarNumero(fila['#']),
        rut: limpiarTexto(fila['R.U.T.'] || fila['RUT']),
        apellido_paterno: limpiarTexto(fila['APELLIDO PATERNO']),
        apellido_materno: limpiarTexto(fila['APELLIDO MATERNO']),
        nombres: limpiarTexto(fila['NOMBRES']),
        cargo: limpiarTexto(fila['CARGO']),
        unidad_negocio: limpiarTexto(fila['UNIDAD NEGOCIO']),
        tipo_contrato: limpiarTexto(fila['TIPO DE CONTRATO']),
        fecha_inicio_contrato: limpiarFecha(fila['FECHA DE INICIO CONTRATO']),
        fecha_termino_contrato: limpiarFecha(fila['FECHA DE TERMINO CONTRATO']),
        tipo_jornada: limpiarTexto(fila['TIPO DE JORNADA']),
        afp_nombre: limpiarTexto(fila['N. AFP']),
        salud_nombre: limpiarTexto(fila['N. SALUD']),
        dias_trabajados: limpiarNumero(fila['DIAS TRABAJADOS']),
        dias_licencia: limpiarNumero(fila['DIAS LICENCIA']),
        sueldo_base_contrato: limpiarNumero(fila['SUELDO BASE CONTRATO']),
        colacion_contrato: limpiarNumero(fila['COLACION CONTRATO']),
        movilizacion_contrato: limpiarNumero(fila['MOVILIZACION CONTRATO']),
        sueldo_base: limpiarNumero(fila['SUELDO BASE']),
        gratificacion: limpiarNumero(fila['GRATIFICACION']),
        bono_produccion: limpiarNumero(fila['BONO PRODUCCIÓN']),
        bono_venta: limpiarNumero(fila['BONO VENTA']),
        bono_navidad: limpiarNumero(fila['BONO NAVIDAD']),
        bono_anual_imponible: limpiarNumero(fila['BONO ANUAL IMPONIBLE']),
        bono_imponible: limpiarNumero(fila['BONO IMPONIBLE']),
        aguinaldo_imponible: limpiarNumero(fila['AGUINALDO IMPONIBLE']),
        colacion_real: limpiarNumero(fila['COLACION']),
        movilizacion_real: limpiarNumero(fila['MOVILIZACION']),
        asignacion_movil: limpiarNumero(fila['ASIGNACION MOVIL']),
        movilizacion_2: limpiarNumero(fila['MOVILIZACIÓN 2']),
        num_cargas: limpiarNumero(fila['NUM. CARGAS FAMILIARES']),
        monto_cargas: limpiarNumero(fila['CARGAS FAMILIARES']),
        afp_monto: limpiarNumero(fila['AFP']),
        salud_monto: limpiarNumero(fila['SALUD']),
        adicional_salud: limpiarNumero(fila['ADICIONAL SALUD']),
        seguro_cesantia: limpiarNumero(fila['SEGURO CESANTIA']),
        apv: limpiarNumero(fila['1. APV']),
        impuesto_unico: limpiarNumero(fila['IMPUESTO UNICO']),
        anticipo: limpiarNumero(fila['ANTICIPO']),
        prestamo_ccaf: limpiarNumero(fila['CCAF PRESTAMO']),
        prestamo_empresa: limpiarNumero(fila['PRESTAMO EMPRESA']),
        retencion_adicional_ley_21252: limpiarNumero(fila['RETENCIÓN ADICIONAL LEY 21252']),
        base_imponible: limpiarNumero(fila['BASE IMPONIBLE']),
        total_tributable: limpiarNumero(fila['TOTAL TRIBUTABLE']),
        total_haberes_no_imp: limpiarNumero(fila['TOTAL HABERES NO IMP']),
        total_haberes: limpiarNumero(fila['TOTAL HABERES']),
        total_descuentos: limpiarNumero(fila['TOTAL DESCUENTOS']),
        liquido_a_pago: limpiarNumero(fila['LIQUIDO A PAGO']) || limpiarNumero(fila['LIQUIDO PAGO']),
      };
    });

    // 4. Iniciar transacción
    await client.query('BEGIN');

    const filasInsertadas: any[] = [];

    for (const dato of datosLimpios) {
      const resultado = await RemuneracionModel.insertarRemuneracion(dato);
      if (resultado) {
        filasInsertadas.push(resultado);
      }
    }

    // 5. Verificación (primeros 20)
    const limiteVerificacion = Math.min(20, filasInsertadas.length);
    let todoCorrecto = true;

    for (let i = 0; i < limiteVerificacion; i++) {
      const original = datosLimpios[i];
      const insertado = filasInsertadas[i];

      if (original.rut !== insertado.rut || original.liquido_a_pago !== parseInt(insertado.liquido_a_pago)) {
        todoCorrecto = false;
        break;
      }
    }

    if (todoCorrecto) {
      await client.query('COMMIT');
      
      // Eliminar archivo temporal
      try {
        await fs.unlink(req.file.path);
      } catch (err) {
        console.error('Error eliminando archivo temporal:', err);
      }

      // Obtener todos los datos
      const finalResult = await RemuneracionModel.obtenerTodos();
      
      sendResponse(req, res, {
        mensaje: 'Proceso completado exitosamente',
        total_procesado: filasInsertadas.length,
        datos: finalResult
      });
    } else {
      await client.query('ROLLBACK');
      return next(boom.badImplementation("Error de verificación: Los datos no coinciden."));
    }

  } catch (err: any) {
    await client.query('ROLLBACK');
    return next(boom.badImplementation("Error procesando datos: " + err.message));
  } finally {
    client.release();
  }
};