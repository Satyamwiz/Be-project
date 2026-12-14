import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DashboardCard } from '../components/DashboardCard';
import { RoomBlueprint } from '../components/RoomBlueprint';
import { RADII, SPACING } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import {
  exportBlueprintPng,
  exportBlueprintSvg,
  exportMeasurementsCsv,
} from '../services/export';
import { formatArea, formatLength } from '../types/room';

export default function BlueprintScreen() {
  const router = useRouter();
  const { activeRoom, settings, theme, updateSettings } = useRoomContext();
  const blueprintRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const [exportingType, setExportingType] = useState<'png' | 'svg' | 'csv' | null>(null);
  const [showDimensions, setShowDimensions] = useState(true);

  if (!activeRoom) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="map-outline" size={44} color={theme.textMuted} />
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
          No Room Selected
        </Text>
        <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
          Start a room scan or select a saved room from History to inspect its 2D architectural blueprint.
        </Text>
        <Pressable
          onPress={() => router.push('/scan')}
          style={[styles.primaryBtn, { backgroundColor: theme.accentBlue }]}
        >
          <Text style={styles.primaryBtnText}>Start New Scan</Text>
        </Pressable>
      </View>
    );
  }

  const handleExport = async (type: 'png' | 'svg' | 'csv') => {
    setExportingType(type);
    try {
      let message = '';
      if (type === 'png') {
        message = await exportBlueprintPng(blueprintRef, activeRoom);
      } else if (type === 'svg') {
        message = await exportBlueprintSvg(activeRoom, settings.unit);
      } else {
        message = await exportMeasurementsCsv(activeRoom);
      }
      Alert.alert('Export Complete', message);
    } catch (error) {
      Alert.alert(
        'Export Failed',
        error instanceof Error ? error.message : 'Unable to export file on this device.'
      );
    } finally {
      setExportingType(null);
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <RoomBlueprint
        ref={blueprintRef}
        room={activeRoom}
        showGrid={settings.showBlueprintGrid}
        showDimensions={showDimensions}
      />

      {/* Toggle & Quick Actions */}
      <View style={styles.toolbarRow}>
        <Pressable
          onPress={() => void updateSettings({ showBlueprintGrid: !settings.showBlueprintGrid })}
          style={[
            styles.toggleChip,
            {
              backgroundColor: settings.showBlueprintGrid
                ? theme.accentBlueSoft
                : theme.surface,
              borderColor: settings.showBlueprintGrid ? theme.accentBlue : theme.border,
            },
          ]}
        >
          <Ionicons name="grid-outline" size={16} color={theme.accentBlue} />
          <Text style={[styles.toggleText, { color: theme.textPrimary }]}>Grid</Text>
        </Pressable>

        <Pressable
          onPress={() => setShowDimensions((prev) => !prev)}
          style={[
            styles.toggleChip,
            {
              backgroundColor: showDimensions ? theme.accentBlueSoft : theme.surface,
              borderColor: showDimensions ? theme.accentBlue : theme.border,
            },
          ]}
        >
          <Ionicons name="resize-outline" size={16} color={theme.accentBlue} />
          <Text style={[styles.toggleText, { color: theme.textPrimary }]}>Dims</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/configure-room')}
          style={[
            styles.toggleChip,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="create-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.toggleText, { color: theme.textPrimary }]}>Edit</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/model-3d')}
          style={[
            styles.toggleChip,
            { backgroundColor: theme.accentPurpleSoft, borderColor: theme.accentPurple },
          ]}
        >
          <Ionicons name="cube-outline" size={16} color={theme.accentPurple} />
          <Text style={[styles.toggleText, { color: theme.textPrimary }]}>3D View</Text>
        </Pressable>
      </View>

      {/* Architectural Metrics */}
      <DashboardCard title="Measured Room Summary">
        <View style={styles.metricsGrid}>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Length</Text>
            <Text style={[styles.metricValue, { color: theme.textPrimary }]}>
              {formatLength(activeRoom.length, settings.unit)}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Width</Text>
            <Text style={[styles.metricValue, { color: theme.textPrimary }]}>
              {formatLength(activeRoom.width, settings.unit)}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Height</Text>
            <Text style={[styles.metricValue, { color: theme.textPrimary }]}>
              {formatLength(activeRoom.height, settings.unit)}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Floor Area</Text>
            <Text style={[styles.metricValue, { color: theme.accentBlue }]}>
              {formatArea(activeRoom.area, settings.unit)}
            </Text>
          </View>
        </View>
      </DashboardCard>

      {/* Export Actions */}
      <DashboardCard
        title="Export & Share"
        subtitle="Generate files and open the Android Share Sheet"
      >
        <View style={styles.exportRow}>
          <Pressable
            onPress={() => void handleExport('png')}
            disabled={exportingType !== null}
            style={[styles.exportBtn, { backgroundColor: theme.accentBlue }]}
          >
            {exportingType === 'png' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="image-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.exportBtnText}>PNG</Text>
          </Pressable>

          <Pressable
            onPress={() => void handleExport('svg')}
            disabled={exportingType !== null}
            style={[styles.exportBtn, { backgroundColor: theme.accentPurple }]}
          >
            {exportingType === 'svg' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="code-slash-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.exportBtnText}>SVG</Text>
          </Pressable>

          <Pressable
            onPress={() => void handleExport('csv')}
            disabled={exportingType !== null}
            style={[
              styles.exportBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                borderWidth: 1,
              },
            ]}
          >
            {exportingType === 'csv' ? (
              <ActivityIndicator size="small" color={theme.textPrimary} />
            ) : (
              <Ionicons name="document-text-outline" size={18} color={theme.textPrimary} />
            )}
            <Text style={[styles.exportBtnText, { color: theme.textPrimary }]}>CSV</Text>
          </Pressable>
        </View>
      </DashboardCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.md, paddingBottom: 36 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptyBody: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  primaryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: RADII.md,
    marginTop: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  toolbarRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCell: {
    width: '47%',
  },
  metricLabel: { fontSize: 11, fontWeight: '500' },
  metricValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  exportRow: {
    flexDirection: 'row',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: RADII.sm,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
