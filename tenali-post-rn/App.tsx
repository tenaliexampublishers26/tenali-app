import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { AppColors, AppFonts } from './src/core/theme';
import { AppProviders } from './src/providers/AppProviders';

import { SplashScreen } from './src/features/splash/SplashScreen';
import { LoginScreen } from './src/features/auth/LoginScreen';
import { ProfileCompletionScreen } from './src/features/profile/ProfileCompletionScreen';
import { MainNavScreen } from './src/features/navigation/MainNavScreen';
import { ProfileScreen } from './src/features/profile/ProfileScreen';
import { NotificationsScreen } from './src/features/notifications/NotificationsScreen';
import { ChapterListScreen } from './src/features/mcq/ChapterListScreen';
import { McqPracticeScreen } from './src/features/mcq/McqPracticeScreen';
import { LiveTestRunnerScreen } from './src/features/live_tests/LiveTestRunnerScreen';
import { LiveTestResultScreen } from './src/features/live_tests/LiveTestResultScreen';
import { ProtectedPdfViewerScreen } from './src/features/notes/ProtectedPdfViewerScreen';
import { VideoPlayerScreen } from './src/features/videos/VideoPlayerScreen';

import { AdminDashboardScreen } from './src/features/admin/AdminDashboardScreen';
import { AdminMcqScreen } from './src/features/admin/AdminMcqScreen';
import { AdminLiveTestsScreen } from './src/features/admin/AdminLiveTestsScreen';
import { AdminNotesScreen } from './src/features/admin/AdminNotesScreen';
import { AdminStudentsScreen } from './src/features/admin/AdminStudentsScreen';
import { AdminAnnouncementsScreen } from './src/features/admin/AdminAnnouncementsScreen';
import { AdminSettingsScreen } from './src/features/admin/AdminSettingsScreen';
import { AdminAuditLogScreen } from './src/features/admin/AdminAuditLogScreen';
import { AdminContentScreen } from './src/features/admin/AdminContentScreen';
import { AdminVideosScreen } from './src/features/admin/AdminVideosScreen';
import { AdminHomeBannersScreen } from './src/features/admin/AdminHomeBannersScreen';
import { AdminSuggestionsScreen } from './src/features/admin/AdminSuggestionsScreen';

const Stack = createNativeStackNavigator();

const AppNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: AppColors.bgWarm,
  },
  fonts: {
    regular: { fontFamily: Platform.OS === 'web' ? 'Inter' : AppFonts.regular, fontWeight: '400' as const },
    medium: { fontFamily: Platform.OS === 'web' ? 'Inter' : AppFonts.medium, fontWeight: '500' as const },
    bold: { fontFamily: Platform.OS === 'web' ? 'Inter' : AppFonts.semiBold, fontWeight: '600' as const },
    heavy: { fontFamily: Platform.OS === 'web' ? 'Inter' : AppFonts.semiBold, fontWeight: '600' as const },
  },
};

function applyGlobalFont() {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const styleId = 'tenali-inter-font-face';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @font-face { font-family: 'Inter'; src: url(${Inter_400Regular}) format('truetype'); font-weight: 400; font-style: normal; font-display: swap; }
        @font-face { font-family: 'Inter'; src: url(${Inter_500Medium}) format('truetype'); font-weight: 500; font-style: normal; font-display: swap; }
        @font-face { font-family: 'Inter'; src: url(${Inter_600SemiBold}) format('truetype'); font-weight: 600; font-style: normal; font-display: swap; }
        @font-face { font-family: 'Inter'; src: url(${Inter_600SemiBold}) format('truetype'); font-weight: 700; font-style: normal; font-display: swap; }
        @font-face { font-family: 'Inter'; src: url(${Inter_600SemiBold}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }
        @font-face { font-family: 'Inter'; src: url(${Inter_600SemiBold}) format('truetype'); font-weight: 900; font-style: normal; font-display: swap; }
        body, input, textarea, button {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          font-synthesis-weight: none;
        }
      `;
      document.head.appendChild(style);
    }
  }

  const defaultFamily =
    Platform.OS === 'web'
      ? "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
      : AppFonts.regular;

  const textAny = Text as any;
  if (!textAny.defaultProps?.__tenaliFontApplied) {
    textAny.defaultProps = {
      ...(textAny.defaultProps || {}),
      __tenaliFontApplied: true,
      style: [{ fontFamily: defaultFamily }, textAny.defaultProps?.style],
    };
  }
  const inputAny = TextInput as any;
  if (!inputAny.defaultProps?.__tenaliFontApplied) {
    inputAny.defaultProps = {
      ...(inputAny.defaultProps || {}),
      __tenaliFontApplied: true,
      style: [{ fontFamily: defaultFamily }, inputAny.defaultProps?.style],
    };
  }
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      applyGlobalFont();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: AppColors.bgWarm,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={AppColors.primaryNavy} />
      </View>
    );
  }

  applyGlobalFont();

  return (
    <SafeAreaProvider>
      <AppProviders>
        <NavigationContainer theme={AppNavTheme}>
          <StatusBar style="dark" />
          <Stack.Navigator
            initialRouteName="Splash"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="ProfileCompletion" component={ProfileCompletionScreen} />
            <Stack.Screen name="MainNav" component={MainNavScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="ChapterList" component={ChapterListScreen} />
            <Stack.Screen name="McqPractice" component={McqPracticeScreen} />
            <Stack.Screen name="LiveTestRunner" component={LiveTestRunnerScreen} />
            <Stack.Screen name="LiveTestResult" component={LiveTestResultScreen} />
            <Stack.Screen name="ProtectedPdfViewer" component={ProtectedPdfViewerScreen} />
            <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />

            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
            <Stack.Screen name="AdminMcq" component={AdminMcqScreen} />
            <Stack.Screen name="AdminLiveTests" component={AdminLiveTestsScreen} />
            <Stack.Screen name="AdminNotes" component={AdminNotesScreen} />
            <Stack.Screen name="AdminStudents" component={AdminStudentsScreen} />
            <Stack.Screen name="AdminAnnouncements" component={AdminAnnouncementsScreen} />
            <Stack.Screen name="AdminSettings" component={AdminSettingsScreen} />
            <Stack.Screen name="AdminAuditLog" component={AdminAuditLogScreen} />
            <Stack.Screen name="AdminContent" component={AdminContentScreen} />
            <Stack.Screen name="AdminVideos" component={AdminVideosScreen} />
            <Stack.Screen name="AdminHomeBanners" component={AdminHomeBannersScreen} />
            <Stack.Screen name="AdminSuggestions" component={AdminSuggestionsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </AppProviders>
    </SafeAreaProvider>
  );
}
