import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import * as Updates from 'expo-updates';

/**
 * Atualização remota (OTA) com expo-updates.
 * Ao abrir o app, procura uma atualização publicada no canal do build (eas update).
 * Se houver, baixa e avisa o usuário, que escolhe reiniciar na hora ou usar na próxima abertura.
 * Em desenvolvimento e no Expo Go o expo-updates fica desligado e este hook não faz nada.
 */
export function useAtualizacaoOTA(): void {
  const verificacaoEmAndamento = useRef(false);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;

    let isMounted = true;

    const verificar = async () => {
      if (verificacaoEmAndamento.current) return;
      verificacaoEmAndamento.current = true;

      try {
        const resultado = await Updates.checkForUpdateAsync();
        if (!isMounted || !resultado.isAvailable) return;

        const downloaded = await Updates.fetchUpdateAsync();
        if (!isMounted || !downloaded.isNew) return;

        Alert.alert(
          'Atualização disponível',
          'Uma nova versão foi baixada. Deseja reiniciar o app agora?',
          [
            { text: 'Depois', style: 'cancel' },
            {
              text: 'Reiniciar agora',
              style: 'default',
              onPress: () => {
                if (isMounted) void Updates.reloadAsync();
              },
            },
          ],
          { cancelable: true },
        );
      } catch {
        // Falhas de OTA não devem interferir no uso online/offline do app.
      } finally {
        verificacaoEmAndamento.current = false;
      }
    };

    void verificar();
    return () => {
      isMounted = false;
      verificacaoEmAndamento.current = false;
    };
  }, []);
}
