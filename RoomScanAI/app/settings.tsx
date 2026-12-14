import { Ionicons } from '@expo/vector-icons';
import { useCameraPermissions } from 'expo-camera';
import Constants from 'expo-constants';
import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { DashboardCard } from '../components/DashboardCard';
import { RADII, SPACING, THEMES, ThemePreset } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';

export default function SettingsScreen() {
  const { settings, theme, scans, updateSettings, clearHistory } = useRoomContext();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Scan History',
      `Delete all ${scans.length} saved room scan(s) from local storage?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => void clearHistory(),
        },
      ]
    );
  };

  const permissionLabel = !cameraPermission
    ? 'Checking…'
    : cameraPermission.granted
    ? 'Granted'
    : cameraPermission.canAskAgain
    ? 'Not Granted'
    : 'Denied (Enable in Android Settings)';

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Theme Selection */}
      <DashboardCard title="Appearance Theme" subtitle="Choose dark architectural palette">
        <View style={styles.themeRow}>
          {(['charcoal', 'obsidian', 'blueprint'] as ThemePreset[]).map((key) => {
            const palette = THEMES[key];
            const active = settings.theme === key;
            return (
              <Pressable
                key={key}
                onPress={() => void updateSettings({ theme: key })}
                style={[
                  styles.themeOption,
                  {
                    backgroundColor: palette.background,
                    borderColor: active ? theme.accentBlue : theme.border,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
              >
                <View style={styles.swatchRow}>
                  <View style={[styles.swatch, { backgroundColor: palette.accentBlue }]} />
                  <View style={[styles.swatch, { backgroundColor: palette.accentPurple }]} />
                </View>
                <Text style={[styles.themeLabel, { color: palette.textPrimary }]}>
                  {palette.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </DashboardCard>

      {/* Measurement & Viewer Preferences */}
      <DashboardCard title="Measurement & Display">
        <View style={styles.prefRow}>
          <View>
            <Text style={[styles.prefTitle, { color: theme.textPrimary }]}>
              Measurement Units
            </Text>
            <Text style={[styles.prefSub, { color: theme.textMuted }]}>
              Switch between meters and feet
            </Text>
          </View>
          <View style={styles.unitGroup}>
            {(['meters', 'feet'] as const).map((unit) => {
              const active = settings.unit === unit;
              return (
                <Pressable
                  key={unit}
                  onPress={() => void updateSettings({ unit })}
                  style={[
                    styles.unitBtn,
                    {
                      backgroundColor: active ? theme.accentBlue : theme.surfaceElevated,
                      borderColor: active ? theme.accentBlue : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.unitText,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {unit === 'meters' ? 'm / m²' : 'ft / sq ft'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.prefRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.prefTitle, { color: theme.textPrimary }]}>
              Show 2D Blueprint Grid
            </Text>
            <Text style={[styles.prefSub, { color: theme.textMuted }]}>
              Display CAD grid lines behind floor plans
            </Text>
          </View>
          <Switch
            value={settings.showBlueprintGrid}
            onValueChange={(v) => void updateSettings({ showBlueprintGrid: v })}
            trackColor={{ false: theme.border, true: theme.accentBlue }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.prefRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.prefTitle, { color: theme.textPrimary }]}>
              Show 3D Dimension HUD
            </Text>
            <Text style={[styles.prefSub, { color: theme.textMuted }]}>
              Overlay live measurements inside 3D viewport
            </Text>
          </View>
          <Switch
            value={settings.show3DDimensions}
            onValueChange={(v) => void updateSettings({ show3DDimensions: v })}
            trackColor={{ false: theme.border, true: theme.accentPurple }}
            thumbColor="#FFFFFF"
          />
        </View>
      </DashboardCard>

      {/* Camera Permissions */}
      <DashboardCard title="Camera Permission Status">
        <View style={styles.permRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.prefTitle, { color: theme.textPrimary }]}>
              Android Camera Access
            </Text>
            <Text
              style={[
                styles.permStatus,
                {
                  color: cameraPermission?.granted ? theme.success : theme.warning,
                },
              ]}
            >
              {permissionLabel}
            </Text>
          </View>
          {!cameraPermission?.granted ? (
            <Pressable
              onPress={() => void requestCameraPermission()}
              style={[styles.permBtn, { backgroundColor: theme.accentBlue }]}
            >
              <Text style={styles.permBtnText}>Request</Text>
            </Pressable>
          ) : (
            <Ionicons name="checkmark-circle" size={24} color={theme.success} />
          )}
        </View>
      </DashboardCard>

      {/* Storage & Clear History */}
      <DashboardCard title="Local Data">
        <Pressable
          onPress={handleClearHistory}
          disabled={scans.length === 0}
          style={[
            styles.dangerBtn,
            {
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              borderColor: theme.danger,
              opacity: scans.length === 0 ? 0.5 : 1,
            },
          ]}
        >
          <Ionicons name="trash-outline" size={18} color={theme.danger} />
          <Text style={[styles.dangerBtnText, { color: theme.danger }]}>
            Clear Scan History ({scans.length})
          </Text>
        </Pressable>
      </DashboardCard>

      {/* App Information */}
      <DashboardCard title="App Information">
        <Text style={[styles.infoLine, { color: theme.textPrimary }]}>
          RoomScan AI · Version {Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
        <Text style={[styles.infoDesc, { color: theme.textSecondary }]}>
          Built with React Native, Expo Router, Expo Camera, React Native SVG, Three.js (Expo GL), and AsyncStorage. Camera scanning uses a clearly labelled prototype pipeline generating editable sample room geometry unless paired with dedicated depth/LiDAR sensors.
        </Text>
      </DashboardCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACING.md, gap: SPACING.md, paddingBottom: 36 },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOption: {
    flex: 1,
    padding: 12,
    borderRadius: RADII.sm,
    gap: 8,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  themeLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  prefTitle: { fontSize: 14, fontWeight: '600' },
  prefSub: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, marginVertical: 10 },
  unitGroup: { flexDirection: 'row', gap: 6 },
  unitBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  unitText: { fontSize: 12, fontWeight: '600' },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  permStatus: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  permBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  permBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  dangerBtnText: { fontSize: 14, fontWeight: '700' },
  infoLine: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  infoDesc: { fontSize: 12, lineHeight: 18 },
});
