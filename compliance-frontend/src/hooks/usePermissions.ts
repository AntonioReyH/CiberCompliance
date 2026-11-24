export const CAPACIDADES = {
  LEYES_LEER: 'LEYES_LEER',
  LEYES_EDITAR: 'LEYES_EDITAR',
  NORMAS_LEER: 'NORMAS_LEER',
  NORMAS_EDITAR: 'NORMAS_EDITAR',
  NORMAS_APROBAR: 'NORMAS_APROBAR',
  MATRIZ_LEER: 'MATRIZ_LEER',
  MATRIZ_EJECUTAR: 'MATRIZ_EJECUTAR',
  MATRIZ_VERIFICAR: 'MATRIZ_VERIFICAR',
  MATRIZ_EDITAR_ARBOL: 'MATRIZ_EDITAR_ARBOL',
  INCIDENTES_LEER: 'INCIDENTES_LEER',
  INCIDENTES_MITIGAR: 'INCIDENTES_MITIGAR',
  INCIDENTES_REPORTE_ANCI: 'INCIDENTES_REPORTE_ANCI',
  AUDITORIA_VER_LOGS: 'AUDITORIA_VER_LOGS',
  AUDITORIA_EXPORTAR: 'AUDITORIA_EXPORTAR',
  USUARIOS_GESTIONAR: 'USUARIOS_GESTIONAR',
} as const;

export function usePermissions() {
  const raw = localStorage.getItem('capacidades');
  let capacidades: string[] = [];
  try {
    capacidades = raw ? JSON.parse(raw) : [];
  } catch {
    capacidades = [];
  }

  const can = (permiso: string): boolean => capacidades.includes(permiso);
  const canAny = (permisos: string[]): boolean => permisos.some((p) => capacidades.includes(p));

  return { capacidades, can, canAny };
}

export function authFetch(url: string, options: RequestInit = {}) {
  const token = localStorage.getItem('access_token');
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}