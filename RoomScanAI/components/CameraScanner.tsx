import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { RADII } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';

interface CameraScannerProps {
  isScanning: boolean;
  isPaused: boolean;
  onCameraReadyChange?: (ready: boolean) => void;
  onCameraUnavailable?: (reason: string) => void;
}

export function CameraScanner({
  isScanning,
  isPaused,
  onCameraReadyChange,
  onCameraUnavailable,
}: CameraScannerProps) {
  const { theme } = useRoomContext();
  const [permission, requestPermission] = useCameraPermissions();
  const scanLineY = useSharedValue(0);

  useEffect(() => {
    if (isScanning && !isPaused) {
      scanLineY.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      scanLineY.value = withTiming(0.5, { duration: 250 });
    }
  }, [isScanning, isPaused, scanLineY]);

  const animatedScanBeamStyle = useAnimatedStyle(() => ({
    top: `${12 + scanLineY.value * 74}%`,
    opacity: isScanning && !isPaused ? 0.95 : 0.25,
  }));

  if (!permission) {
    return (
      <View
        style={[
          styles.fallbackContainer,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <ActivityIndicator size="large" color={theme.accentBlue} />
        <Text style={[styles.fallbackTitle, { color: theme.textPrimary }]}>
          Checking camera permissions…
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.fallbackContainer,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: theme.accentBlueSoft }]}>
          <Ionicons name="camera-outline" size={32} color={theme.accentBlue} />
        </View>
        <Text style={[styles.fallbackTitle, { color: theme.textPrimary }]}>
          Camera Access Required
        </Text>
        <Text style={[styles.fallbackBody, { color: theme.textSecondary }]}>
          RoomScan AI uses your Android camera for live room preview during scanning. Grant permission to open the live camera feed.
        </Text>
        <Pressable
          onPress={requestPermission}
          style={[styles.permissionBtn, { backgroundColor: theme.accentBlue }]}
        >
          <Ionicons name="shield-checkmark-outline" size={18} color="#FFFFFF" />
          <Text style={styles.permissionBtnText}>Grant Camera Permission</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.cameraWrapper, { borderColor: theme.border }]}>
      <CameraView
        style={styles.camera}
        facing="back"
        onCameraReady={() => onCameraReadyChange?.(true)}
        onMountError={(event) => {
          onCameraUnavailable?.(event.message || 'Camera hardware unavailable on this device.');
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.topHud}>
            <Text style={styles.hudText}>
              {isScanning
                ? isPaused
                  ? 'CAPTURE PAUSED'
                  : 'SIMULATED SCAN ACTIVE'
                : 'LIVE CAMERA READY'}
            </Text>
            <Text style={styles.hudSubtext}>Prototype CV Pipeline</Text>
          </View>

          <View style={styles.reticleFrame}>
            <View style={[styles.corner, styles.tl, { borderColor: theme.accentBlue }]} />
            <View style={[styles.corner, styles.tr, { borderColor: theme.accentBlue }]} />
            <View style={[styles.corner, styles.bl, { borderColor: theme.accentPurple }]} />
            <View style={[styles.corner, styles.br, { borderColor: theme.accentPurple }]} />

            <Animated.View
              style={[
                styles.scanBeam,
                { backgroundColor: theme.accentBlue },
                animatedScanBeamStyle,
              ]}
            />
          </View>

          <View style={styles.bottomHud}>
            <Text style={styles.bottomHint}>
              Pan slowly across walls and corners. Prototype mode generates editable sample room geometry.
            </Text>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraWrapper: {
    height: 300,
    borderRadius: RADII.lg,
    overflow: 'hidden',
    borderWidth: 1,
    backgroundColor: '#0A0C10',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: 'rgba(10, 12, 16, 0.22)',
  },
  topHud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 19, 24, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  hudText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  hudSubtext: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '500',
  },
  reticleFrame: {
    flex: 1,
    marginVertical: 14,
    marginHorizontal: 12,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderWidth: 3,
  },
  tl: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 6 },
  tr: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 6 },
  bl: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 6 },
  br: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 6 },
  scanBeam: {
    position: 'absolute',
    left: 6,
    right: 6,
    height: 2.5,
    borderRadius: 2,
  },
  bottomHud: {
    backgroundColor: 'rgba(17, 19, 24, 0.74)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bottomHint: {
    color: '#CBD5E1',
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  fallbackContainer: {
    height: 300,
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  fallbackBody: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  permissionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
