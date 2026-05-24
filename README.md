# LogSnap

> Changelog as a Service — publicá y compartí las actualizaciones de tus productos de forma profesional.

LogSnap es una plataforma SaaS full-stack donde equipos de desarrollo gestionan el historial de cambios de sus productos. Cada producto tiene una página pública de changelog, un widget embebible para mostrar las últimas actualizaciones en cualquier sitio web, y un sistema de suscripciones por email para mantener a los usuarios informados.

---

## El problema que resuelve

La mayoría de los equipos de producto comunican sus cambios de forma inconsistente: un tweet por acá, un post en Slack por allá, o simplemente no lo hacen. LogSnap centraliza eso en una página profesional y pública que cualquier usuario puede visitar o suscribirse, sin fricción.

---

## Demo

> `npm start` → [http://localhost:3000](http://localhost:3000)

| Vista | Descripción |
|---|---|
| `/register` | Creá tu cuenta |
| `/dashboard` | Gestioná tus productos y entradas |
| `/changelog/:slug` | Página pública del changelog (sin login) |

---

## Funcionalidades

- **Autenticación completa** — registro, login y logout con JWT almacenado en httpOnly cookies y contraseñas hasheadas con bcrypt
- **Dashboard multi-producto** — cada usuario puede gestionar múltiples productos con sus propias entradas
- **Editor de texto enriquecido** — integración con Quill.js para escribir entradas con formato
- **Página pública de changelog** — generada automáticamente en `/changelog/[slug]` con URL única por producto, accesible sin login
- **Widget embebible** — un `<script>` que cualquier sitio puede incrustar para mostrar las últimas 5 actualizaciones como popup flotante, sin dependencias externas
- **Notificaciones por email** — al publicar una entrada se notifica automáticamente a todos los suscriptores via SMTP
- **Sistema de suscripciones** — los visitantes se suscriben con su email y pueden darse de baja desde el mismo email

---

## Stack técnico

| Capa | Tecnología |
|---|---|
| Backend | Node.js + Express |
| Base de datos | SQLite (sql.js) |
| Plantillas | EJS (server-side rendering) |
| Autenticación | JWT + bcrypt |
| Editor | Quill.js |
| Estilos | TailwindCSS + CSS custom |
| Emails | Nodemailer |

---

## Decisiones técnicas

**SQLite en lugar de PostgreSQL.** Para un MVP y desarrollo local, correr un servidor de base de datos separado agrega fricción innecesaria. Usé `sql.js` con un adaptador que expone la misma interfaz que `pg` (`{ rows }`, parámetros posicionales), lo que hace que toda la capa de modelos sea agnóstica al motor de base de datos. Migrar a PostgreSQL en producción es cambiar un solo archivo.

**JWT en httpOnly cookies.** Guardar el token en `localStorage` lo expone a ataques XSS. Con httpOnly cookies el navegador nunca puede acceder al token desde JavaScript, lo que es más seguro sin agregar complejidad.

**Widget sin dependencias.** El archivo `widget.js` es vanilla JavaScript puro. Cualquier sitio puede incrustarlo con un `<script>` sin preocuparse por conflictos con React, Vue u otros frameworks.

**Slugs únicos con sufijo random.** Las URLs públicas usan el formato `nombre-producto-a3f9` en lugar de un ID numérico. Esto hace las URLs legibles y evita colisiones entre usuarios sin necesidad de validaciones extra.

---

## Instalación

### Requisitos

- Node.js 18+

### Setup

```bash
# 1. Clonar e instalar dependencias
git clone https://github.com/jreyesg18/LogSnap.git
cd LogSnap
npm install

# 2. Configurar entorno
cp .env.example .env
# Editá .env con tu JWT_SECRET y credenciales SMTP (opcional para desarrollo)

# 3. Arrancar
npm start
```

La base de datos se crea automáticamente como `logsnap.db` la primera vez que arranca el servidor. No requiere ninguna configuración adicional.

---

## Variables de entorno

| Variable | Descripción | Requerida |
|---|---|---|
| `PORT` | Puerto del servidor (default: 3000) | No |
| `JWT_SECRET` | String aleatorio para firmar tokens | Sí |
| `APP_URL` | URL base del deploy (para emails) | En producción |
| `SMTP_HOST` | Hostname del servidor SMTP | Para emails |
| `SMTP_PORT` | Puerto SMTP (587 recomendado) | Para emails |
| `SMTP_USER` | Usuario SMTP | Para emails |
| `SMTP_PASS` | Contraseña SMTP | Para emails |
| `SMTP_FROM` | Dirección del remitente | Para emails |

---

## Estructura del proyecto

```
.
├── app.js                    # Entry point Express
├── .env.example              # Plantilla de variables de entorno
│
├── /routes                   # Definición de rutas
│   ├── auth.js               # /login, /register, /logout
│   ├── dashboard.js          # /dashboard (protegido con JWT)
│   ├── public.js             # /changelog/:slug (público)
│   └── api.js                # /api (CORS abierto, para el widget)
│
├── /controllers              # Lógica de cada ruta
├── /models
│   ├── db.js                 # Adaptador SQLite compatible con pg
│   ├── User.js
│   ├── Product.js
│   ├── ChangelogEntry.js
│   └── Subscriber.js
│
├── /middleware
│   └── auth.js               # requireAuth / optionalAuth con JWT
│
├── /utils
│   └── mailer.js             # Nodemailer + template HTML de emails
│
├── /views                    # Plantillas EJS
└── /public
    ├── /css/styles.css
    ├── /js/dashboard.js
    └── widget.js             # Widget embebible (vanilla JS, sin deps)
```

---

## Embedding del widget

En la página de gestión de cada producto encontrás el snippet:

```html
<script src="https://tu-dominio.com/widget.js?slug=tu-producto-a3f9"></script>
```

Pegalo antes de `</body>`. Aparece un botón flotante en la esquina inferior derecha que muestra las últimas 5 entradas del changelog.

---

## Referencia SMTP

| Proveedor | Host | Puerto |
|---|---|---|
| Gmail | smtp.gmail.com | 587 |
| Mailgun | smtp.mailgun.org | 587 |
| SendGrid | smtp.sendgrid.net | 587 |
| Mailtrap (dev) | sandbox.smtp.mailtrap.io | 2525 |

> **Gmail:** usá una [App Password](https://myaccount.google.com/apppasswords) si tenés 2FA activado.

---

## Herramientas de desarrollo

El scaffolding inicial del proyecto fue generado con **Google Antigravity** usando Claude Sonnet 4.6. El setup del entorno de desarrollo y la migración de base de datos fueron asistidos con **Claude en Cowork**.

---

## Licencia

MIT
