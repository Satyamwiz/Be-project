import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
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

export default function DashboardScreen() {
  const router = useRouter();
  const { scans, activeRoom, settings, theme, isLoading, selectRoom } = useRoomContext();

  const stats = useMemo(() => {
    const totalScans = scans.length;
    const avgArea =
      totalScans > 0
        ? scans.reduce((acc, item) => acc + item.area, 0) / totalScans
        : 0;
    return {
      totalScans,
      avgArea,
      lastRoom: scans[0] ?? null,
    };
  }, [scans]);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.accentBlue} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Welcome Banner */}
      <DashboardCard delayIndex={0}>
        <Text style={[styles.eyebrow, { color: theme.accentBlue }]}>
          ARCHITECTURAL CAPTURE WORKSPACE
        </Text>
        <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
          Capture spaces, inspect 2D CAD plans, and preview 3D rooms.
        </Text>
        <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
          Launch a camera-guided prototype scan or edit room dimensions directly to synchronize blueprints and 3D models.
        </Text>
        <Pressable
          onPress={() => router.push('/scan')}
          style={[styles.primaryCta, { backgroundColor: theme.accentBlue }]}
        >
          <Ionicons name="scan" size={20} color="#FFFFFF" />
          <Text style={styles.primaryCtaText}>Start New Scan</Text>
        </Pressable>
      </DashboardCard>

      {/* KPI Metrics */}
      <View style={styles.kpiRow}>
        <DashboardCard delayIndex={1} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Total Scans</Text>
          <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>
            {stats.totalScans}
          </Text>
          <Text style={[styles.kpiSub, { color: theme.textSecondary }]}>
            Saved locally
          </Text>
        </DashboardCard>

        <DashboardCard delayIndex={2} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Average Area</Text>
          <Text style={[styles.kpiValue, { color: theme.accentBlue }]}>
            {formatArea(stats.avgArea, settings.unit)}
          </Text>
          <Text style={[styles.kpiSub, { color: theme.textSecondary }]}>
            Across projects
          </Text>
        </DashboardCard>
      </View>

      {/* Last Scanned Room */}
      <DashboardCard
        title="Last Scanned Room"
        subtitle={
          stats.lastRoom
            ? `${formatLength(stats.lastRoom.length, settings.unit)} × ${formatLength(stats.lastRoom.width, settings.unit)} × ${formatLength(stats.lastRoom.height, settings.unit)}`
            : 'No scans saved yet'
        }
        delayIndex={3}
        rightElement={
          stats.lastRoom ? (
            <Pressable
              onPress={async () => {
                if (stats.lastRoom) {
                  await selectRoom(stats.lastRoom.id);
                  router.push('/configure-room');
                }
              }}
              style={[styles.inlineBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
            >
              <Text style={[styles.inlineBtnText, { color: theme.textPrimary }]}>Edit</Text>
            </Pressable>
          ) : null
        }
      >
        {stats.lastRoom ? (
          <View style={styles.lastRoomBody}>
            <View style={styles.lastRoomHeader}>
              <Text style={[styles.roomName, { color: theme.textPrimary }]}>
                {stats.lastRoom.name}
              </Text>
              <Text style={[styles.roomArea, { color: theme.accentPurple }]}>
                {formatArea(stats.lastRoom.area, settings.unit)}
              </Text>
            </View>
            <Text style={[styles.roomMeta, { color: theme.textSecondary }]}>
              {stats.lastRoom.doors} door{stats.lastRoom.doors === 1 ? '' : 's'} ·{' '}
              {stats.lastRoom.windows} window{stats.lastRoom.windows === 1 ? '' : 's'} ·{' '}
              Updated {new Date(stats.lastRoom.updatedAt).toLocaleDateString()}
            </Text>

            <View style={styles.quickNavRow}>
              <Pressable
                onPress={async () => {
                  if (stats.lastRoom) await selectRoom(stats.lastRoom.id);
                  router.push('/blueprint');
                }}
                style={[styles.quickBtn, { backgroundColor: theme.accentBlueSoft, borderColor: theme.accentBlue }]}
              >
                <Ionicons name="map-outline" size={18} color={theme.accentBlue} />
                <Text style={[styles.quickBtnText, { color: theme.textPrimary }]}>
                  2D Blueprint
                </Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  if (stats.lastRoom) await selectRoom(stats.lastRoom.id);
                  router.push('/model-3d');
                }}
                style={[styles.quickBtn, { backgroundColor: theme.accentPurpleSoft, borderColor: theme.accentPurple }]}
              >
                <Ionicons name="cube-outline" size={18} color={theme.accentPurple} />
                <Text style={[styles.quickBtnText, { color: theme.textPrimary }]}>
                  3D Model
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            Run your first scan to inspect 2D blueprints and 3D room models.
          </Text>
        )}
      </DashboardCard>

      {/* Active Workspace Shortcut */}
      {activeRoom ? (
        <DashboardCard
          title="Recent Scans"
          subtitle="Tap a room to inspect or edit"
          delayIndex={4}
          rightElement={
            <Pressable onPress={() => router.push('/history')}>
              <Text style={[styles.linkText, { color: theme.accentBlue }]}>View All</Text>
            </Pressable>
          }
        >
          <View style={styles.recentList}>
            {scans.slice(0, 4).map((item) => {
              const isSelected = item.id === activeRoom.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={async () => {
                    await selectRoom(item.id);
                    router.push('/blueprint');
                  }}
                  style={[
                    styles.recentRow,
                    {
                      backgroundColor: isSelected ? theme.surfaceElevated : 'transparent',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.recentInfo}>
                    <Text style={[styles.recentName, { color: theme.textPrimary }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.recentMeta, { color: theme.textMuted }]}>
                      {formatLength(item.length, settings.unit)} × {formatLength(item.width, settings.unit)} ·{' '}
                      {item.doors}D / {item.windows}W
                    </Text>
                  </View>
                  <View style={styles.recentRight}>
                    <Text style={[styles.recentArea, { color: theme.accentBlue }]}>
                      {formatArea(item.area, settings.unit)}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </DashboardCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.md, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 27,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 16,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: RADII.md,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  kpiCard: {
    flex: 1,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  kpiSub: {
    fontSize: 11,
    marginTop: 4,
  },
  lastRoomBody: {
    gap: 10,
  },
  lastRoomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roomName: {
    fontSize: 16,
    fontWeight: '600',
  },
  roomArea: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  roomMeta: {
    fontSize: 12,
  },
  quickNavRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  inlineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  inlineBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  recentList: {
    gap: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  recentInfo: {
    flex: 1,
    marginRight: 10,
  },
  recentName: {
    fontSize: 14,
    fontWeight: '600',
  },
  recentMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  recentRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recentArea: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  emptyText: {
    fontSize: 13,
  },
});
