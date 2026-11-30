import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { DataSync, DataSyncTopic } from '../core/utils/dataSync';
import { AdminService } from '../services/adminService';
import { LmsAdminService } from '../services/lmsAdminService';
import { SupabaseService } from '../services/supabaseService';
import { AuthProvider } from './AuthContext';
import { McqProvider } from './McqContext';
import { LiveTestProvider } from './LiveTestContext';
import { NotificationProvider } from './NotificationContext';
import { AdminProvider } from './AdminContext';
import { LmsAdminProvider } from './LmsAdminContext';

const TABLE_TOPIC_MAP: Array<[string, DataSyncTopic]> = [
  ['exams', 'exams'],
  ['chapters', 'mcq'],
  ['questions', 'mcq'],
  ['mcq_topics', 'mcq'],
  ['mcq_chapters', 'mcq'],
  ['mcq_question_sets', 'mcq'],
  ['mcq_questions', 'mcq'],
  ['live_test_folders', 'liveTests'],
  ['live_tests', 'liveTests'],
  ['live_test_questions', 'liveTests'],
  ['note_folders', 'notes'],
  ['pdf_materials', 'notes'],
  ['study_notes', 'notes'],
  ['video_folders', 'videos'],
  ['videos', 'videos'],
  ['announcements', 'announcements'],
  ['settings', 'settings'],
];

const LiveSyncBridge: React.FC = () => {
  useEffect(() => {
    const refreshLocalAndNotify = async (topic: DataSyncTopic = 'all') => {
      await Promise.all([
        AdminService.reloadFromStorage(),
        LmsAdminService.reloadFromStorage(),
      ]);
      DataSync.emit(topic);
    };

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshLocalAndNotify('all');
      }
    });

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshLocalAndNotify('all');
      }
    };
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    let channel: any = null;
    const client = SupabaseService.client;
    if (client) {
      try {
        channel = client.channel('tenali-live-sync');
        for (const [table, topic] of TABLE_TOPIC_MAP) {
          channel = channel.on(
            'postgres_changes',
            { event: '*', schema: 'public', table },
            () => {
              DataSync.emit(topic);
            }
          );
        }
        channel.subscribe();
      } catch {
        channel = null;
      }
    }

    return () => {
      appStateSub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (channel && client) {
        try {
          client.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return null;
};

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <AuthProvider>
      <McqProvider>
        <LiveTestProvider>
          <NotificationProvider>
            <AdminProvider>
              <LmsAdminProvider>
                <LiveSyncBridge />
                {children}
              </LmsAdminProvider>
            </AdminProvider>
          </NotificationProvider>
        </LiveTestProvider>
      </McqProvider>
    </AuthProvider>
  );
};
