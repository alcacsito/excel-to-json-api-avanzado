import { Router } from "express";
import * as ClientesController from "../controllers/clientes";

const ClientesRouter = Router();

// Obtener todos los clientes
ClientesRouter.get("/", ClientesController.obtenerTodos);

// Crear cliente
ClientesRouter.post("/", ClientesController.crearCliente);

// Actualizar cliente
ClientesRouter.put("/:id", ClientesController.actualizarCliente);

export default ClientesRouter;
