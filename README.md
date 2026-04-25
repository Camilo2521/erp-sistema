# ERP Sistema Empresarial

## Arquitectura

| Capa | Dev local | Docker / Producción |
|------|-----------|---------------------|
| Backend | NestJS + SQLite | NestJS + PostgreSQL |
| Frontend | Next.js + Tailwind | Next.js |
| Infraestructura | npm run dev | Docker Compose / Kubernetes |

> **SQLite** es el motor por defecto cuando `DB_TYPE` no está definido.  
> **PostgreSQL** se activa con `DB_TYPE=postgres` y las variables de conexión correspondientes.

## Módulos

- **Autenticación**: JWT (register / login)
- **Usuarios**: CRUD — lectura disponible para cualquier usuario autenticado; escritura restringida a rol `admin`
- **Empleados**: gestión de departamento y salario — escritura restringida a `admin`
- **Productos**: catálogo con categorías — escritura restringida a `admin`
- **Inventario**: control de stock por almacén — escritura restringida a `admin`
- **Órdenes**: pedidos con cálculo automático de total — crear/editar disponible para `admin` y `employee`; eliminar solo `admin`

## Roles

Los roles se almacenan en la tabla `roles`. Los nombres de rol que el sistema reconoce son:

| Nombre | Acceso |
|--------|--------|
| `admin` | Lectura y escritura en todos los módulos |
| `employee` | Lectura en todos los módulos; crear y actualizar órdenes |
| (sin rol) | Solo lectura |

Para crear el rol `admin` inicial, inserta directamente en la base de datos:
```sql
INSERT INTO roles (name) VALUES ('admin'), ('employee');
```

## Desarrollo local

```bash
# Backend (SQLite, puerto 3002)
cd backend
npm install
npm run start:dev

# Frontend (puerto 3000)
cd frontend
npm install
npm run dev
```

Variables de entorno opcionales para el backend (`.env`):
```
JWT_SECRET=dev-secret
JWT_EXPIRES_IN=8h
# DB_TYPE=postgres  ← omitir para usar SQLite
```

## Docker Compose (PostgreSQL)

```bash
cp .env.example .env.docker   # editar variables sensibles
docker compose up --build
```

Variables mínimas en `.env.docker`:
```
POSTGRES_USER=erp_user
POSTGRES_PASSWORD=una_clave_segura
POSTGRES_DB=erp_db
JWT_SECRET=una_clave_jwt_segura
```

Servicios que levanta:
- `db` — PostgreSQL 15 en puerto 5432
- `backend` — API en puerto 3002
- `frontend` — Next.js en puerto 3000

## Kubernetes

```bash
kubectl create secret generic erp-db-secret \
  --from-literal=host=<postgres-host> \
  --from-literal=username=erp_user \
  --from-literal=password=<password> \
  --from-literal=database=erp_db

kubectl create secret generic erp-jwt-secret \
  --from-literal=secret=<jwt-secret>

kubectl apply -f k8s/deployment.yaml
```

## Tests

```bash
cd backend
npm test           # unit tests
npm run test:e2e   # e2e con SQLite en memoria
```

## API principal

| Método | Ruta | Auth requerida | Rol mínimo |
|--------|------|----------------|------------|
| POST | /auth/register | No | — |
| POST | /auth/login | No | — |
| GET | /users | Sí | cualquiera |
| GET | /users/roles | Sí | cualquiera |
| POST/PUT/DELETE | /users | Sí | admin |
| GET | /products | Sí | cualquiera |
| POST/PUT/DELETE | /products | Sí | admin |
| GET | /inventory | Sí | cualquiera |
| POST/PUT/DELETE | /inventory | Sí | admin |
| GET | /orders | Sí | cualquiera |
| POST/PUT | /orders | Sí | admin, employee |
| DELETE | /orders/:id | Sí | admin |
| GET | /employees | Sí | cualquiera |
| POST/PUT/DELETE | /employees | Sí | admin |
