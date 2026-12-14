import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DashboardCard } from '../components/DashboardCard';
import { Room3D } from '../components/Room3D';
import { RADII, SPACING } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { formatArea, formatLength } from '../types/room';

export default function Model3DScreen() {
  const router = useRouter();
  const { activeRoom, settings, theme } = useRoomContext();

  if (!activeRoom) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="cube-outline" size={44} color={theme.textMuted} />
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
          No 3D Room Available
        </Text>
        <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
          Scan or configure a room first to inspect its interactive 3D model.
        </Text>
        <Pressable
          onPress={() => router.push('/scan')}
          style={[styles.primaryBtn, { backgroundColor: theme.accentPurple }]}
        >
          <Text style={styles.primaryBtnText}>Go to Scanner</Text>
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
      <Room3D room={activeRoom} showDimensions={settings.show3DDimensions} />

      <DashboardCard
        title={activeRoom.name}
        subtitle={`Volume: ${activeRoom.volume.toFixed(1)} m³ · ${activeRoom.doors} door(s), ${activeRoom.windows} window(s)`}
      >
        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>Dimensions</Text>
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {formatLength(activeRoom.length, settings.unit)} × {formatLength(activeRoom.width, settings.unit)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>Floor Area</Text>
            <Text style={[styles.statVal, { color: theme.accentBlue }]}>
              {formatArea(activeRoom.area, settings.unit)}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => router.push('/configure-room')}
            style={[
              styles.secondaryBtn,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}
          >
            <Ionicons name="create-outline" size={17} color={theme.textPrimary} />
            <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>
              Edit Dimensions
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/blueprint')}
            style={[styles.secondaryBtn, { backgroundColor: theme.accentBlue, borderColor: theme.accentBlue }]}
          >
            <Ionicons name="map-outline" size={17} color="#FFFFFF" />
            <Text style={[styles.secondaryBtnText, { color: '#FFFFFF' }]}>
              2D Blueprint
            </Text>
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
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  statItem: {
    gap: 2,
  },
  statLabel: { fontSize: 11, fontWeight: '500' },
  statVal: { fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
