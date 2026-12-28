# Timbre TPV

[![CI](https://github.com/M0r3n0SVQ/timbre-tpv-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/M0r3n0SVQ/timbre-tpv-portfolio/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](./LICENSE)

TPV (terminal punto de venta) web para **Cervecería El Timbre**, pensado para que varios camareros trabajen a la vez desde el móvil, con sincronización en tiempo real entre dispositivos y una pantalla de cocina.

> **En producción en un negocio real** desde mayo de 2026, usado a diario en cada servicio: 226 turnos abiertos desde entonces y, desde julio, más de 1.700 cuentas cobradas con 8.600 artículos. Lo que más sale desde el primer día es la cortada, con 4.851.
> Este es el repositorio público del proyecto. El despliegue de producción vive en un repositorio privado para no exponer su infraestructura, configuración ni datos.

## Demo en vivo

**<https://timbre-tpv-portfolio.vercel.app>** — contraseña: `demotimbre`

Funciona contra un proyecto de Supabase de demostración, separado del de producción y con datos inventados: puedes abrir turnos, crear cuentas, cobrar y ver la pantalla de cocina. Ábrela en dos pestañas o en el móvil para ver la sincronización en tiempo real. La contraseña es pública a propósito; la de producción es otra.

## Qué hace

- Cuentas simultáneas por mesa o cliente: añadir productos, juntar cuentas, renombrar, borrar.
- Cobro completo, parcial (por artículos o por importe), dividido entre N y cálculo de cambio, siempre sobre lo que queda por pagar; efectivo o tarjeta con desglose de caja.
- Turnos de mañana y tarde compartidos entre dispositivos, con historial de cobros y ticket.
- Lo más vendido por categoría: hoy, 7 días, 30 días o desde el principio.
- Pantalla de cocina en orden de llegada: si una mesa repite plato después de que pida otra, lo nuevo sale al final de la cola.
- Cantidad de cada línea con + y −, o escribiéndola con el teclado.
- Lista de la compra compartida.
- PWA instalable en iOS y Android.

## Arquitectura

```mermaid
flowchart LR
    M["📱 Móviles de los camareros<br/>(PWA · Next.js en el navegador)"]
    V["▲ Vercel<br/>build + CDN + /api/health"]
    S[("Supabase<br/>PostgreSQL + RLS · Auth · Realtime")]
    R["GitHub<br/>repositorio"]
    G["GitHub Actions<br/>CI · backup diario · prueba de restauración"]
    A[("Artifacts<br/>backups cifrados (age)")]
    U["UptimeRobot<br/>cada 5 min"]
    H["Healthchecks.io<br/>dead man's switch"]

    R -. "push a main (integración de Vercel)" .-> V
    R -- "push / PR" --> G
    V -- HTML/JS --> M
    M -- "HTTPS (REST) con sesión" --> S
    S -- "WebSocket (tiempo real)" --> M
    G -- "pg_dump" --> S
    G --> A
    U -- "GET /api/health" --> V
    V -- "comprueba" --> S
    G -- "ping" --> H
```

- **Sin backend propio para los datos:** el navegador habla directamente con Supabase mediante `@supabase/supabase-js`, y RLS decide qué puede hacer. El único código de servidor es el health check (`/api/health`).
- **Sincronización en dos capas:** Supabase Realtime para cambios inmediatos y polling de respaldo para garantizar que todos los dispositivos convergen.
- **Despliegue continuo:** Vercel despliega cada push a `main`; GitHub Actions ejecuta el CI en paralelo. Todo cambio llega a `main` mediante pull request: la protección de rama exige que pase el CI (job `build`), sin excepciones para administradores.

Documentación técnica completa (esquema, decisiones de diseño, seguridad e incidentes): **[ARCHITECTURE.md](./ARCHITECTURE.md)**.

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL) · Vitest · GitHub Actions · Vercel

## Estructura

```
app/                  Interfaz (Next.js App Router): página única, layout PWA, manifest y `/api/health`
components/           Componentes reutilizables (BottomSheet, MasVendido, NumPad, PantallaLogin)
hooks/                Un hook por dominio: autenticación, cuentas, cobros, sesión, cocina
lib/                  Lógica pura y testeada + cliente de Supabase
supabase/schema.sql   Esquema de la base de datos
supabase/migrations/  Migraciones, cada una documentada
.github/workflows/    CI, backup diario y prueba de restauración
scripts/backup/       Backup, restauración y verificación (los usan los workflows y el runbook)
docs/                 Runbooks y operación: RLS, backups, monitorización
```

## Ejecutar en local

Requisitos: Node.js 22+ y un proyecto de Supabase (el plan gratuito sirve).

1. En Supabase:
   - SQL Editor: ejecuta [`supabase/schema.sql`](./supabase/schema.sql).
   - Authentication → Users → *Add user*: crea la cuenta del bar.
   - Authentication → Sign In / Providers: desactiva *Allow new users to sign up*.
2. Copia las variables de entorno y rellénalas con los datos de tu proyecto:

   ```bash
   cp .env.example .env.local
   ```

3. Instala y arranca:

   ```bash
   npm install
   npm run dev
   ```

4. Abre <http://localhost:3000>.

### Variables de entorno

| Variable | Descripción | ¿Secreta? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave pública (*publishable* / `anon`) | No: va en el bundle del navegador por diseño; la protección la dan las políticas RLS |
| `NEXT_PUBLIC_TPV_EMAIL` | Email de la cuenta del bar; la pantalla de login solo pide la contraseña | No |

Nunca se usa la clave `service_role` ni la contraseña de la base de datos en el frontend.

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (incluye chequeo de tipos) |
| `npm run lint` | ESLint |
| `npm test` | Tests con Vitest |

## Calidad y operaciones

- **CI:** GitHub Actions ejecuta auditoría de dependencias, lint, tests y build en cada push y pull request. Una vulnerabilidad alta o crítica en dependencias de producción bloquea el pipeline.
- **Backups:** volcado diario cifrado de la base de datos con GitHub Actions y **prueba de restauración automática semanal** en un PostgreSQL vacío, que comprueba tablas, número de filas y RLS. Ver [docs/backups.md](./docs/backups.md).
- **Monitorización:** endpoint `/api/health` que comprueba que Supabase responde y que la base de datos sigue protegida, vigilado cada 5 minutos con UptimeRobot; los backups avisan a Healthchecks.io, que alerta si fallan o si no llegan a ejecutarse. Ver [docs/monitorizacion.md](./docs/monitorizacion.md).
- **Dependencias:** Dependabot propone cada semana las actualizaciones (npm y GitHub Actions) como PRs que valida el CI.
- **Tests:** la lógica crítica (identidad de platos, cocina y cálculos de cobro) está extraída a `lib/` y cubierta con tests, a raíz de un [incidente real en producción](./ARCHITECTURE.md#incidente-platos-homónimos-entre-categorías). Al testear el cobro salió otro fallo: el cambio y el dividir no descontaban lo ya pagado a cuenta ([detalle](./ARCHITECTURE.md#tests-y-ci)).
- **Seguridad:** autenticación de Supabase y Row Level Security en todas las tablas; sin sesión, la clave pública no da acceso a ningún dato. Una sola contraseña por dispositivo, que se queda guardada y se renueva sola para no interrumpir el servicio.

## Ejecutar con Docker

Requisitos: Docker Desktop (o Docker Engine con Compose) y un proyecto de Supabase configurado como en el apartado anterior.

```bash
cp .env.example .env.local   # y rellena las tres variables
docker compose --env-file .env.local up --build
```

La app queda en <http://localhost:3000>. Para pararla: `Ctrl + C` y `docker compose --env-file .env.local down`.

- Imagen multi-stage sobre `node:22-alpine` con salida `standalone` de Next.js (unos 196 MB descomprimida, 65 MB comprimida).
- El contenedor se ejecuta con el usuario `node`, no como root.
- Las variables `NEXT_PUBLIC_*` se incrustan al compilar: si cambian, hay que reconstruir la imagen.

### Operación

| Documento | Para qué |
|---|---|
| [Runbook de incidencias](./docs/runbook-incidencias.md) | Qué hacer cuando salta cada alerta: prioridades, diagnóstico y solución |
| [Backups](./docs/backups.md) | Cómo funcionan, RPO, y cómo restaurar después de perder la base de datos |
| [Monitorización](./docs/monitorizacion.md) | Qué se vigila, umbrales y configuración de alertas |
| [Activar RLS en producción](./docs/runbook-activar-rls.md) | Pasos, verificación y vuelta atrás. Aplicado el 14-10-2026 |

### Roadmap

- [x] Autenticación y Row Level Security en todas las tablas
- [x] Backups automáticos de la base de datos con restauración probada
- [x] Monitorización de disponibilidad con alertas
- [x] Runbook de incidencias
- [ ] Seguimiento de errores del navegador (Sentry)

## Sobre el desarrollo

Diseñado, desarrollado y mantenido por Álvaro Moreno, con asistencia de IA (Claude Code) para la implementación. Los requisitos, las decisiones de arquitectura y la validación en producción son míos.

## Licencia

[MIT](./LICENSE). El nombre y el logotipo de Cervecería El Timbre (`public/logo.jpg` y los iconos de la app) pertenecen al establecimiento y no están cubiertos por la licencia.
