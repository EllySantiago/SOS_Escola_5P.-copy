import cron from 'node-cron';
import { prisma } from '../lib/prisma';
import { redisKeys, redisDel } from '../lib/redis';

export async function anonimizarDenunciasExpiradas(now = new Date()) {
  const retentionDaysRaw = Number(process.env.DATA_RETENTION_DAYS || 180);
  const retentionDays = Number.isInteger(retentionDaysRaw) && retentionDaysRaw > 0
    ? retentionDaysRaw
    : 180;
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);

  return prisma.denuncia.updateMany({
    where: {
      situacao: 'Finalizada',
      updatedAt: { lt: cutoff },
    },
    data: {
      userId: null,
      nomeDenunciante: '',
      imagens: null,
      identificacao: false,
    },
  });
}

export const startCronJobs = () => {
  cron.schedule('15 3 * * *', async () => {
    try {
      const result = await anonimizarDenunciasExpiradas();
      console.log('[CRON] Anonimizadas por retenção:', result.count);
    } catch (error) {
      console.error('[CRON] Falha na retenção LGPD');
    }
  });
  
  cron.schedule('0 3 * * *', async () => {
    console.log('[CRON] Cleaning up old redis cache...');
    const keys = await redisKeys('denuncias:*');
    await redisDel(...keys);
  });

  
  cron.schedule('0 0 * * *', async () => {
    console.log('[CRON] Consolidating daily metrics...');
    const count = await prisma.denuncia.count({
      where: {
        createdAt: {
          gte: new Date(new Date().setHours(0,0,0,0) - 24 * 60 * 60 * 1000)
        }
      }
    });
    console.log(`[CRON] Total denuncias created yesterday: ${count}`);
  });
};
