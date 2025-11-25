import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import * as ClientesModel from "../models/clientes";
import sendResponse from "../utils/sendResponse";
import { Cliente } from "../interfaces/cliente";

export const obtenerTodos = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existe = await ClientesModel.verificarTablaExiste();
    if (!existe) {
      return next(boom.notFound("La tabla 'CLIENTE' no existe en la base de datos"));
    }

    const clientes = await ClientesModel.obtenerTodos();
    sendResponse(req, res, { clientes });
  } catch (err: any) {
    return next(boom.badImplementation(err.message));
  }
};

export const crearCliente = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const payload: Cliente = {
      nombre: req.body.nombre ?? null,
      rut: req.body.rut ?? null,
      empresa: req.body.empresa ?? null,
    };

    const creado = await ClientesModel.insertarCliente(payload);
    if (!creado) return next(boom.badImplementation("No se pudo crear el cliente"));
    sendResponse(req, res, { cliente: creado }, 201);
  } catch (err: any) {
    return next(boom.badImplementation(err.message));
  }
};

export const actualizarCliente = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = Number(req.params.id);
    if (!id) return next(boom.badRequest("Id de cliente inválido"));

    const payload: Cliente = {
      nombre: req.body.nombre ?? null,
      rut: req.body.rut ?? null,
      empresa: req.body.empresa ?? null,
    };

    const actualizado = await ClientesModel.actualizarCliente(id, payload);
    if (!actualizado) return next(boom.notFound("Cliente no encontrado o no actualizado"));
    sendResponse(req, res, { cliente: actualizado });
  } catch (err: any) {
    return next(boom.badImplementation(err.message));
  }
};

export default { obtenerTodos, crearCliente, actualizarCliente };
