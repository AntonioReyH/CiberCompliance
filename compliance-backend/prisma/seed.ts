import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando poblado de Policies y Usuarios base...');

  const passwordHash = await bcrypt.hash('123456', 10);

  // 1. POLICY: SUPER_ADMIN (Acceso total)
  const policyAdmin = await prisma.policy.upsert({
    where: { nombre: 'Super_Admin' },
    update: {
      capacidades: [
        'LEYES_LEER',
        'LEYES_EDITAR',
        'NORMAS_LEER',
        'NORMAS_EDITAR',
        'NORMAS_APROBAR',
        'MATRIZ_LEER',
        'MATRIZ_EJECUTAR',
        'MATRIZ_VERIFICAR',
        'MATRIZ_EDITAR_ARBOL',
        'INCIDENTES_LEER',
        'INCIDENTES_MITIGAR',
        'INCIDENTES_REPORTE_ANCI',
        'AUDITORIA_VER_LOGS',
        'AUDITORIA_EXPORTAR',
        'USUARIOS_GESTIONAR',
      ],
      isActive: true,
    },
    create: {
      codigo: 'POL-001',
      nombre: 'Super_Admin',
      descripcion: 'Acceso total a todos los módulos, configuraciones, aprobaciones y gestión de usuarios.',
      capacidades: [
        'LEYES_LEER',
        'LEYES_EDITAR',
        'NORMAS_LEER',
        'NORMAS_EDITAR',
        'NORMAS_APROBAR',
        'MATRIZ_LEER',
        'MATRIZ_EJECUTAR',
        'MATRIZ_VERIFICAR',
        'MATRIZ_EDITAR_ARBOL',
        'INCIDENTES_LEER',
        'INCIDENTES_MITIGAR',
        'INCIDENTES_REPORTE_ANCI',
        'AUDITORIA_VER_LOGS',
        'AUDITORIA_EXPORTAR',
        'USUARIOS_GESTIONAR',
      ],
      isActive: true,
    },
  });

  // 2. POLICY: ENCARGADO_CSIRT (Operaciones de Incidentes y Ejecución técnica)
  const policyCsirt = await prisma.policy.upsert({
    where: { nombre: 'Encargado_CSIRT' },
    update: {},
    create: {
      codigo: 'POL-002',
      nombre: 'Encargado_CSIRT',
      descripcion: 'Gestión de incidentes de ciberseguridad, mitigación, reportes ANCI y ejecución técnica de controles.',
      capacidades: [
        'LEYES_LEER',
        'NORMAS_LEER',
        'MATRIZ_LEER',
        'MATRIZ_EJECUTAR',
        'INCIDENTES_LEER',
        'INCIDENTES_MITIGAR',
        'INCIDENTES_REPORTE_ANCI',
      ],
      isActive: true,
    },
  });

  // 3. POLICY: OFICIAL_CUMPLIMIENTO (Normativas, Matriz y Verificación)
  const policyCompliance = await prisma.policy.upsert({
    where: { nombre: 'Oficial_Cumplimiento' },
    update: {},
    create: {
      codigo: 'POL-003',
      nombre: 'Oficial_Cumplimiento',
      descripcion: 'Administración de leyes, políticas internas, estructura de controles y verificación de cumplimiento.',
      capacidades: [
        'LEYES_LEER',
        'LEYES_EDITAR',
        'NORMAS_LEER',
        'NORMAS_EDITAR',
        'NORMAS_APROBAR',
        'MATRIZ_LEER',
        'MATRIZ_VERIFICAR',
        'MATRIZ_EDITAR_ARBOL',
        'INCIDENTES_LEER',
        'AUDITORIA_VER_LOGS',
      ],
      isActive: true,
    },
  });

  // 4. POLICY: AUDITOR_EXTERNO (Solo lectura y exportación de evidencia/logs)
  const policyAuditor = await prisma.policy.upsert({
    where: { nombre: 'Auditor_Externo' },
    update: {},
    create: {
      codigo: 'POL-004',
      nombre: 'Auditor_Externo',
      descripcion: 'Acceso de solo lectura a normativas, matriz, incidentes y exportación de registros de auditoría.',
      capacidades: [
        'LEYES_LEER',
        'NORMAS_LEER',
        'MATRIZ_LEER',
        'INCIDENTES_LEER',
        'AUDITORIA_VER_LOGS',
        'AUDITORIA_EXPORTAR',
      ],
      isActive: true,
    },
  });

  // ==========================================
  // CREACIÓN DE SUPERUSUARIO Y USUARIOS DE PRUEBA
  // ==========================================

  // Superusuario (puede ver e interactuar con todo)
  const superAdmin = await prisma.usuario.upsert({
    where: { email: 'admin@cibercompliance.cl' },
    update: { policyId: policyAdmin.id, isActive: true, estado: 'Activo' },
    create: {
      codigo: 'USR-001',
      nombre: 'Admin_Sistema',
      email: 'admin@cibercompliance.cl',
      passwordHash,
      estado: 'Activo',
      isActive: true,
      policyId: policyAdmin.id,
    },
  });

  // Usuario CSIRT
  await prisma.usuario.upsert({
    where: { email: 'csirt@cibercompliance.cl' },
    update: { policyId: policyCsirt.id, isActive: true, estado: 'Activo' },
    create: {
      codigo: 'USR-002',
      nombre: 'Operador_CSIRT',
      email: 'csirt@cibercompliance.cl',
      passwordHash,
      estado: 'Activo',
      isActive: true,
      policyId: policyCsirt.id,
    },
  });

  // Usuario Oficial de Cumplimiento
  await prisma.usuario.upsert({
    where: { email: 'compliance@cibercompliance.cl' },
    update: { policyId: policyCompliance.id, isActive: true, estado: 'Activo' },
    create: {
      codigo: 'USR-003',
      nombre: 'Oficial_Compliance',
      email: 'compliance@cibercompliance.cl',
      passwordHash,
      estado: 'Activo',
      isActive: true,
      policyId: policyCompliance.id,
    },
  });

  // Usuario Auditor (Solo lectura)
  await prisma.usuario.upsert({
    where: { email: 'auditor@cibercompliance.cl' },
    update: { policyId: policyAuditor.id, isActive: true, estado: 'Activo' },
    create: {
      codigo: 'USR-004',
      nombre: 'Auditor_Externo',
      email: 'auditor@cibercompliance.cl',
      passwordHash,
      estado: 'Activo',
      isActive: true,
      policyId: policyAuditor.id,
    },
  });

  // Notificación inicial de bienvenida asignada al Superusuario
  const notifCount = await prisma.notificacion.count();
  if (notifCount === 0) {
    await prisma.notificacion.create({
      data: {
        titulo: 'Sincronizar marco normativo oficial inicial',
        descripcion: 'Ingresar a Documentación o Fuentes y ejecutar la sincronización de Leyes Oficiales.',
        modulo: 'Fuentes',
        rutaDestino: '/fuentes',
        usuarioId: superAdmin.id,
        creadoPorId: superAdmin.id,
      },
    });
  }

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error('Error ejecutando seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });