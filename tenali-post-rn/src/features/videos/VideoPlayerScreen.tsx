import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { AppColors, AppStyles } from '../../core/theme';
import {
  buildYouTubeEmbedHtmlFromUrl,
  extractYouTubeVideoId,
  getYouTubeAnyEmbedUrl,
  getYouTubeThumbnailUrl,
} from '../../core/utils/youtubeUtils';
import { VideoLesson } from '../../models';
import { useAuth } from '../../providers/AuthContext';
import { TenaliTopAppBar } from '../../shared/TenaliTopAppBar';

interface VideoNoteItem {
  id: string;
  text: string;
  updatedAt: string;
}

export const VideoPlayerScreen: React.FC = () => {
  const route = useRoute<any>();
  const initialVideo: VideoLesson | undefined = route.params?.video;
  const folderVideos: VideoLesson[] = useMemo(
    () =>
      Array.isArray(route.params?.folderVideos) && route.params.folderVideos.length > 0
        ? route.params.folderVideos
        : initialVideo
          ? [initialVideo]
          : [],
    [route.params?.folderVideos, initialVideo]
  );
  const folderName: string = route.params?.folderName || 'Topic Lessons';

  const { user } = useAuth();
  const [currentVideo, setCurrentVideo] = useState<VideoLesson | undefined>(initialVideo);
  const [notesOpen, setNotesOpen] = useState(true);
  const [videoNotes, setVideoNotes] = useState<VideoNoteItem[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const notesStorageKey = useMemo(() => {
    const uid = user?.id || 'guest';
    const vid = currentVideo?.id || 'default';
    return `tenali_video_notes_${uid}_${vid}`;
  }, [user?.id, currentVideo?.id]);

  useEffect(() => {
    let active = true;
    setEditingNoteId(null);
    setNoteInput('');
    AsyncStorage.getItem(notesStorageKey)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setVideoNotes(parsed);
            return;
          }
        }
        setVideoNotes([]);
      })
      .catch(() => {
        if (active) setVideoNotes([]);
      });
    return () => {
      active = false;
    };
  }, [notesStorageKey]);

  const persistNotes = async (next: VideoNoteItem[]) => {
    setVideoNotes(next);
    try {
      await AsyncStorage.setItem(notesStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveNote = async () => {
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (editingNoteId) {
      const next = videoNotes.map((n) =>
        n.id === editingNoteId ? { ...n, text: trimmed, updatedAt: now } : n
      );
      await persistNotes(next);
      setEditingNoteId(null);
    } else {
      const next: VideoNoteItem[] = [
        { id: `vnote-${Date.now()}`, text: trimmed, updatedAt: now },
        ...videoNotes,
      ];
      await persistNotes(next);
    }
    setNoteInput('');
  };

  const handleDeleteNote = async (id: string) => {
    const next = videoNotes.filter((n) => n.id !== id);
    await persistNotes(next);
    if (editingNoteId === id) {
      setEditingNoteId(null);
      setNoteInput('');
    }
  };

  const currentIndex = useMemo(
    () => folderVideos.findIndex((v) => v.id === currentVideo?.id),
    [folderVideos, currentVideo?.id]
  );

  const embedUrl = useMemo(
    () => getYouTubeAnyEmbedUrl(currentVideo?.videoUrl),
    [currentVideo?.videoUrl]
  );

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentVideo(folderVideos[currentIndex - 1]);
  };

  const handleNext = () => {
    if (currentIndex >= 0 && currentIndex < folderVideos.length - 1) {
      setCurrentVideo(folderVideos[currentIndex + 1]);
    }
  };

  const renderPlayer = () => {
    if (!currentVideo) {
      return (
        <View style={styles.playerFallback}>
          <Ionicons name="videocam-off-outline" size={40} color={AppColors.surfaceWhite} />
          <Text style={styles.fallbackText}>No video selected</Text>
        </View>
      );
    }

    if (!embedUrl) {
      if (Platform.OS === 'web') {
        return React.createElement('video', {
          src: currentVideo.videoUrl,
          controls: true,
          style: { width: '100%', height: '100%', backgroundColor: '#000' },
        });
      }
      return (
        <WebView
          source={{ uri: currentVideo.videoUrl }}
          style={styles.webview}
          allowsInlineMediaPlayback
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          setSupportMultipleWindows={false}
        />
      );
    }

    if (Platform.OS === 'web') {
      return React.createElement('iframe', {
        key: embedUrl,
        src: embedUrl,
        title: currentVideo.title,
        sandbox: 'allow-scripts allow-same-origin allow-presentation',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
        allowFullScreen: true,
        style: { width: '100%', height: '100%', border: 'none', backgroundColor: '#000' },
      });
    }

    return (
      <WebView
        key={embedUrl}
        source={{
          html: buildYouTubeEmbedHtmlFromUrl(embedUrl),
          baseUrl: 'https://www.youtube-nocookie.com',
        }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(req) => {
          const url = req.url || '';
          if (
            url === 'about:blank' ||
            url.startsWith('https://www.youtube-nocookie.com/embed/') ||
            url.startsWith('https://www.youtube.com/embed/') ||
            url === 'https://www.youtube-nocookie.com' ||
            url === 'https://www.youtube-nocookie.com/'
          ) {
            return true;
          }
          // Block redirects out to YouTube app / external browser
          return false;
        }}
      />
    );
  };

  return (
    <View style={AppStyles.screenContainer}>
      <TenaliTopAppBar title={folderName} showBack />

      <View style={styles.playerBox}>{renderPlayer()}</View>

      <ScrollView contentContainerStyle={styles.body}>
        {currentVideo && (
          <View style={[AppStyles.card, styles.infoCard]}>
            <View style={styles.badgeRow}>
              <View style={styles.folderBadge}>
                <Ionicons name="folder-open" size={12} color={AppColors.primaryNavy} />
                <Text style={styles.folderBadgeText}>{folderName}</Text>
              </View>
              <View style={styles.langBadge}>
                <Text style={styles.langBadgeText}>
                  {currentVideo.languageCode.toUpperCase()} • {currentVideo.duration}
                </Text>
              </View>
            </View>

            <Text style={styles.videoTitle}>{currentVideo.title}</Text>
            {!!currentVideo.description && (
              <Text style={styles.videoDesc}>{currentVideo.description}</Text>
            )}

            {folderVideos.length > 1 && (
              <View style={styles.navRow}>
                <TouchableOpacity
                  style={[styles.navBtn, currentIndex <= 0 && styles.navBtnDisabled]}
                  disabled={currentIndex <= 0}
                  onPress={handlePrev}
                >
                  <Ionicons name="play-skip-back" size={16} color={AppColors.primaryNavy} />
                  <Text style={styles.navBtnText}>Previous</Text>
                </TouchableOpacity>
                <Text style={styles.counterText}>
                  {currentIndex + 1} / {folderVideos.length}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.navBtn,
                    currentIndex >= folderVideos.length - 1 && styles.navBtnDisabled,
                  ]}
                  disabled={currentIndex >= folderVideos.length - 1}
                  onPress={handleNext}
                >
                  <Text style={styles.navBtnText}>Next</Text>
                  <Ionicons name="play-skip-forward" size={16} color={AppColors.primaryNavy} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Personal Video Study Notes */}
        {currentVideo && (
          <View style={[AppStyles.card, styles.notesCard]}>
            <TouchableOpacity
              style={styles.notesHeader}
              onPress={() => setNotesOpen((prev) => !prev)}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.notesIcon}>
                  <Ionicons name="create-outline" size={16} color={AppColors.primaryNavy} />
                </View>
                <View>
                  <Text style={styles.notesTitle}>
                    My Study Notes ({videoNotes.length})
                  </Text>
                  <Text style={styles.notesSub}>
                    Save important points & key rules for this video
                  </Text>
                </View>
              </View>
              <Ionicons
                name={notesOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={AppColors.primaryNavy}
              />
            </TouchableOpacity>

            {notesOpen && (
              <View style={{ gap: 10 }}>
                <TextInput
                  style={[AppStyles.input, styles.noteInput]}
                  placeholder="Write an important point, rule, or timestamp..."
                  placeholderTextColor={AppColors.textMuted}
                  multiline
                  value={noteInput}
                  onChangeText={setNoteInput}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                  {editingNoteId && (
                    <TouchableOpacity
                      style={styles.noteCancelBtn}
                      onPress={() => {
                        setEditingNoteId(null);
                        setNoteInput('');
                      }}
                    >
                      <Text style={styles.noteCancelText}>Cancel</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.noteSaveBtn, !noteInput.trim() && { opacity: 0.5 }]}
                    disabled={!noteInput.trim()}
                    onPress={handleSaveNote}
                  >
                    <Ionicons name="bookmark-outline" size={15} color="#fff" />
                    <Text style={styles.noteSaveText}>
                      {editingNoteId ? 'Update Point' : 'Save Important Point'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {videoNotes.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    {videoNotes.map((item) => (
                      <View key={item.id} style={styles.noteItem}>
                        <View style={styles.noteBullet} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.noteItemText}>{item.text}</Text>
                          <Text style={styles.noteTime}>Saved at {item.updatedAt}</Text>
                        </View>
                        <TouchableOpacity
                          style={{ padding: 4 }}
                          onPress={() => {
                            setEditingNoteId(item.id);
                            setNoteInput(item.text);
                          }}
                        >
                          <Ionicons name="pencil-outline" size={16} color={AppColors.primaryNavy} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={{ padding: 4 }}
                          onPress={() => handleDeleteNote(item.id)}
                        >
                          <Ionicons name="trash-outline" size={16} color={AppColors.errorRed} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.notesEmpty}>
                    No notes saved for this video yet. Jot down key points above while watching!
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        <Text style={styles.playlistHeader}>
          Lessons in {folderName} ({folderVideos.length})
        </Text>

        <View style={{ gap: 10 }}>
          {folderVideos.map((item, idx) => {
            const active = item.id === currentVideo?.id;
            const thumbId = extractYouTubeVideoId(item.videoUrl);
            const thumb = item.thumbnailUrl || (thumbId ? getYouTubeThumbnailUrl(thumbId) : null);

            return (
              <TouchableOpacity
                key={item.id}
                style={[AppStyles.card, styles.playlistCard, active && styles.playlistCardActive]}
                onPress={() => setCurrentVideo(item)}
              >
                <View style={styles.thumbWrap}>
                  {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.thumb} />
                  ) : (
                    <View style={[styles.thumb, styles.thumbPlaceholder]}>
                      <Ionicons name="videocam" size={20} color={AppColors.surfaceWhite} />
                    </View>
                  )}
                  <View style={styles.thumbOverlay}>
                    <Ionicons
                      name={active ? 'volume-high' : 'play'}
                      size={16}
                      color={AppColors.surfaceWhite}
                    />
                  </View>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.lessonIndex}>
                    Lesson {idx + 1} {active ? '• Now Playing' : ''}
                  </Text>
                  <Text style={styles.lessonTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.lessonMeta}>
                    {item.duration} • {item.languageCode.toUpperCase()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  playerBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    maxHeight: 360,
    backgroundColor: '#000000',
  },
  webview: { flex: 1, backgroundColor: '#000000' },
  playerFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fallbackText: { color: AppColors.surfaceWhite, fontSize: 13, fontWeight: '600' },
  body: { padding: 16, gap: 14, paddingBottom: 32 },
  infoCard: { padding: 14, gap: 8 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  folderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AppColors.surfaceCream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  folderBadgeText: { fontSize: 11, fontWeight: '600', color: AppColors.primaryNavy },
  langBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  langBadgeText: { fontSize: 11, fontWeight: '500', color: AppColors.infoBlue },
  videoTitle: { fontSize: 16, fontWeight: '600', color: AppColors.primaryNavy },
  videoDesc: { fontSize: 13, color: AppColors.textSecondary, lineHeight: 19 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: AppColors.borderSubtle,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: AppColors.surfaceCream,
  },
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: { fontSize: 12, fontWeight: '600', color: AppColors.primaryNavy },
  counterText: { fontSize: 12, fontWeight: '500', color: AppColors.textSecondary },
  playlistHeader: { fontSize: 15, fontWeight: '600', color: AppColors.primaryNavy, marginTop: 2 },
  playlistCard: { padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  playlistCardActive: {
    borderColor: AppColors.secondaryMaroon,
    borderWidth: 1.5,
    backgroundColor: '#FFFBF5',
  },
  thumbWrap: { width: 104, height: 60, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  thumb: { width: '100%', height: '100%' },
  thumbPlaceholder: {
    backgroundColor: AppColors.primaryNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbOverlay: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(142, 27, 27, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonIndex: { fontSize: 10, fontWeight: '600', color: AppColors.secondaryMaroon },
  lessonTitle: { fontSize: 13, fontWeight: '600', color: AppColors.primaryNavy, marginTop: 2 },
  lessonMeta: { fontSize: 11, fontWeight: '600', color: AppColors.textSecondary, marginTop: 2 },
  notesCard: { padding: 14, gap: 12 },
  notesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  notesIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: AppColors.goldGradientStart,
    borderWidth: 1,
    borderColor: AppColors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesTitle: { fontSize: 14, fontWeight: '600', color: AppColors.primaryNavy },
  notesSub: { fontSize: 11, color: AppColors.textSecondary },
  noteInput: { minHeight: 72, textAlignVertical: 'top', fontSize: 13 },
  noteSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.primaryNavy,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  noteSaveText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  noteCancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
  },
  noteCancelText: { fontSize: 12, fontWeight: '500', color: AppColors.textSecondary },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: AppColors.bgWarm,
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
  },
  noteBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: AppColors.secondaryMaroon,
    marginTop: 6,
  },
  noteItemText: { fontSize: 13, color: AppColors.textPrimary, lineHeight: 19 },
  noteTime: { fontSize: 10, color: AppColors.textMuted, marginTop: 3 },
  notesEmpty: { fontSize: 12, color: AppColors.textMuted, textAlign: 'center', paddingVertical: 6 },
});
