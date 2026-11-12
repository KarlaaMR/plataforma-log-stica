export const rolesUsuario = ["donador", "receptor", "admin"] as const;

export type RolUsuario = (typeof rolesUsuario)[number];

export interface UsuarioAutenticado {
  id: string;
  nombre: string;
  rol: RolUsuario;
}

export function esRolUsuario(valor: unknown): valor is RolUsuario {
  return (
    typeof valor === "string" &&
    rolesUsuario.includes(valor as RolUsuario)
  );
}

declare global {
  namespace Express {
    interface Request {
      usuarioAutenticado?: UsuarioAutenticado;
    }
  }
}
