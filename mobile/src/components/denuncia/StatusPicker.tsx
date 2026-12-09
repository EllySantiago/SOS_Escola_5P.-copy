import { ActivityIndicator, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { normalizeSituacao, PRIORIDADE_CONFIG, SITUACAO_CONFIG, SITUACOES } from '@/constants';
import type { Situacao } from '@/constants';
import { colors } from '@/constants/theme';

interface StatusPickerProps {
  situacao: string;
  prioritaria: boolean;
  updating: boolean;
  updatingPriority: boolean;
  onChange: (situacao: Situacao) => void;
  onTogglePriority: (prioritaria: boolean) => void;
}

export default function StatusPicker({
  situacao,
  prioritaria,
  updating,
  updatingPriority,
  onChange,
  onTogglePriority,
}: StatusPickerProps) {
  return (
    <>
      <Text style={styles.title}>Alterar Status</Text>
      <View style={styles.options}>
        {SITUACOES.map((status) => {
          const config = SITUACAO_CONFIG[normalizeSituacao(status)];
          const current = normalizeSituacao(situacao) === status;

          return (
            <TouchableOpacity
              key={status}
              style={[
                styles.option,
                current && styles.optionActive,
                { borderColor: config.text },
              ]}
              onPress={() => onChange(status)}
              disabled={current || updating}
              accessibilityLabel={`Marcar como ${config.label}`}
            >
              {updating && current
                ? <ActivityIndicator size="small" color={config.text} />
                : <Text style={[styles.optionText, { color: current ? colors.surface : config.text }]}>
                    {config.label} {current ? '✓' : ''}
                  </Text>
              }
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={[styles.title, styles.priorityTitle]}>Prioridade</Text>
      <TouchableOpacity
        style={[styles.priorityOption, prioritaria && styles.priorityActive]}
        onPress={() => onTogglePriority(!prioritaria)}
        disabled={updating || updatingPriority}
        accessibilityLabel={prioritaria ? 'Remover prioridade' : 'Marcar como prioritária'}
        accessibilityState={{ checked: prioritaria, disabled: updating || updatingPriority }}
      >
        {updatingPriority
          ? <ActivityIndicator size="small" color={prioritaria ? colors.surface : PRIORIDADE_CONFIG.text} />
          : <Ionicons
              name={PRIORIDADE_CONFIG.icon}
              size={18}
              color={prioritaria ? colors.surface : PRIORIDADE_CONFIG.text}
            />
        }
        <Text style={[styles.optionText, { color: prioritaria ? colors.surface : PRIORIDADE_CONFIG.text }]}>
          {prioritaria ? `Remover ${PRIORIDADE_CONFIG.label.toLowerCase()}` : `Marcar como ${PRIORIDADE_CONFIG.label.toLowerCase()}`}
        </Text>
      </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 12, fontWeight: '700', color: colors.gray, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  options: { gap: 8 },
  option: {
    borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16,
    borderWidth: 2, alignItems: 'center', backgroundColor: colors.surface,
  },
  optionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontSize: 14, fontWeight: '700' },
  priorityTitle: { marginTop: 16 },
  priorityOption: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16,
    borderWidth: 2, borderColor: PRIORIDADE_CONFIG.text, backgroundColor: colors.surface,
  },
  priorityActive: { backgroundColor: PRIORIDADE_CONFIG.text, borderColor: PRIORIDADE_CONFIG.text },
});
