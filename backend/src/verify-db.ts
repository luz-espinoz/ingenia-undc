import { runDatabaseDiagnostics } from './server';
import { pool, TARGET_DB_NAME } from './config/db';

async function main() {
  console.log('='.repeat(78));
  console.log(`  DIAGNÓSTICO INTEGRAL DE BASE DE DATOS POSTGRESQL — BD: "${TARGET_DB_NAME}"`);
  console.log('  SISTEMA INGENIA UNDC / GEDIPI — FACULTAD DE INGENIERÍA');
  console.log('='.repeat(78));

  const report = await runDatabaseDiagnostics();

  console.log('\n[a] PRUEBA 1 — CONEXIÓN ACTIVA A POSTGRESQL (`ingenia_undc`):');
  console.log(`    Estado:   ${report.checks.a_conexion_activa.status}`);
  console.log(`    Detalles: ${JSON.stringify(report.checks.a_conexion_activa.details, null, 2)}`);

  console.log('\n[b] PRUEBA 2 — EXISTENCIA Y ESTRUCTURA DE LAS 12 TABLAS RELACIONALES:');
  console.log(`    Estado:   ${report.checks.b_existencia_tablas.status}`);
  console.log(`    Detalles: ${JSON.stringify(report.checks.b_existencia_tablas.details, null, 2)}`);

  console.log('\n[c] PRUEBA 3 — ESCRITURA, LECTURA, ACTUALIZACIÓN Y BORRADO REAL (CRUD):');
  console.log(`    Estado:   ${report.checks.c_escritura_lectura_crud.status}`);
  console.log(`    Detalles: ${JSON.stringify(report.checks.c_escritura_lectura_crud.details, null, 2)}`);

  console.log('\n[d] PRUEBA 4 — CONEXIÓN CON LA INTERFAZ FRONTEND (MÓDULOS Y ROLES):');
  console.log(`    Estado:   ${report.checks.d_conexion_interfaz_frontend.status}`);
  console.log(`    Servicio: ${report.checks.d_conexion_interfaz_frontend.details.servicioCentral}`);
  for (const mod of report.checks.d_conexion_interfaz_frontend.details.modulosConectados) {
    console.log(`      - [${mod.estado}] ${mod.modulo} (${mod.archivo}) -> [${mod.coleccion}]`);
  }

  console.log('\n' + '='.repeat(78));
  console.log(`  RESULTADO GLOBAL DE VERIFICACIÓN (${TARGET_DB_NAME}): ${report.ok ? 'OK (100% OPERATIVO)' : 'REQUIERE INICIAR SERVICIO POSTGRESQL'}`);
  console.log('='.repeat(78));

  await pool.end().catch(() => {});
  process.exit(report.ok ? 0 : 1);
}

main();

