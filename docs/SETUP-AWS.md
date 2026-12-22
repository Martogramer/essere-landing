# Registro de profesionales: puesta en marcha

Región de trabajo: **us-east-2 (Ohio)**. Creá Cognito y RDS en la misma región
(se ve arriba a la derecha en la consola de AWS).

Los nombres de los botones de la consola cambian de tanto en tanto; si alguno no
coincide, buscá el equivalente.

## 1. Amazon Cognito (usuarios, mail y contraseña)

1. Consola → buscar **Cognito** → **Create user pool**.
2. Tipo de aplicación: **Single-page application (SPA)**. Es lo que crea el app client
   **sin client secret**, que es lo que usa este proyecto. Nombre del app client: `essere-web`.
3. Identificadores de inicio de sesión: **solo Email**.
4. Auto-registro (self-registration): **habilitado**.
5. Atributos requeridos: **email**.
6. Verificación: enviar mail para verificar la dirección, con tipo **Code** (no link).
7. Envío de mails: el de Cognito por defecto alcanza por ahora (tiene un tope diario de
   mails; más adelante se pasa a Amazon SES).
8. Si el asistente pide una *return URL*, poné `http://localhost:3000`.
9. Crear. Después entrá al user pool → **App clients** → `essere-web` y copiá el **Client ID**.

> Si el app client quedó con client secret, copialo también (`COGNITO_CLIENT_SECRET`).

El registro **no necesita credenciales de AWS** en tu máquina: SignUp y confirmación
son operaciones públicas de Cognito.

## 2. Amazon RDS (PostgreSQL)

1. Consola → **RDS** → **Create database** → **Standard create** → **PostgreSQL** (versión 16 o 17).
2. Plantilla **Dev/Test** (o Free tier si aparece), **Single DB instance**.
3. Identificador: `essere-db`. Usuario maestro: `essere_admin`. Contraseña: la que
   elijas (**Self managed**). Guardala en un gestor de contraseñas.
4. Clase de instancia: la más chica (`db.t4g.micro` o `db.t3.micro`). Almacenamiento: 20 GiB gp3.
5. Conectividad: VPC por defecto, **Public access: Yes** (ver "Pendiente de seguridad"),
   grupo de seguridad nuevo `essere-db-sg`.
6. Configuración adicional: **Initial database name = `essere`**. Cifrado y backups
   automáticos: dejalos activados.
7. Crear. Cuando esté en estado *Available*, copiá el **Endpoint**.
8. Grupo de seguridad `essere-db-sg` → **Inbound rules** → agregar regla
   **PostgreSQL (5432)** con origen **My IP**. Es lo que deja conectarte desde tu compu
   (si tu IP cambia, hay que actualizarla).

El costo es mensual mientras la instancia exista. Revisalo en la calculadora de AWS
antes de dejarla prendida.

## 3. Variables de entorno

```bash
cp .env.example .env.local
openssl rand -hex 24      # pegalo en REGISTRATION_SECRET
```

Completá en `.env.local`: `COGNITO_CLIENT_ID`, `DB_HOST` (el endpoint de RDS),
`DB_PASSWORD` y `REGISTRATION_SECRET`.

## 4. Instalar, migrar y probar

```bash
npm install @aws-sdk/client-cognito-identity-provider pg server-only
npm install -D @types/pg
npm pkg set scripts.db:migrate="node --env-file=.env.local scripts/migrate.mjs"
echo '!.env.example' >> .gitignore     # .gitignore ignora .env* y este archivo sí va al repo

npm run db:migrate        # crea la tabla professionals
npm run dev
```

Abrí `http://localhost:3000/registro/<tu REGISTRATION_SECRET>`, registrate con un mail
tuyo y confirmá con el código que llega. Verificá el resultado en la base:

```sql
SELECT email, full_name, role, status, cognito_sub IS NOT NULL AS tiene_sub FROM professionals;
```

Tests del caso de uso (no usan AWS ni la base):

```bash
npx tsx --test server/application/registration-service.test.ts server/infrastructure/cognito-errors.test.ts
```

## Cómo se reparte el código

| Capa | Carpeta | Contenido |
| --- | --- | --- |
| Dominio | `server/domain` | Validaciones, errores y tipos del profesional |
| Aplicación | `server/application` | Casos de uso (registrar, confirmar, reenviar) y puertos |
| Infraestructura | `server/infrastructure`, `server/container.ts` | Cognito, PostgreSQL, y dónde se eligen |
| Interfaz | `app/registro/[token]` | Página, formulario y server actions |

## Pendiente de seguridad (decidido para más adelante)

- **El enlace secreto no es una medida fuerte.** Quien lo tenga puede registrarse. Se
  reemplaza por invitaciones individuales con token o por una lista de mails autorizados.
- **RDS público.** Amplify Hosting no se conecta a una VPC, así que una base en subred
  privada no sería alcanzable desde ahí. Antes de desplegar hay que decidir entre dejarla
  pública con el grupo de seguridad lo más restringido posible, o poner la lógica de base
  de datos en una Lambda dentro de la VPC, o desplegar la web en otro servicio (por
  ejemplo App Runner o ECS).
- **`DB_SSL=require`** cifra la conexión pero no verifica el certificado. Para verificar,
  usar `DB_SSL=verify` con el bundle de certificados de RDS.
- **Datos clínicos:** antes de cargar historia clínica hay que sumar MFA, auditoría y
  cifrado de campos, según el plan del proyecto.
- **Administradores:** nadie se registra como ADMIN. Para promover a alguien:
  `UPDATE professionals SET role = 'ADMIN' WHERE email = '...';`

## Login (ingreso) y sesión

1. **Habilitar el flujo de contraseña en el app client.** Cognito → tu user pool →
   *Aplicaciones* → *Clientes de aplicación* → `essere-web` → *Editar* (flujos de
   autenticación) → marcar **ALLOW_USER_PASSWORD_AUTH** → guardar. Sin esto el login
   falla con "USER_PASSWORD_AUTH flow not enabled".
2. **Generar `SESSION_SECRET`** (firma las cookies de sesión) y ponerlo en `.env.local`
   y en las variables de Amplify:
   `openssl rand -hex 32`
3. La sesión es una cookie propia (`essere_session`, httpOnly, 30 días). No guarda el
   rol ni el estado: se leen de la base en cada pedido, así que poner un profesional
   en un estado distinto de ACTIVE le corta el acceso.

### Pendiente de seguridad (login)
- No se puede cerrar una sesión puntual antes de que venza (solo cambiando
  `SESSION_SECRET`, que cierra todas). Pasar a sesiones en la base antes de datos clínicos.
- Sin límite de intentos propio: solo el de Cognito.
- Sin MFA ni recuperación de contraseña todavía.
