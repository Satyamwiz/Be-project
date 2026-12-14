import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DashboardCard } from '../components/DashboardCard';
import { RADII, SPACING } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { formatArea, formatLength } from '../types/room';

export default function HistoryScreen() {
  const router = useRouter();
  const { scans, activeRoom, settings, theme, selectRoom, removeScan } = useRoomContext();

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Delete Scan', `Remove "${name}" from local scan history?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void removeScan(id),
      },
    ]);
  };

  if (scans.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="folder-open-outline" size={44} color={theme.textMuted} />
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
          No Saved Scans
        </Text>
        <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
          Completed room scans are stored locally on your device so you can revisit blueprints and 3D models anytime.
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

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {scans.map((scan, index) => {
        const isActive = activeRoom?.id === scan.id;
        return (
          <DashboardCard
            key={scan.id}
            delayIndex={index}
            title={scan.name}
            subtitle={`${new Date(scan.updatedAt).toLocaleDateString()} · ${
              scan.captureMode === 'simulated-prototype' ? 'Prototype Scan' : 'Edited'
            }`}
            rightElement={
              <Pressable
                onPress={() => handleDelete(scan.id, scan.name)}
                hitSlop={10}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
              </Pressable>
            }
          >
            <View style={styles.metricsRow}>
              <Text style={[styles.dimText, { color: theme.textSecondary }]}>
                {formatLength(scan.length, settings.unit)} × {formatLength(scan.width, settings.unit)} × {formatLength(scan.height, settings.unit)}
              </Text>
              <Text style={[styles.areaText, { color: isActive ? theme.accentPurple : theme.accentBlue }]}>
                {formatArea(scan.area, settings.unit)}
              </Text>
            </View>

            <Text style={[styles.openingsText, { color: theme.textMuted }]}>
              {scan.doors} Door{scan.doors === 1 ? '' : 's'} · {scan.windows} Window{scan.windows === 1 ? '' : 's'}
            </Text>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={async () => {
                  await selectRoom(scan.id);
                  router.push('/blueprint');
                }}
                style={[styles.actionChip, { backgroundColor: theme.accentBlueSoft, borderColor: theme.accentBlue }]}
              >
                <Ionicons name="map-outline" size={15} color={theme.accentBlue} />
                <Text style={[styles.actionText, { color: theme.textPrimary }]}>2D Plan</Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  await selectRoom(scan.id);
                  router.push('/model-3d');
                }}
                style={[styles.actionChip, { backgroundColor: theme.accentPurpleSoft, borderColor: theme.accentPurple }]}
              >
                <Ionicons name="cube-outline" size={15} color={theme.accentPurple} />
                <Text style={[styles.actionText, { color: theme.textPrimary }]}>3D Model</Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  await selectRoom(scan.id);
                  router.push('/configure-room');
                }}
                style={[styles.actionChip, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Ionicons name="create-outline" size={15} color={theme.textSecondary} />
                <Text style={[styles.actionText, { color: theme.textPrimary }]}>Edit</Text>
              </Pressable>
            </View>
          </DashboardCard>
        );
      })}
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
  deleteBtn: {
    padding: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dimText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  areaText: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  openingsText: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
