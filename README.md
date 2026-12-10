# 📦 Gestión de Pedidos — Reto Técnico Fullstack Senior (.NET 9 + React)

Solución end-to-end al [reto técnico](docs/RETO.md): una API REST en **.NET 9** con arquitectura limpia, autenticación **JWT** y persistencia en **SQL Server** con **EF Core**, y una SPA en **React 19 + TypeScript + Tailwind CSS**.

| Capa | Tecnologías |
|---|---|
| Backend | .NET 9, ASP.NET Core Web API, EF Core 9 (SQL Server), FluentValidation, BCrypt, JWT Bearer, Polly, Serilog, Swagger |
| Frontend | React 19, TypeScript, Vite 6, React Router 7, Tailwind CSS 4 |
| Base de datos | SQL Server 2019+ / Express (migraciones automáticas) |
| Pruebas | xUnit, FluentAssertions, WebApplicationFactory (unitarias e integración) |
| Infra | Docker Compose (SQL Server + API + Web/nginx) |

---

## 🚀 Cómo ejecutar

### Opción A — Docker (todo en un comando)

Requisitos: Docker Desktop.

```bash
docker compose up --build
```

| Servicio | URL |
|---|---|
| Frontend | http://localhost:8080 |
| API | http://localhost:5080 |
| Health check | http://localhost:5080/health |
| SQL Server | `localhost,14330` (usuario `sa`, contraseña `Pedidos_Str0ng!Pass`) |

La API espera a que SQL Server esté sano, aplica las migraciones y carga los datos de ejemplo automáticamente. Puede cambiar los secretos con las variables de entorno `DB_PASSWORD` y `JWT_KEY`.

### Opción B — Local (desarrollo)

Requisitos: .NET SDK 9, Node.js 20+ y SQL Server (Express o Developer).

**1. Backend**

```bash
cd backend
dotnet run --project src/Pedidos.Api --launch-profile http
```

- API en http://localhost:5080 · Swagger en http://localhost:5080/swagger
- La cadena de conexión de desarrollo está en `backend/src/Pedidos.Api/appsettings.Development.json`
  (por defecto `Server=.\SQLEXPRESS;Database=PedidosDb;Trusted_Connection=True`). Ajústela a su instancia.
- La base de datos **se crea y migra automáticamente** al iniciar (`Database:MigrateOnStartup`).

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

- App en http://localhost:5173
- La URL de la API se configura en `frontend/.env` (`VITE_API_URL`, ver `.env.example`).

**3. Pruebas**

```bash
cd backend
dotnet test
```

### 👤 Usuarios de prueba

| Email | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@email.com` | `Admin123!` | Admin | CRUD completo (incluye eliminar) |
| `user@email.com` | `123456` | User | Listar, crear y editar (no puede eliminar) |

> La pantalla de login incluye botones para autocompletar estas credenciales.

---

## 🏗️ Arquitectura

```
backend/
├── src/
│   ├── Pedidos.Domain          # Entidades, enums, invariantes de negocio (sin dependencias)
│   ├── Pedidos.Application     # Casos de uso (servicios), DTOs, validaciones, puertos (interfaces)
│   ├── Pedidos.Infrastructure  # EF Core, repositorios, migraciones, JWT, BCrypt, Polly, seed
│   └── Pedidos.Api             # Controllers, middleware, auth, rate limiting, Swagger, composición DI
└── tests/Pedidos.Tests         # Pruebas de dominio e integración de la API
frontend/                       # SPA React
database/                       # Scripts SQL (creación, esquema, datos semilla)
postman/                        # Colección Postman
```

**Regla de dependencias (Clean Architecture):** `Api → Infrastructure → Application → Domain`. El dominio no conoce a nadie; la aplicación define interfaces (`IPedidoRepository`, `IUnitOfWork`, `IJwtTokenGenerator`, `IPasswordHasher`, `ICurrentUser`, `IDateTimeProvider`) que la infraestructura implementa. Cada capa expone su propio `AddXxx()` de inyección de dependencias.

**SOLID aplicado**

- **S** — Controllers delgados (solo HTTP); la lógica vive en `PedidoService`/`AuthService`; validación en validadores dedicados; errores en un único `GlobalExceptionHandler`.
- **O** — Nuevas reglas de validación o estrategias de resiliencia se agregan sin tocar los servicios.
- **L/I** — Interfaces pequeñas y específicas (`IUsuarioRepository` solo expone lo que el login necesita).
- **D** — Los servicios dependen de abstracciones; el reloj (`IDateTimeProvider`) y el usuario actual (`ICurrentUser`) también se inyectan, lo que hace el código testeable.

**Modelo de dominio rico:** `Pedido` encapsula sus invariantes (total > 0, cliente obligatorio, estado válido, número normalizado en mayúsculas). No es posible crear un pedido inválido aunque se omita la capa de validación.

---

## 🔐 Seguridad

- **JWT Bearer** firmado con HMAC-SHA256, con claims `sub`, `email`, `name`, `jti` y `role`; expiración configurable (`Jwt:ExpirationMinutes`, 60 min por defecto) y validación de emisor, audiencia, firma y tiempo de vida (clock skew de 30 s).
- **Autorización por roles:** todo `/api/pedidos` exige `[Authorize]`; `DELETE` exige la política `CanDelete` (rol `Admin`).
- **Contraseñas con BCrypt** (work factor 11), nunca en texto plano.
- **Mensaje de error genérico en el login** ("Credenciales inválidas") para no revelar si el usuario existe.
- **Rate limiting** nativo de .NET: 5 intentos de login por minuto por IP (contra fuerza bruta) y un límite global de 200 solicitudes/minuto por IP.
- **Respuestas 401/403 en formato ProblemDetails**; si el token expiró se agrega el header `X-Token-Expired: true`.
- **CORS restringido** a los orígenes configurados (`Cors:AllowedOrigins`), métodos y headers explícitos.
- **Headers de seguridad** (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), y HSTS + redirección HTTPS fuera de Development.
- **Opciones JWT validadas al arranque** (la clave debe tener al menos 32 caracteres).

> ⚠️ La clave JWT de `appsettings.json` es solo para desarrollo. En producción debe venir de una variable de entorno o de un gestor de secretos (`Jwt__Key`).

## 🛡️ Resiliencia

- **EF Core `EnableRetryOnFailure`** (estrategia nativa): reintenta errores transitorios de SQL Server (5 reintentos, hasta 10 s de espera).
- **Polly** (`ResiliencePipeline` con backoff exponencial + jitter) al aplicar las migraciones al iniciar: tolera que la base aún no esté lista (por ejemplo, el contenedor de SQL Server arrancando).
- **Health check** `/health` que verifica la conectividad con la base de datos.
- **Frontend:** las lecturas (GET) se reintentan ante fallos de red o respuestas 502/503/504; las solicitudes en curso se cancelan (`AbortController`) al cambiar los filtros o la página.

## 🧾 Manejo de errores y logging

- `GlobalExceptionHandler` (`IExceptionHandler`) convierte las excepciones en respuestas **RFC 7807 ProblemDetails** con `traceId`:
  `400` validación o regla de negocio · `401` credenciales · `403` permisos · `404` no encontrado · `409` número duplicado · `500` error inesperado (sin exponer detalles internos).
- **Serilog** con logging estructurado y logging de solicitudes; eventos de negocio (login, alta, edición y baja con el usuario que la hizo).

---

## 📡 API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/auth/login` | Anónimo | Devuelve `{ token, expiresIn, user }` |
| GET | `/auth/me` | Bearer | Datos del usuario autenticado |
| GET | `/api/pedidos` | Bearer | Lista con `search`, `estado`, `sortBy`, `sortDir`, `page`, `pageSize` |
| GET | `/api/pedidos/resumen` | Bearer | Cantidad por estado y monto total |
| GET | `/api/pedidos/{id}` | Bearer | Detalle |
| POST | `/api/pedidos` | Bearer | Crear → `201 Created` + `Location` |
| PUT | `/api/pedidos/{id}` | Bearer | Actualizar |
| DELETE | `/api/pedidos/{id}` | Bearer **Admin** | Eliminación lógica → `204` |
| GET | `/health` | Anónimo | Estado de la API y de la base de datos |

Ejemplo de respuesta de `GET /api/pedidos`:

```json
{
  "items": [
    { "id": 1, "numeroPedido": "PED-001", "cliente": "Juan Perez", "fecha": "2025-01-10T00:00:00",
      "total": 250.75, "estado": "Registrado", "createdAt": "…", "createdBy": "user@email.com",
      "updatedAt": null, "updatedBy": null }
  ],
  "totalCount": 1, "page": 1, "pageSize": 10, "totalPages": 1
}
```

Estados válidos: `Registrado`, `EnProceso`, `Enviado`, `Entregado`, `Cancelado`.

La documentación interactiva está en **Swagger** (`/swagger`, botón *Authorize* para pegar el token) y en la **colección Postman** [`postman/Pedidos.postman_collection.json`](postman/Pedidos.postman_collection.json), que guarda el token automáticamente tras el login.

## 🧠 Reglas de negocio

| Regla | Dónde se aplica |
|---|---|
| Total > 0 (máximo 2 decimales) | Validador (400), entidad de dominio y `CHECK` en la base de datos |
| Número de pedido único | Servicio (409), índice único filtrado en la base de datos (respaldo ante concurrencia) |
| Solo usuarios autenticados | `[Authorize]` en el controller |
| Eliminación lógica | `IsDeleted` + `DeletedAt/DeletedBy` + filtro global de EF Core (`HasQueryFilter`) |
| Auditoría | `CreatedAt/By`, `UpdatedAt/By` con el email del usuario del token |

> El índice único es **filtrado** (`WHERE IsDeleted = 0`): un número de pedido eliminado puede reutilizarse.

## 💾 Base de datos

- Las **migraciones de EF Core se aplican solas** al iniciar la API (`backend/src/Pedidos.Infrastructure/Persistence/Migrations`).
- Scripts manuales en [`database/`](database):
  - `00_create_database.sql` — crea `PedidosDb`
  - `01_schema.sql` — esquema completo (generado desde las migraciones, idempotente)
  - `02_seed.sql` — usuarios y pedidos de ejemplo (idempotente)

```bash
sqlcmd -S .\SQLEXPRESS -E -i database/00_create_database.sql -i database/01_schema.sql -i database/02_seed.sql
```

Tabla principal (resumen; respeta el modelo referencial del reto y agrega auditoría y borrado lógico):

```sql
CREATE TABLE Pedidos (
    Id            INT IDENTITY PRIMARY KEY,
    NumeroPedido  VARCHAR(50)   NOT NULL,      -- UNIQUE filtrado WHERE IsDeleted = 0
    Cliente       VARCHAR(150)  NOT NULL,
    Fecha         DATETIME      NOT NULL,
    Total         DECIMAL(10,2) NOT NULL CHECK (Total > 0),
    Estado        VARCHAR(50)   NOT NULL,
    CreatedAt DATETIME2 NOT NULL, CreatedBy NVARCHAR(150) NULL,
    UpdatedAt DATETIME2 NULL,     UpdatedBy NVARCHAR(150) NULL,
    IsDeleted BIT NOT NULL,       DeletedAt DATETIME2 NULL, DeletedBy NVARCHAR(150) NULL
);
```

---

## 🎨 Frontend

**Pantallas:** Login · Listado de pedidos · Crear pedido · Editar pedido · Eliminar (diálogo de confirmación) · Menú de navegación (responsive, con menú tipo hamburguesa en móvil) · 404.

**Estructura**

```
src/
├── api/         # Cliente HTTP (token, errores ProblemDetails, reintentos), endpoints y tipos
├── auth/        # AuthContext (sesión JWT) y ProtectedRoute
├── components/  # Layout, Toast, ConfirmDialog, EstadoBadge, Pagination
├── hooks/       # useDebounce, useTheme
├── lib/         # Formateo de moneda y fechas
└── pages/       # LoginPage, PedidosListPage, PedidoFormPage, NotFoundPage
```

**Manejo de sesión**

- El token se guarda en `localStorage` ("Recordar sesión") o en `sessionStorage`, junto con su fecha de expiración.
- **Cierre de sesión automático** al expirar el token, con un aviso 2 minutos antes.
- Ante un `401` de la API se cierra la sesión y se redirige al login, conservando la ruta original para volver después de iniciar sesión.
- El cierre de sesión se sincroniza entre pestañas.
- La interfaz se adapta al rol: el botón Eliminar aparece deshabilitado (con explicación) para usuarios sin rol Admin.

### ⭐ Mejoras de UX (bonus)

- **Tarjetas de resumen por estado** con cantidades y monto total; al hacer clic se filtra la tabla.
- **Búsqueda con debounce**, filtro por estado, **ordenamiento por columna** y **paginación en el servidor**.
- **Filtros guardados en la URL**: se pueden compartir y se conservan al usar "atrás".
- **Atajos de teclado:** `/` enfoca la búsqueda y `N` abre "Nuevo pedido".
- **Validación en tiempo real** con las mismas reglas que el backend, y los errores del servidor (p. ej. número duplicado) se muestran en el campo correspondiente.
- **Vista previa** del pedido mientras se edita y panel de **auditoría** (quién creó o modificó y cuándo).
- Aviso al salir de la página con cambios sin guardar; el botón Guardar se habilita solo si hay cambios.
- **Notificaciones (toasts)**, *skeleton loaders*, estados vacíos con llamadas a la acción y reintento ante errores.
- El pedido recién creado o editado se **resalta** en el listado.
- **Modo oscuro** (respeta la preferencia del sistema y se recuerda), diseño **responsive** (tabla en escritorio y tarjetas en móvil) y detalles de accesibilidad (`aria-*`, foco en diálogos, cierre con `Esc`).

---

## ✅ Cobertura de requisitos

| Requisito | Estado |
|---|---|
| .NET 8/9, API REST, arquitectura limpia, SOLID, DI | ✅ .NET 9 |
| JWT con expiración, `[Authorize]`, roles/claims | ✅ |
| CRUD completo de pedidos | ✅ |
| Total > 0, número único, solo autenticados, borrado lógico | ✅ |
| Manejo global de excepciones, logging estructurado | ✅ |
| Resiliencia (Polly / nativo) | ✅ ambos |
| SQL Server + EF Core + migraciones automáticas | ✅ |
| React + Router + Tailwind + estado de autenticación | ✅ |
| Login, listado, crear, editar, eliminar, menú | ✅ |
| Scripts de base de datos, README, Postman | ✅ |
| Pruebas automatizadas, Docker | ✅ (extra) |
