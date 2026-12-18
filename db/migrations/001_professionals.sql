-- Profesionales de ESSERE.
-- Cognito guarda las credenciales (mail y contraseña); acá vive el perfil.

CREATE TABLE professionals (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),

  -- "sub" de Cognito. Puede estar vacío un instante entre el alta y la
  -- respuesta de Cognito; se completa al registrarse (o en el primer login).
  cognito_sub   text        UNIQUE,

  email         text        NOT NULL UNIQUE CHECK (email = lower(email)),
  full_name     text        NOT NULL,

  -- Nunca lo define el cliente. Para promover a un administrador:
  --   UPDATE professionals SET role = 'ADMIN' WHERE email = '...';
  role          text        NOT NULL DEFAULT 'PROFESSIONAL'
                CHECK (role IN ('ADMIN', 'PROFESSIONAL')),

  status        text        NOT NULL DEFAULT 'PENDING_CONFIRMATION'
                CHECK (status IN ('PENDING_CONFIRMATION', 'ACTIVE')),

  confirmed_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
