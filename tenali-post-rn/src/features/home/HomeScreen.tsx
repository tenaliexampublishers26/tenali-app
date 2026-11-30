import React, { useCallback, useEffect } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AppColors, AppStyles } from '../../core/theme';
import { DataSync } from '../../core/utils/dataSync';
import { useAuth } from '../../providers/AuthContext';
import { useLmsAdmin } from '../../providers/LmsAdminContext';
import { useNotifications } from '../../providers/NotificationContext';

interface Props {
  onSelectTab: (tab: string) => void;
}

export const HomeScreen: React.FC<Props> = ({ onSelectTab }) => {
  const navigation = useNavigation<any>();
  const { user, isAdmin } = useAuth();
  const { settings, loadPublicSettings } = useLmsAdmin();
  const { loadAnnouncements } = useNotifications();

  const refreshHome = useCallback(async () => {
    loadPublicSettings();
    loadAnnouncements(user?.id, isAdmin);
  }, [user?.id, isAdmin]);

  useEffect(() => {
    refreshHome();
    return DataSync.subscribe((topic) => {
      if (
        topic === 'all' ||
        topic === 'settings' ||
        topic === 'announcements'
      ) {
        refreshHome();
      }
    });
  }, [refreshHome]);

  useFocusEffect(
    useCallback(() => {
      refreshHome();
    }, [refreshHome])
  );

  if (settings.maintenanceMode && !isAdmin) {
    return (
      <View style={[AppStyles.screenContainer, styles.maintenance]}>
        <Ionicons name="construct-outline" size={56} color={AppColors.secondaryMaroon} />
        <Text style={styles.maintTitle}>Portal Under Maintenance</Text>
        <Text style={styles.maintSub}>
          We are upgrading TENALI POST with new departmental exam materials. Please check back shortly.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={AppStyles.screenContainer}
      contentContainerStyle={styles.scroll}
    >
      {/* Live Notification Ticker */}
      {settings.liveNotificationEnabled && settings.liveNotificationText.trim().length > 0 && (
        <TouchableOpacity
          style={styles.ticker}
          onPress={() => {
            if (settings.liveNotificationLink) {
              Linking.openURL(settings.liveNotificationLink).catch(() => {});
            }
          }}
        >
          <Ionicons name="megaphone" size={16} color={AppColors.surfaceWhite} />
          <Text style={styles.tickerText} numberOfLines={2}>
            {settings.liveNotificationText}
          </Text>
        </TouchableOpacity>
      )}

      {/* Gold Framed Welcome Card */}
      <LinearGradient
        colors={[AppColors.goldGradientStart, AppColors.goldGradientEnd]}
        style={styles.welcomeCard}
      >
        <View style={styles.welcomeTop}>
          <View style={styles.sessionChip}>
            <Text style={styles.sessionText}>SESSION 2026</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
            <Ionicons name="person-circle-outline" size={28} color={AppColors.primaryNavy} />
          </TouchableOpacity>
        </View>
        <Text style={styles.welcomeHello}>
          Welcome back, {user?.fullName?.split(' ')[0] || 'Aspirant'}!
        </Text>
        <Text style={styles.welcomeSub}>
          {user?.location || user?.postalCircle || 'India Post Departmental Exam Preparation'}
        </Text>
      </LinearGradient>

      {/* Live Test Banner */}
      {settings.liveTestEnabled && (
        <TouchableOpacity
          style={styles.liveBanner}
          onPress={() => onSelectTab('LiveTestsTab')}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.livePillText}>LIVE MOCK TESTS</Text>
            </View>
            <Text style={styles.liveTitle}>TENALI POST Free Mock Test</Text>
            <Text style={styles.liveSub}>
              Attempt timed & untimed tests and check your All-India Merit Rank.
            </Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={34} color={AppColors.surfaceWhite} />
        </TouchableOpacity>
      )}

      {/* Quick Action Grid */}
      <Text style={styles.sectionHeading}>Study Modules</Text>
      <View style={styles.grid}>
        {settings.mcqEnabled && (
          <QuickModuleCard
            icon="checkmark-done"
            title={'MCQ\nPractice'}
            colors={['#E4405F', '#D92B4E']}
            accentColor="#D92B4E"
            onPress={() => onSelectTab('McqTab')}
          />
        )}
        <QuickModuleCard
          icon="book"
          title={'Study\nNotes'}
          colors={['#6E4F32', '#523820']}
          accentColor="#523820"
          onPress={() => onSelectTab('NotesTab')}
        />
        <QuickModuleCard
          icon="play"
          title={'Video\nLessons'}
          colors={['#2563EB', '#1D4ED8']}
          accentColor="#1D4ED8"
          onPress={() => onSelectTab('VideosTab')}
        />
        <QuickModuleCard
          icon="notifications"
          title={'Exam\nAnnouncements'}
          colors={['#32B768', '#1F9650']}
          accentColor="#1F9650"
          onPress={() => navigation.navigate('Notifications')}
        />
      </View>
    </ScrollView>
  );
};

const QuickModuleCard: React.FC<{
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  colors: [string, string];
  accentColor: string;
  onPress: () => void;
}> = ({ icon, title, colors, accentColor, onPress }) => (
  <TouchableOpacity style={styles.moduleTouch} activeOpacity={0.88} onPress={onPress}>
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.moduleCard}
    >
      <Text style={styles.moduleTitle} numberOfLines={2}>
        {title}
      </Text>
      <View style={styles.moduleFooter}>
        <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
        <View style={styles.moduleBadgeWrap}>
          <View style={styles.moduleCircleDecor} />
          <View style={styles.moduleIconBadge}>
            <Ionicons name={icon} size={20} color={accentColor} />
          </View>
        </View>
      </View>
    </LinearGradient>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 16, paddingBottom: 32 },
  maintenance: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  maintTitle: { fontSize: 20, fontWeight: '600', color: AppColors.primaryNavy },
  maintSub: { fontSize: 14, color: AppColors.textSecondary, textAlign: 'center' },
  ticker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: AppColors.primaryNavy,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tickerText: { flex: 1, color: AppColors.goldGradientStart, fontSize: 12, fontWeight: '500' },
  welcomeCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderColor: AppColors.goldBorder,
  },
  welcomeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sessionChip: {
    backgroundColor: AppColors.goldChipBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sessionText: { fontSize: 10, fontWeight: '600', color: AppColors.primaryNavy },
  welcomeHello: { fontSize: 20, fontWeight: '600', color: AppColors.primaryNavy },
  welcomeSub: { fontSize: 13, color: AppColors.textSecondary, marginTop: 2 },
  liveBanner: {
    backgroundColor: AppColors.secondaryMaroon,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ADE80' },
  livePillText: { color: AppColors.surfaceWhite, fontSize: 10, fontWeight: '600' },
  liveTitle: { color: AppColors.surfaceWhite, fontSize: 16, fontWeight: '600' },
  liveSub: { color: '#FEE2E2', fontSize: 12 },
  sectionHeading: { fontSize: 16, fontWeight: '600', color: AppColors.primaryNavy },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  moduleTouch: {
    width: '48%',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  moduleCard: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 118,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  moduleTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    color: AppColors.surfaceWhite,
  },
  moduleFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  moduleBadgeWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleCircleDecor: {
    position: 'absolute',
    top: -8,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  moduleIconBadge: {
    width: 40,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
