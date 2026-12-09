import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Denuncia } from '@/types';
import { getCoords, normalizeSituacao, SITUACAO_FINALIZADA } from '@/constants';
import { colors } from '@/constants/theme';
import { coordinatesToMapPosition } from './recifeMapCoordinates';

interface IllustrativeRecifeMapProps {
  denuncias: Denuncia[];
  onSelect: (denuncia: Denuncia) => void;
}

function getMarkerColor(denuncia: Denuncia) {
  if (denuncia.prioritaria) return '#DC2626';
  return normalizeSituacao(denuncia.situacao) === SITUACAO_FINALIZADA
    ? '#16A34A'
    : '#2563EB';
}

export default function IllustrativeRecifeMap({
  denuncias,
  onSelect,
}: IllustrativeRecifeMapProps) {
  const markers = useMemo(
    () =>
      denuncias.map((denuncia) => ({
        denuncia,
        position: coordinatesToMapPosition(getCoords(denuncia.bairroOcorrencia)),
      })),
    [denuncias],
  );

  return (
    <View style={styles.container}>
      <View style={styles.mapHeading}>
        <View>
          <Text style={styles.mapTitle}>Mapa Ilustrativo do Recife</Text>
          <Text style={styles.mapSubtitle}>
            {denuncias.length} {denuncias.length === 1 ? 'ocorrência' : 'ocorrências'} por bairro
          </Text>
        </View>
        <Ionicons name="map-outline" size={22} color={colors.primaryDark} />
      </View>

      <View style={styles.mapFrame} accessibilityLabel="Mapa ilustrativo interativo do Recife">
        <View pointerEvents="none" style={styles.streetGrid}>
          {[12, 28, 45, 62, 78].map((position) => (
            <View
              key={`street-v-${position}`}
              style={[styles.verticalStreet, { left: `${position}%` }]}
            />
          ))}
          {[14, 31, 49, 67, 84].map((position) => (
            <View
              key={`street-h-${position}`}
              style={[styles.horizontalStreet, { top: `${position}%` }]}
            />
          ))}
        </View>

        <View pointerEvents="none" style={styles.riverOne} />
        <View pointerEvents="none" style={styles.riverTwo} />
        <View pointerEvents="none" style={styles.coastline}>
          <View style={styles.coastCurveTop} />
          <View style={styles.coastCurveBottom} />
        </View>
        <View pointerEvents="none" style={[styles.areaLabel, styles.centerLabel]}>
          <Text style={styles.areaLabelText}>CENTRO</Text>
        </View>
        <View pointerEvents="none" style={[styles.areaLabel, styles.northLabel]}>
          <Text style={styles.areaLabelText}>ZONA NORTE</Text>
        </View>
        <View pointerEvents="none" style={[styles.areaLabel, styles.southLabel]}>
          <Text style={styles.areaLabelText}>BOA VIAGEM</Text>
        </View>
        <View pointerEvents="none" style={styles.seaLabel}>
          <Text style={styles.seaLabelText}>OCEANO ATLÂNTICO</Text>
        </View>

        {markers.map(({ denuncia, position }) => {
          const color = getMarkerColor(denuncia);
          const status = normalizeSituacao(denuncia.situacao);
          const label = denuncia.prioritaria
            ? 'prioritária'
            : status === SITUACAO_FINALIZADA
              ? 'Finalizada'
              : 'Em Andamento';

          return (
            <TouchableOpacity
              key={denuncia.id}
              style={[
                styles.marker,
                {
                  left: `${position.left}%`,
                  top: `${position.top}%`,
                  backgroundColor: color,
                },
              ]}
              onPress={() => onSelect(denuncia)}
              accessibilityRole="button"
              accessibilityLabel={`Abrir denúncia ${denuncia.protocolo}, ${label}`}
              hitSlop={8}
            >
              <Ionicons name="location-sharp" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.legend}
      >
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#2563EB' }]} />
          <Text style={styles.legendText}>Em Andamento</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
          <Text style={styles.legendText}>Finalizada</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
          <Text style={styles.legendText}>Prioritária</Text>
        </View>
      </ScrollView>
      <Text style={styles.hint}>Toque em um pino para ver os detalhes da ocorrência.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  mapHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  mapTitle: { color: colors.primaryDark, fontSize: 16, fontWeight: '800' },
  mapSubtitle: { color: colors.grayDark, fontSize: 12, marginTop: 3 },
  mapFrame: {
    flex: 1,
    minHeight: 300,
    overflow: 'hidden',
    position: 'relative',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5C7',
    backgroundColor: '#E8EFE3',
  },
  streetGrid: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  verticalStreet: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: '#D5DDCE',
  },
  horizontalStreet: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#D5DDCE',
  },
  riverOne: {
    position: 'absolute',
    left: '22%',
    top: '39%',
    width: '63%',
    height: 14,
    borderRadius: 20,
    backgroundColor: '#70B9D0',
    transform: [{ rotate: '-13deg' }],
  },
  riverTwo: {
    position: 'absolute',
    left: '44%',
    top: '15%',
    width: 11,
    height: '71%',
    borderRadius: 20,
    backgroundColor: '#8AC9D8',
    transform: [{ rotate: '24deg' }],
  },
  coastline: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '20%',
    overflow: 'hidden',
    backgroundColor: '#A9D9E7',
    borderLeftWidth: 3,
    borderLeftColor: '#78B9CC',
  },
  coastCurveTop: {
    position: 'absolute',
    left: -20,
    top: '18%',
    width: 34,
    height: 85,
    borderRadius: 22,
    backgroundColor: '#E8EFE3',
    transform: [{ rotate: '-15deg' }],
  },
  coastCurveBottom: {
    position: 'absolute',
    left: -24,
    bottom: '12%',
    width: 38,
    height: 110,
    borderRadius: 24,
    backgroundColor: '#E8EFE3',
    transform: [{ rotate: '12deg' }],
  },
  areaLabel: { position: 'absolute' },
  centerLabel: { left: '36%', top: '53%' },
  northLabel: { left: '11%', top: '12%' },
  southLabel: { left: '34%', top: '87%' },
  areaLabelText: {
    color: '#72806F',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  seaLabel: {
    position: 'absolute',
    right: '1%',
    top: '43%',
    width: '18%',
    alignItems: 'center',
  },
  seaLabelText: {
    color: '#397B91',
    fontSize: 8,
    fontWeight: '700',
    textAlign: 'center',
    transform: [{ rotate: '90deg' }],
  },
  marker: {
    position: 'absolute',
    width: 32,
    height: 32,
    marginLeft: -16,
    marginTop: -25,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  legend: { flexDirection: 'row', gap: 16, paddingVertical: 12, paddingHorizontal: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.grayDark, fontSize: 11, fontWeight: '600' },
  hint: { color: colors.gray, fontSize: 11, textAlign: 'center' },
});
