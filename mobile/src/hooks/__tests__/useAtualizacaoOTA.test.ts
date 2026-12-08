import * as Updates from 'expo-updates';
import { Alert } from 'react-native';
import { useAtualizacaoOTA } from '../useAtualizacaoOTA';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));

jest.mock('react', () => {
  const actual = jest.requireActual('react');
  return {
    ...actual,
    useRef: (initial: unknown) => ({ current: initial }),
    useEffect: (effect: () => void | (() => void)) => {
      effect();
    },
  };
});

describe('useAtualizacaoOTA', () => {
  const originalDev = (global as any).__DEV__;

  beforeEach(() => {
    jest.clearAllMocks();
    (global as any).__DEV__ = false;
  });

  afterAll(() => {
    (global as any).__DEV__ = originalDev;
  });

  it('não mostra alerta quando não há atualização', async () => {
    jest.mocked(Updates.checkForUpdateAsync).mockResolvedValue({
      isAvailable: false,
      isRollBackToEmbedded: false,
      manifest: undefined,
    } as any);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    useAtualizacaoOTA();
    await Promise.resolve();

    expect(Updates.fetchUpdateAsync).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('baixa atualização e oferece reiniciar agora', async () => {
    jest.mocked(Updates.checkForUpdateAsync).mockResolvedValue({
      isAvailable: true,
    } as any);
    jest.mocked(Updates.fetchUpdateAsync).mockResolvedValue({
      isNew: true,
      isRollBackToEmbedded: false,
      manifest: undefined,
    } as any);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.[1]?.onPress?.();
    });

    useAtualizacaoOTA();
    await Promise.resolve();
    await Promise.resolve();

    expect(Updates.reloadAsync).toHaveBeenCalledTimes(1);
    expect(alertSpy).toHaveBeenCalledWith(
      'Atualização disponível',
      expect.any(String),
      expect.arrayContaining([
        expect.objectContaining({ text: 'Depois' }),
        expect.objectContaining({ text: 'Reiniciar agora' }),
      ]),
      expect.any(Object),
    );
  });

  it('falha de rede não lança exceção', async () => {
    jest.mocked(Updates.checkForUpdateAsync).mockRejectedValue(new Error('network timeout'));

    expect(() => useAtualizacaoOTA()).not.toThrow();
    await Promise.resolve();
  });

  it('ignora atualização em ambiente __DEV__', () => {
    (global as any).__DEV__ = true;

    useAtualizacaoOTA();

    expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
  });
});
