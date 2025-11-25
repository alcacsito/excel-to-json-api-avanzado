import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";

import { setSecurityHeaders } from "./middlewares/setSecurityHeaders";
import { allowedOrigins } from "./middlewares/allowedOrigins";
import handlerResponse from "./middlewares/handlerResponse";
import handlerRequest from "./middlewares/handlerRequest";
import handlerError from "./middlewares/handlerError";

import createLogger from "./utils/logger";

import * as routers from "./routes";


/*
const corsOptions = {
  preflightContinue: false,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) => {
    if (process.env.NODE_ENV === "development") {
      callback(null, true);
    } else {
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        createLogger.error({
          controller: "CORS",
          error: "Not allowed by CORS, origin: " + origin,
        });
        callback(null, false);
      }
    }
  },
  credentials: true,
};

esto sirve para bloquear las urls que pueden mandar peticiones
reactivar quitando el comentario cuaando se quiera bloquear que urls pueden acceder desde allowedOrigins.ts
*/

const routerMappings = [
  { path: "/", router: routers.ExcelRouter },
  { path: "/clientes", router: routers.ClientesRouter },
  { path: "/libros", router: routers.LibroRouter },
];

function initializeRoutes(server: Express) {
  routerMappings.forEach((router) => {
    server.use(router.path, router.router, handlerError);
  });

  server.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && err.message.includes("JSON")) {
      return res.status(400).json({ 
        success: false,
        data: null,
        error: "Json Request Format is invalid" 
      });
    }

    return res.status(500).json({ 
      success: false,
      data: null,
      error: "Internal server error" 
    });
  });
}

const server = express();

// este server.use permite que cualquier url mande peticiones (inseguro) eliminar cuando se vaya a poner urls especificas
server.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "id"],
    credentials: true,
  })
);

server.use(setSecurityHeaders);
server.use(express.json());
//server.use(cors(corsOptions)); reactivar para urls precisas
server.use(express.urlencoded({ extended: false }));
server.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      },
    },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    frameguard: { action: "sameorigin" },
    xssFilter: true,
    noSniff: true,
    hsts: { maxAge: 31536000, includeSubDomains: true },
  })
);
server.use(handlerRequest);

initializeRoutes(server);

server.use(handlerError);
server.use(handlerResponse);

export default server;