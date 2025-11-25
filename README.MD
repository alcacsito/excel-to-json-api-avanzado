# Sistema de Procesamiento Flexible de Libros Contables (Excel a PostgreSQL)

Este proyecto permite a empresas y contadores cargar archivos Excel de distintos formatos (remuneraciones, ventas, compras, honorarios, etc.), mapear columnas de manera flexible y almacenar los datos en una base de datos PostgreSQL, todo desde una interfaz web simple.

## Características principales

- **Frontend HTML/JS**: Interfaz para subir archivos, seleccionar cliente, libro, y mapear columnas arrastrando y asignando tipo de dato.
- **Backend Node.js/Express (TypeScript)**: Procesa el Excel, valida y convierte los datos según el tipo definido por el usuario, y los inserta en la tabla correspondiente.
- **Validación inteligente**: Solo se insertan filas donde el primer campo (definido por el usuario) no está vacío y cumple el tipo de dato esperado (fecha, número, texto, etc). Los demás campos pueden estar vacíos.
- **Multi-cliente**: Cada registro queda asociado a un cliente.
- **Soporte multi-tabla**: Remuneraciones, ventas, compras, honorarios, etc. El sistema detecta y crea columnas automáticamente si no existen.
- **CRUD de clientes**: Alta, edición y listado de clientes desde la web.
- **Logs y manejo de errores robusto**.

## Instalación y uso

1. **Clona el repositorio**

```bash
git clone <url-del-repo>
cd <carpeta-del-proyecto>
```

2. **Instala dependencias**

```bash
yarn install
```

3. **Configura la base de datos**

- Debes tener PostgreSQL corriendo y crear una base de datos.
- Configura la conexión en `api/src/utils/config.ts` o usando variables de entorno.

4. **Compila el backend**

```bash
yarn build
```

5. **Ejecuta en modo desarrollo**

```bash
yarn dev
```

6. **Ejecuta en producción**

```bash
yarn start
```

7. **Accede al frontend**

Abre `index.html` o `excel.html` en tu navegador. Si usas un servicio remoto (Render, Railway, etc), reemplaza la URL `localhost:3000` por la URL de tu backend.

## Estructura del proyecto

- `index.html` — Página de inicio y navegación.
- `excel.html` — Subida flexible de Excel, mapeo de columnas, selección de cliente/libro.
- `clientes.html` / `crear_cliente.html` — Gestión de clientes.
- `api/` — Backend Express/TypeScript.
  - `src/controllers/uploadFlexible.ts` — Lógica principal de procesamiento flexible.
  - `src/controllers/clientes.ts` — CRUD de clientes.
  - `src/controllers/libroContable.ts` — Listado de libros.
  - `src/utils/` — Helpers, conexión DB, logger, etc.

## Validación de datos

- El usuario define el tipo de dato esperado para cada campo (text, integer, numeric, date).
- El backend valida que el primer campo de cada fila no esté vacío y cumpla el tipo esperado.
- Si no cumple, la fila se descarta automáticamente.
- Los demás campos pueden estar vacíos.

## Despliegue

- Puede desplegarse en servicios como Render, Railway, Heroku, etc.
- Recuerda exponer el puerto 3000 o el que definas en tu configuración.
- Cambia la URL del frontend para apuntar a la API remota si no es local.

## Notas

- El sistema está pensado para ser flexible y soportar distintos formatos de Excel sin requerir cambios de código.
- Si tienes dudas sobre el mapeo de columnas o validaciones, revisa el archivo `excel.html` y los mappings por defecto.

---

¡Contribuciones y mejoras son bienvenidas!

att: santiago moreno
