const { query, transaction } = require('../config/database');

async function cleanup() {
  console.log('⚠️ Iniciando limpeza de dados de teste (chamados e salas)...');
  await transaction(async (client) => {
    const q = (text, params) => client.query(text, params);

    // Apagar dependências dos chamados primeiro
    await q('DELETE FROM chamados_observacoes', []);
    await q('DELETE FROM chamados_historico', []);

    // Apagar chamados
    await q('DELETE FROM chamados', []);

    // Apagar salas
    await q('DELETE FROM salas', []);

    // Opcional: compactar espaço
    // await q('VACUUM', []);
  });

  // Verificar resultado
  const chamadosCount = await query('SELECT COUNT(*)::int AS total FROM chamados');
  const salasCount = await query('SELECT COUNT(*)::int AS total FROM salas');
  console.log('✅ Limpeza concluída. Totais atuais:');
  console.log(' - Chamados:', chamadosCount.rows[0].total);
  console.log(' - Salas:', salasCount.rows[0].total);
}

cleanup().then(() => process.exit(0)).catch((err) => {
  console.error('❌ Falha na limpeza:', err.message);
  process.exit(1);
});

