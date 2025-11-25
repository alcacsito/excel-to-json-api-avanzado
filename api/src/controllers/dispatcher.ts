import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import * as RemuneracionController from "./excel";
import * as VentasController from "./Ventas";
import * as HonorariosController from "./honorarios";
import * as ComprasController from "./compras";

// Dispatcher para verificar existencia de tabla según 'libro' query param
export const verificarTabla = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const libro = String(req.query.libro || "").toLowerCase();
    if (libro === "ventas") {
      return await VentasController.verificarTabla(req, res, next);
    }

    // Por defecto tratar como remuneraciones
    if (libro === "remuneraciones" || libro === "") {
      return await RemuneracionController.verificarTabla(req, res, next);
    }

    if (libro === "honorarios") {
      return await HonorariosController.verificarTabla(req, res, next);
    }

    if (libro === "compras") {
      return await ComprasController.verificarTabla(req, res, next);
    }

    return next(boom.badRequest("Parámetro 'libro' no válido"));
  } catch (err: any) {
    return next(boom.badImplementation(err.message));
  }
};

// Dispatcher para procesar excel según field 'libro' en form-data
export const procesarExcel = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // multer deja campos de texto en req.body
    const libro = String((req.body && req.body.libro) || "").toLowerCase();

    if (libro === "ventas") {
      return await VentasController.procesarExcel(req, res, next);
    }

    if (libro === "remuneraciones" || libro === "") {
      return await RemuneracionController.procesarExcel(req, res, next);
    }

    if (libro === "honorarios") {
      return await HonorariosController.procesarExcel(req, res, next);
    }

    if (libro === "compras") {
      return await ComprasController.procesarExcel(req, res, next);
    }

    return next(boom.badRequest("Parámetro 'libro' no válido"));
  } catch (err: any) {
    return next(boom.badImplementation(err.message));
  }
};

export default { verificarTabla, procesarExcel };
