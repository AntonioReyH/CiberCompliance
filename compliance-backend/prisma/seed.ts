import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando el sembrado de la Base de Datos...');

  // 1. Crear una Política (Rol) por defecto
  const adminPolicy = await prisma.policy.upsert({
    where: { nombre: 'Admin_Sistema' },
    update: {},
    create: {
      codigo: 'POL-ADMIN-01',
      nombre: 'Admin_Sistema',
      descripcion: 'Acceso total y configuración del sistema forense.',
      capacidades: ['TODO'], // Aquí irán los permisos CASL más adelante
    },
  });
  console.log('✅ Política base creada:', adminPolicy.nombre);

  // 2. Crear un Usuario Administrador por defecto
  const adminUser = await prisma.usuario.upsert({
    where: { email: 'admin@cibercompliance.cl' },
    update: {},
    create: {
      nombre: 'Administrador CSIRT',
      email: 'admin@cibercompliance.cl',
      passwordHash: 'hash_falso_por_ahora', // Luego lo encriptaremos con bcrypt
      policyId: adminPolicy.id,
    },
  });
  console.log('✅ Usuario administrador creado:', adminUser.email);

  // 3. Crear el Control "DOC-001" de prueba con su Hito
  const controlBase = await prisma.control.upsert({
    where: { codigo: 'DOC-001' },
    update: {},
    create: {
      codigo: 'DOC-001',
      descripcion: 'Diseño de red compartimentada y Firewall.',
      estado: 'En Proceso',
      requiereEnvioANCI: true,
      hitos: {
        create: [
          {
            codigo: 'H-001',
            descripcion: 'Asegurar perímetro de red',
            implementada: false,
            verificada: false,
            relacionSiguiente: 'AND',
            // Insertando una subtarea anidada de ejemplo
            subtareas: {
              create: [
                {
                  codigo: 'H-001-1',
                  descripcion: 'Respaldar configuración actual',
                  implementada: true,
                  verificada: true,
                  relacionSiguiente: 'OR',
                }
              ]
            }
          },
        ],
      },
    },
  });
  console.log('✅ Matriz de controles inicializada con:', controlBase.codigo);

  console.log('🚀 ¡Sembrado completado con éxito!');
}

main()
  .catch((e) => {
    console.error('❌ Error durante el sembrado:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });