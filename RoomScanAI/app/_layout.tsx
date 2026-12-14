import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RoomProvider, useRoomContext } from '../context/RoomContext';

function TabNavigator() {
  const { theme } = useRoomContext();

  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.background,
            borderBottomColor: theme.border,
            borderBottomWidth: 1,
          },
          headerTintColor: theme.textPrimary,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 17,
          },
          tabBarStyle: {
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            borderTopWidth: 1,
            height: 64,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarActiveTintColor: theme.accentBlue,
          tabBarInactiveTintColor: theme.textMuted,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            headerTitle: 'RoomScan AI',
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name="home-outline"
                size={size}
                color={focused ? theme.accentBlue : theme.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="scan"
          options={{
            title: 'Scan',
            headerTitle: 'Room Scanner',
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name="scan-outline"
                size={size}
                color={focused ? theme.accentBlue : theme.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="blueprint"
          options={{
            title: 'Blueprints',
            headerTitle: '2D Blueprint',
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name="map-outline"
                size={size}
                color={focused ? theme.accentBlue : theme.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: 'History',
            headerTitle: 'Scan History',
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name="time-outline"
                size={size}
                color={focused ? theme.accentBlue : theme.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            headerTitle: 'Settings',
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name="settings-outline"
                size={size}
                color={focused ? theme.accentBlue : theme.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="configure-room"
          options={{
            href: null,
            headerTitle: 'Configure Room',
          }}
        />
        <Tabs.Screen
          name="model-3d"
          options={{
            href: null,
            headerTitle: '3D Room Model',
          }}
        />
      </Tabs>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RoomProvider>
          <TabNavigator />
        </RoomProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
