import AsyncStorage from '@react-native-async-storage/async-storage';
import { limparCache, lerCache, salvarCache } from '../cacheService';
import { minimizarDadosDenunciasCache } from '../cacheService';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('cacheService', () => {
  it('salva e lê os dados com o timestamp', async () => {
    await salvarCache('denuncias', [{ id: 1 }]);

    const cache = await lerCache<Array<{ id: number }>>('denuncias');
    expect(cache).toMatchObject({ dados: [{ id: 1 }] });
    expect(cache?.salvoEm).toEqual(expect.any(Number));
  });

  it('limpa apenas as chaves com prefixo cache:', async () => {
    await AsyncStorage.setItem('cache:denuncias', 'cache');
    await AsyncStorage.setItem('auth-storage', 'auth');

    await limparCache();

    expect(await AsyncStorage.getItem('cache:denuncias')).toBeNull();
    expect(await AsyncStorage.getItem('auth-storage')).toBe('auth');
  });

  it('isola usuários com escopo separado', async () => {
    await salvarCache('denuncias', { items: [{ id: 1 }] }, 'DENUNCIANTE:1');
    await salvarCache('denuncias', { items: [{ id: 2 }] }, 'GESTOR:2');

    expect((await lerCache('denuncias', 'DENUNCIANTE:1'))?.dados).toEqual({
      items: [{ id: 1 }],
    });
    expect((await lerCache('denuncias', 'GESTOR:2'))?.dados).toEqual({
      items: [{ id: 2 }],
    });
  });

  it('remove imagens e dados pessoais de denúncias anônimas no cache', async () => {
    const dados = [
      {
        id: 1,
        identificacao: false,
        nomeDenunciante: 'Pessoa',
        userId: 7,
        descricaoOcorrencia: 'Descrição sensível',
        imagens: ['data:image/png;base64,AAAA'],
        protocolo: 'SOS-2026-00000001',
      },
      {
        id: 2,
        identificacao: true,
        nomeDenunciante: 'Outra Pessoa',
        userId: 8,
        descricaoOcorrencia: 'Descrição sensível',
        imagens: ['data:image/png;base64,BBBB'],
      },
    ];

    expect(minimizarDadosDenunciasCache(dados)).toEqual([
      {
        id: 1,
        identificacao: false,
        protocolo: 'SOS-2026-00000001',
        descricaoOcorrencia: 'Descrição sensível',
      },
      {
        id: 2,
        identificacao: true,
        nomeDenunciante: 'Outra Pessoa',
        userId: 8,
        descricaoOcorrencia: 'Descrição sensível',
      },
    ]);
  });
});
