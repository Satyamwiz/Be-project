import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DashboardCard } from '../components/DashboardCard';
import { RADII, SPACING } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { calculateRoomMetrics, createRoomScan, formatArea } from '../types/room';

export default function ConfigureRoomScreen() {
  const router = useRouter();
  const { activeRoom, saveRoom, theme, settings } = useRoomContext();

  const [name, setName] = useState(activeRoom?.name ?? 'Living Room Prototype');
  const [lengthInput, setLengthInput] = useState(String(activeRoom?.length ?? 5.2));
  const [widthInput, setWidthInput] = useState(String(activeRoom?.width ?? 4.0));
  const [heightInput, setHeightInput] = useState(String(activeRoom?.height ?? 3.0));
  const [doors, setDoors] = useState(activeRoom?.doors ?? 1);
  const [windows, setWindows] = useState(activeRoom?.windows ?? 2);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!activeRoom) return;
    setName(activeRoom.name);
    setLengthInput(String(activeRoom.length));
    setWidthInput(String(activeRoom.width));
    setHeightInput(String(activeRoom.height));
    setDoors(activeRoom.doors);
    setWindows(activeRoom.windows);
  }, [activeRoom?.id]);

  const parsedMetrics = useMemo(() => {
    const l = parseFloat(lengthInput) || 0;
    const w = parseFloat(widthInput) || 0;
    const h = parseFloat(heightInput) || 0;
    return calculateRoomMetrics(l, w, h);
  }, [lengthInput, widthInput, heightInput]);

  const handleSaveAndOpen = async (destination: '/blueprint' | '/model-3d') => {
    const rawL = parseFloat(lengthInput);
    const rawW = parseFloat(widthInput);
    const rawH = parseFloat(heightInput);

    if (!Number.isFinite(rawL) || rawL <= 0 || !Number.isFinite(rawW) || rawW <= 0 || !Number.isFinite(rawH) || rawH <= 0) {
      Alert.alert('Invalid Dimensions', 'Length, width, and height must be positive numbers.');
      return;
    }

    setIsSaving(true);
    try {
      const target = activeRoom
        ? {
            ...activeRoom,
            name: name.trim() || 'Configured Room',
            length: parsedMetrics.length,
            width: parsedMetrics.width,
            height: parsedMetrics.height,
            doors,
            windows,
            captureMode: 'manual-edit' as const,
          }
        : createRoomScan({
            name: name.trim() || 'Configured Room',
            length: parsedMetrics.length,
            width: parsedMetrics.width,
            height: parsedMetrics.height,
            doors,
            windows,
            captureMode: 'manual-edit',
          });

      await saveRoom(target);
      router.push(destination);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <DashboardCard
        title="Room Dimensions & Openings"
        subtitle="Changes automatically recalculate area and update 2D & 3D views"
      >
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Room Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Master Bedroom"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
          />
        </View>

        <View style={styles.row3}>
          <View style={styles.col}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Length (m)</Text>
            <TextInput
              value={lengthInput}
              onChangeText={setLengthInput}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.col}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Width (m)</Text>
            <TextInput
              value={widthInput}
              onChangeText={setWidthInput}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.col}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Height (m)</Text>
            <TextInput
              value={heightInput}
              onChangeText={setHeightInput}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>
        </View>

        {/* Live Area & Volume Summary */}
        <View
          style={[
            styles.summaryBox,
            { backgroundColor: theme.accentBlueSoft, borderColor: theme.accentBlue },
          ]}
        >
          <View>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Calculated Floor Area
            </Text>
            <Text style={[styles.summaryValue, { color: theme.textPrimary }]}>
              {formatArea(parsedMetrics.area, settings.unit)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Volume
            </Text>
            <Text style={[styles.summaryValue, { color: theme.accentBlue }]}>
              {parsedMetrics.volume.toFixed(1)} m³
            </Text>
          </View>
        </View>

        {/* Doors & Windows Steppers */}
        <View style={styles.stepperRow}>
          <View
            style={[
              styles.stepperCard,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.label, { color: theme.textSecondary }]}>Doors</Text>
            <View style={styles.stepperControls}>
              <Pressable
                onPress={() => setDoors((d) => Math.max(0, d - 1))}
                style={[styles.stepBtn, { borderColor: theme.border }]}
              >
                <Ionicons name="remove" size={18} color={theme.textPrimary} />
              </Pressable>
              <Text style={[styles.stepVal, { color: theme.textPrimary }]}>{doors}</Text>
              <Pressable
                onPress={() => setDoors((d) => Math.min(8, d + 1))}
                style={[styles.stepBtn, { borderColor: theme.border }]}
              >
                <Ionicons name="add" size={18} color={theme.textPrimary} />
              </Pressable>
            </View>
          </View>

          <View
            style={[
              styles.stepperCard,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.label, { color: theme.textSecondary }]}>Windows</Text>
            <View style={styles.stepperControls}>
              <Pressable
                onPress={() => setWindows((w) => Math.max(0, w - 1))}
                style={[styles.stepBtn, { borderColor: theme.border }]}
              >
                <Ionicons name="remove" size={18} color={theme.textPrimary} />
              </Pressable>
              <Text style={[styles.stepVal, { color: theme.textPrimary }]}>{windows}</Text>
              <Pressable
                onPress={() => setWindows((w) => Math.min(12, w + 1))}
                style={[styles.stepBtn, { borderColor: theme.border }]}
              >
                <Ionicons name="add" size={18} color={theme.textPrimary} />
              </Pressable>
            </View>
          </View>
        </View>
      </DashboardCard>

      <View style={styles.actionStack}>
        <Pressable
          onPress={() => void handleSaveAndOpen('/blueprint')}
          disabled={isSaving}
          style={[styles.actionBtn, { backgroundColor: theme.accentBlue }]}
        >
          <Ionicons name="map-outline" size={18} color="#FFFFFF" />
          <Text style={styles.actionBtnText}>Save & View 2D Blueprint</Text>
        </Pressable>

        <Pressable
          onPress={() => void handleSaveAndOpen('/model-3d')}
          disabled={isSaving}
          style={[styles.actionBtn, { backgroundColor: theme.accentPurple }]}
        >
          <Ionicons name="cube-outline" size={18} color="#FFFFFF" />
          <Text style={styles.actionBtnText}>Save & View 3D Model</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.md, paddingBottom: 36 },
  fieldGroup: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '600',
  },
  row3: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  col: {
    flex: 1,
  },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 14,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 10,
  },
  stepperCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 12,
    alignItems: 'center',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 4,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontSize: 18,
    fontWeight: '700',
    minWidth: 24,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actionStack: {
    gap: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADII.md,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
