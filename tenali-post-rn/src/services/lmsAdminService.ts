import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConstants } from '../core/constants';
import { DataSync } from '../core/utils/dataSync';
import { ImportParseResult } from '../core/utils/mcqImportParser';
import { SizeFormatter } from '../core/utils/sizeFormatter';
import {
  defaultLmsSettings,
  LiveTestFolder,
  liveTestFolderFromJson,
  LmsAuditLog,
  LmsLiveTest,
  lmsLiveTestFromJson,
  LmsLiveTestQuestion,
  lmsLiveTestQuestionFromJson,
  LmsLiveTestSubmission,
  lmsLiveTestSubmissionFromJson,
  LmsMcqQuestion,
  lmsMcqQuestionFromJson,
  LmsSettings,
  lmsSettingsFromKeyValueRows,
  LmsStudentSummary,
  McqAttemptRecord,
  McqChapter,
  mcqChapterFromJson,
  McqImportLog,
  McqMedium,
  mcqMediumFromJson,
  McqQuestionSet,
  mcqQuestionSetFromJson,
  McqTopic,
  mcqTopicFromJson,
  NoteFolder,
  noteFolderFromJson,
  PdfMaterial,
  pdfMaterialFromJson,
} from '../models/lms';
import { AuthService } from './authService';
import { SupabaseService } from './supabaseService';

const uid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
const LMS_STORE_STORAGE_KEY = 'tenali_post_lms_store_v1';

class LmsAdminServiceClass {
  private _settings: LmsSettings = { ...defaultLmsSettings };
  private _auditLogs: LmsAuditLog[] = [];
  private _topics: McqTopic[] = [];
  private _chapters: McqChapter[] = [];
  private _mediums: McqMedium[] = [];
  private _questionSets: McqQuestionSet[] = [];
  private _mcqQuestions: LmsMcqQuestion[] = [];
  private _importLogs: McqImportLog[] = [];
  private _mcqAttempts: McqAttemptRecord[] = [];
  private _bookmarksByUser: Record<string, Set<string>> = {};

  private _liveTestFolders: LiveTestFolder[] = [];
  private _liveTests: LmsLiveTest[] = [];
  private _liveTestQuestions: LmsLiveTestQuestion[] = [];
  private _liveTestSubmissions: LmsLiveTestSubmission[] = [];

  private _noteFolders: NoteFolder[] = [];
  private _pdfMaterials: PdfMaterial[] = [];
  private _localUsers: Record<string, any>[] = [];
  private _hydrated = false;

  constructor() {
    this._seedInitialLocalData();
  }

  private get _hasLiveAuthSession(): boolean {
    const c = SupabaseService.client;
    return c !== null && !AuthService.isLocalSession;
  }

  private _mergeById<T extends { id: string }>(local: T[], remote: T[]): T[] {
    if (remote.length === 0) return [...local];
    const remoteMap = new Map<string, T>();
    for (const r of remote) remoteMap.set(r.id, r);
    const merged: T[] = remote.slice();
    for (const l of local) {
      if (!remoteMap.has(l.id)) {
        merged.push(l);
      }
    }
    return merged;
  }

  private async _syncFetch(table: string, orderCol?: string): Promise<any[] | null> {
    if (!SupabaseService.client) return null;
    try {
      let q: any = SupabaseService.client.from(table).select();
      if (orderCol) q = q.order(orderCol);
      const { data, error } = await q;
      if (!error && Array.isArray(data)) return data;
    } catch {
      // ignore missing table or network issues
    }
    return null;
  }

  private async _syncUpsert(
    table: string,
    rows: Record<string, any> | Record<string, any>[]
  ): Promise<void> {
    if (!this._hasLiveAuthSession || !SupabaseService.client) return;
    if (Array.isArray(rows) && rows.length === 0) return;
    try {
      const { error } = await SupabaseService.client.from(table).upsert(rows);
      if (error) {
        console.warn(`[LmsAdminService] upsert ${table} warning:`, error.message);
      }
    } catch {
      // ignore missing table or RLS notice
    }
  }

  private async _syncDelete(table: string, column: string, value: string): Promise<void> {
    if (!this._hasLiveAuthSession || !SupabaseService.client) return;
    try {
      await SupabaseService.client.from(table).delete().eq(column, value);
    } catch {
      // ignore
    }
  }

  private async _syncDeleteIn(table: string, column: string, values: string[]): Promise<void> {
    if (!this._hasLiveAuthSession || !SupabaseService.client || values.length === 0) return;
    try {
      await SupabaseService.client.from(table).delete().in(column, values);
    } catch {
      // ignore
    }
  }

  private _seedInitialLocalData() {
    if (this._mediums.length > 0) return;

    this._mediums = [
      { id: 'med-en', code: 'en', displayName: 'English', isActive: true },
      { id: 'med-te', code: 'te', displayName: 'Telugu', isActive: true },
      { id: 'med-hi', code: 'hi', displayName: 'Hindi', isActive: true },
    ];
  }

  async hydrate(): Promise<void> {
    if (this._hydrated) return;
    this._hydrated = true;
    try {
      const raw = await AsyncStorage.getItem(LMS_STORE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.settings) this._settings = { ...defaultLmsSettings, ...parsed.settings };
      if (Array.isArray(parsed.topics)) this._topics = parsed.topics;
      if (Array.isArray(parsed.chapters)) this._chapters = parsed.chapters;
      if (Array.isArray(parsed.mediums) && parsed.mediums.length > 0) this._mediums = parsed.mediums;
      if (Array.isArray(parsed.questionSets)) this._questionSets = parsed.questionSets;
      if (Array.isArray(parsed.mcqQuestions)) this._mcqQuestions = parsed.mcqQuestions;
      if (Array.isArray(parsed.liveTestFolders)) this._liveTestFolders = parsed.liveTestFolders;
      if (Array.isArray(parsed.liveTests)) this._liveTests = parsed.liveTests;
      if (Array.isArray(parsed.liveTestQuestions)) this._liveTestQuestions = parsed.liveTestQuestions;
      if (Array.isArray(parsed.liveTestSubmissions)) this._liveTestSubmissions = parsed.liveTestSubmissions;
      if (Array.isArray(parsed.noteFolders)) this._noteFolders = parsed.noteFolders;
      if (Array.isArray(parsed.pdfMaterials)) this._pdfMaterials = parsed.pdfMaterials;
      if (Array.isArray(parsed.auditLogs)) this._auditLogs = parsed.auditLogs;
    } catch (e) {
      console.warn('[LmsAdminService] Local store hydration notice:', e);
    }
  }

  async reloadFromStorage(): Promise<void> {
    this._hydrated = false;
    await this.hydrate();
  }

  private async _persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        LMS_STORE_STORAGE_KEY,
        JSON.stringify({
          settings: this._settings,
          topics: this._topics,
          chapters: this._chapters,
          mediums: this._mediums,
          questionSets: this._questionSets,
          mcqQuestions: this._mcqQuestions,
          liveTestFolders: this._liveTestFolders,
          liveTests: this._liveTests,
          liveTestQuestions: this._liveTestQuestions,
          liveTestSubmissions: this._liveTestSubmissions,
          noteFolders: this._noteFolders,
          pdfMaterials: this._pdfMaterials,
          auditLogs: this._auditLogs.slice(0, 100),
        })
      );
    } catch (e) {
      console.warn('[LmsAdminService] Local store persist notice:', e);
    }
  }

  private _recordLocalAudit(params: {
    actionType: string;
    targetType: string;
    targetName: string;
    previousValue?: Record<string, any> | null;
    newValue?: Record<string, any> | null;
  }) {
    const user = AuthService.currentUser;
    this._auditLogs.unshift({
      id: uid(),
      adminId: user?.id ?? 'admin-01',
      adminName: user?.fullName ?? 'Tenali Postal Admin',
      adminEmail: user?.email ?? AppConstants.authorizedAdminEmail,
      actionType: params.actionType,
      targetType: params.targetType,
      targetName: params.targetName,
      previousValue: params.previousValue ?? null,
      newValue: params.newValue ?? null,
      ipAddress: 'mobile-app',
      locationName: 'Tenali, Andhra Pradesh, India',
      createdAt: new Date().toISOString(),
    });
  }

  // 1. Settings & Audit
  async getSettings(): Promise<LmsSettings> {
    await this.hydrate();
    if (this._hasLiveAuthSession && SupabaseService.client) {
      try {
        const { data } = await SupabaseService.client.from('settings').select('key, value');
        if (data) {
          this._settings = lmsSettingsFromKeyValueRows(data);
          await this._persist();
          return this._settings;
        }
      } catch {
        // fallback
      }
    }
    return this._settings;
  }

  async toggleMcqEnabled(enabled: boolean): Promise<void> {
    await this.hydrate();
    const prev = { mcq_enabled: String(this._settings.mcqEnabled) };
    if (this._hasLiveAuthSession && SupabaseService.client) {
      try {
        await SupabaseService.client.from('settings').upsert(
          { key: 'mcq_enabled', value: String(enabled), updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      } catch {
        // ignore
      }
    }
    this._settings = { ...this._settings, mcqEnabled: enabled };
    this._recordLocalAudit({
      actionType: 'TOGGLE_MCQ',
      targetType: 'settings',
      targetName: 'mcq_enabled',
      previousValue: prev,
      newValue: { mcq_enabled: String(enabled) },
    });
    await this._persist();
    DataSync.emit('settings');
  }

  async toggleLiveTestEnabled(enabled: boolean): Promise<void> {
    await this.hydrate();
    const prev = { live_test_enabled: String(this._settings.liveTestEnabled) };
    if (this._hasLiveAuthSession && SupabaseService.client) {
      try {
        await SupabaseService.client.from('settings').upsert(
          { key: 'live_test_enabled', value: String(enabled), updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      } catch {
        // ignore
      }
    }
    this._settings = { ...this._settings, liveTestEnabled: enabled };
    this._recordLocalAudit({
      actionType: 'TOGGLE_LIVE_TESTS',
      targetType: 'settings',
      targetName: 'live_test_enabled',
      previousValue: prev,
      newValue: { live_test_enabled: String(enabled) },
    });
    await this._persist();
    DataSync.emit('settings');
  }

  async updateSettings(next: LmsSettings): Promise<void> {
    await this.hydrate();
    const prev = { ...this._settings };
    this._settings = next;
    this._recordLocalAudit({
      actionType: 'UPDATE_SETTINGS',
      targetType: 'settings',
      targetName: 'Global LMS Settings',
      previousValue: prev,
      newValue: next,
    });
    await this._persist();
    DataSync.emit('settings');
  }

  async updateAdminProfile(name: string, phone: string, _newPassword?: string): Promise<void> {
    const current = AuthService.currentUser;
    if (current) {
      AuthService.setCurrentUser(
        { ...current, fullName: name.trim(), phoneNumber: phone.trim() },
        true
      );
    }
    this._recordLocalAudit({
      actionType: 'UPDATE_PROFILE',
      targetType: 'admin',
      targetName: name.trim(),
    });
  }

  async getAuditLogs(targetType = 'all', search = ''): Promise<LmsAuditLog[]> {
    return this._auditLogs.filter((log) => {
      if (targetType !== 'all' && log.targetType !== targetType) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          log.actionType.toLowerCase().includes(q) ||
          log.targetName.toLowerCase().includes(q) ||
          log.adminEmail.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }

  // 2. MCQ Hierarchy
  async getTopics(publishedOnly = false): Promise<McqTopic[]> {
    await this.hydrate();
    const [remoteTopics, remoteChapters, remoteQuestions] = await Promise.all([
      this._syncFetch('mcq_topics', 'display_order'),
      this._syncFetch('mcq_chapters', 'display_order'),
      this._syncFetch('mcq_questions', 'display_order'),
    ]);
    let changed = false;
    if (remoteTopics && remoteTopics.length > 0) {
      this._topics = this._mergeById(this._topics, remoteTopics.map(mcqTopicFromJson));
      changed = true;
    }
    if (remoteChapters && remoteChapters.length > 0) {
      this._chapters = this._mergeById(this._chapters, remoteChapters.map(mcqChapterFromJson));
      changed = true;
    }
    if (remoteQuestions && remoteQuestions.length > 0) {
      this._mcqQuestions = this._mergeById(
        this._mcqQuestions,
        remoteQuestions.map(lmsMcqQuestionFromJson)
      );
      changed = true;
    }
    if (changed) await this._persist();

    return this._topics
      .filter((t) => !publishedOnly || t.isPublished)
      .map((t) => {
        const chapters = this._chapters.filter((c) => c.topicId === t.id);
        const qCount = this._mcqQuestions.filter((q) =>
          chapters.some((c) => c.id === q.chapterId)
        ).length;
        return { ...t, chapterCount: chapters.length, questionCount: qCount };
      });
  }

  async createTopic(params: {
    name: string;
    parentId?: string | null;
    description?: string;
    displayOrder?: number;
    isPublished?: boolean;
  }): Promise<McqTopic> {
    await this.hydrate();
    const topic: McqTopic = {
      id: uid(),
      slug: SizeFormatter.slugify(params.name),
      name: params.name.trim(),
      category: 'Departmental Rules',
      description: params.description ?? '',
      icon: 'book-open',
      displayOrder: params.displayOrder ?? this._topics.length + 1,
      isPublished: params.isPublished ?? true,
      isActive: true,
      parentId: params.parentId ?? null,
      chapterCount: 0,
      questionCount: 0,
    };
    this._topics.push(topic);
    await this._syncUpsert('mcq_topics', {
      id: topic.id,
      slug: topic.slug,
      name: topic.name,
      category: topic.category,
      description: topic.description,
      icon: topic.icon,
      display_order: topic.displayOrder,
      is_published: topic.isPublished,
      is_active: topic.isActive,
      parent_id: topic.parentId ?? null,
    });
    this._recordLocalAudit({
      actionType: 'CREATE_TOPIC',
      targetType: 'mcq_topic',
      targetName: topic.name,
    });
    await this._persist();
    DataSync.emit('mcq');
    return topic;
  }

  async updateTopic(topic: McqTopic): Promise<void> {
    await this.hydrate();
    const idx = this._topics.findIndex((t) => t.id === topic.id);
    if (idx !== -1) this._topics[idx] = topic;
    await this._syncUpsert('mcq_topics', {
      id: topic.id,
      slug: topic.slug,
      name: topic.name,
      category: topic.category,
      description: topic.description,
      icon: topic.icon,
      display_order: topic.displayOrder,
      is_published: topic.isPublished,
      is_active: topic.isActive,
      parent_id: topic.parentId ?? null,
    });
    this._recordLocalAudit({
      actionType: 'UPDATE_TOPIC',
      targetType: 'mcq_topic',
      targetName: topic.name,
    });
    await this._persist();
    DataSync.emit('mcq');
  }

  async deleteTopicTree(topicId: string): Promise<void> {
    await this.hydrate();
    const chIds = this._chapters.filter((c) => c.topicId === topicId).map((c) => c.id);
    this._mcqQuestions = this._mcqQuestions.filter((q) => !chIds.includes(q.chapterId ?? ''));
    this._questionSets = this._questionSets.filter((s) => !chIds.includes(s.chapterId));
    this._chapters = this._chapters.filter((c) => c.topicId !== topicId);
    this._topics = this._topics.filter((t) => t.id !== topicId);
    await this._syncDeleteIn('mcq_questions', 'chapter_id', chIds);
    await this._syncDeleteIn('mcq_question_sets', 'chapter_id', chIds);
    await this._syncDelete('mcq_chapters', 'topic_id', topicId);
    await this._syncDelete('mcq_topics', 'id', topicId);
    this._recordLocalAudit({
      actionType: 'DELETE_TOPIC',
      targetType: 'mcq_topic',
      targetName: topicId,
    });
    await this._persist();
    DataSync.emit('mcq');
  }

  async getChapters(topicId: string, publishedOnly = false): Promise<McqChapter[]> {
    await this.hydrate();
    const [remoteChapters, remoteSets, remoteQuestions] = await Promise.all([
      this._syncFetch('mcq_chapters', 'display_order'),
      this._syncFetch('mcq_question_sets', 'created_at'),
      this._syncFetch('mcq_questions', 'display_order'),
    ]);
    let changed = false;
    if (remoteChapters && remoteChapters.length > 0) {
      this._chapters = this._mergeById(this._chapters, remoteChapters.map(mcqChapterFromJson));
      changed = true;
    }
    if (remoteSets && remoteSets.length > 0) {
      this._questionSets = this._mergeById(
        this._questionSets,
        remoteSets.map(mcqQuestionSetFromJson)
      );
      changed = true;
    }
    if (remoteQuestions && remoteQuestions.length > 0) {
      this._mcqQuestions = this._mergeById(
        this._mcqQuestions,
        remoteQuestions.map(lmsMcqQuestionFromJson)
      );
      changed = true;
    }
    if (changed) await this._persist();

    return this._chapters
      .filter((c) => {
        if (c.topicId !== topicId) return false;
        if (!publishedOnly || c.isPublished) return true;
        const hasPublishedQs = this._mcqQuestions.some(
          (q) => q.chapterId === c.id && q.status === 'published'
        );
        const hasPublishedSets = this._questionSets.some(
          (s) => s.chapterId === c.id && s.status === 'published'
        );
        return hasPublishedQs || hasPublishedSets;
      })
      .map((c) => {
        const qCount = this._mcqQuestions.filter((q) => q.chapterId === c.id).length;
        const pubSets = this._questionSets.filter(
          (s) => s.chapterId === c.id && s.status === 'published'
        ).length;
        return { ...c, questionCount: qCount, publishedSetsCount: pubSets };
      });
  }

  async createChapter(params: {
    topicId: string;
    title: string;
    description?: string;
    displayOrder?: number;
    isPublished?: boolean;
  }): Promise<McqChapter> {
    await this.hydrate();
    const chapter: McqChapter = {
      id: uid(),
      topicId: params.topicId,
      title: params.title.trim(),
      slug: SizeFormatter.slugify(params.title),
      description: params.description ?? null,
      displayOrder: params.displayOrder ?? 1,
      isPublished: params.isPublished ?? true,
      questionCount: 0,
      publishedSetsCount: 0,
    };
    this._chapters.push(chapter);
    await this._syncUpsert('mcq_chapters', {
      id: chapter.id,
      topic_id: chapter.topicId,
      title: chapter.title,
      slug: chapter.slug,
      description: chapter.description,
      display_order: chapter.displayOrder,
      is_published: chapter.isPublished,
    });
    const updatedSets = this._questionSets.filter((s) => s.chapterId === chapter.id);
    if (updatedSets.length > 0) {
      await this._syncUpsert(
        'mcq_question_sets',
        updatedSets.map((s) => ({
          id: s.id,
          chapter_id: s.chapterId,
          medium_id: s.mediumId,
          status: s.status,
          published_at: chapter.isPublished ? s.publishedAt || new Date().toISOString() : null,
        }))
      );
    }
    const updatedQuestions = this._mcqQuestions.filter((q) => q.chapterId === chapter.id);
    if (updatedQuestions.length > 0) {
      await this._syncUpsert(
        'mcq_questions',
        updatedQuestions.map((q) => ({
          id: q.id,
          question_set_id: q.questionSetId,
          chapter_id: q.chapterId,
          question_key: q.questionKey,
          question_text: q.questionText,
          option_a: q.optionA,
          option_b: q.optionB,
          option_c: q.optionC,
          option_d: q.optionD,
          correct_option: q.correctOption,
          explanation: q.explanation,
          language: q.language,
          difficulty: q.difficulty,
          display_order: q.displayOrder,
          status: q.status,
        }))
      );
    }
    this._recordLocalAudit({
      actionType: 'CREATE_CHAPTER',
      targetType: 'mcq_chapter',
      targetName: chapter.title,
    });
    await this._persist();
    DataSync.emit('mcq');
    return chapter;
  }

  async updateChapter(chapter: McqChapter): Promise<void> {
    await this.hydrate();
    const idx = this._chapters.findIndex((c) => c.id === chapter.id);
    if (idx !== -1) this._chapters[idx] = chapter;
    const nextStatus = chapter.isPublished ? 'published' : 'draft';
    this._questionSets = this._questionSets.map((s) =>
      s.chapterId === chapter.id ? { ...s, status: nextStatus } : s
    );
    this._mcqQuestions = this._mcqQuestions.map((q) =>
      q.chapterId === chapter.id ? { ...q, status: nextStatus } : q
    );
    await this._syncUpsert('mcq_chapters', {
      id: chapter.id,
      topic_id: chapter.topicId,
      title: chapter.title,
      slug: chapter.slug,
      description: chapter.description,
      display_order: chapter.displayOrder,
      is_published: chapter.isPublished,
    });
    const updatedSets = this._questionSets.filter((s) => s.chapterId === chapter.id);
    if (updatedSets.length > 0) {
      await this._syncUpsert(
        'mcq_question_sets',
        updatedSets.map((s) => ({
          id: s.id,
          chapter_id: s.chapterId,
          medium_id: s.mediumId,
          status: s.status,
          published_at: chapter.isPublished ? s.publishedAt || new Date().toISOString() : null,
        }))
      );
    }
    const updatedQuestions = this._mcqQuestions.filter((q) => q.chapterId === chapter.id);
    if (updatedQuestions.length > 0) {
      await this._syncUpsert(
        'mcq_questions',
        updatedQuestions.map((q) => ({
          id: q.id,
          question_set_id: q.questionSetId,
          chapter_id: q.chapterId,
          question_key: q.questionKey,
          question_text: q.questionText,
          option_a: q.optionA,
          option_b: q.optionB,
          option_c: q.optionC,
          option_d: q.optionD,
          correct_option: q.correctOption,
          explanation: q.explanation,
          language: q.language,
          difficulty: q.difficulty,
          display_order: q.displayOrder,
          status: q.status,
        }))
      );
    }
    await this._persist();
    DataSync.emit('mcq');
  }

  async deleteChapter(chapterId: string): Promise<void> {
    await this.hydrate();
    this._mcqQuestions = this._mcqQuestions.filter((q) => q.chapterId !== chapterId);
    this._questionSets = this._questionSets.filter((s) => s.chapterId !== chapterId);
    this._chapters = this._chapters.filter((c) => c.id !== chapterId);
    await this._syncDelete('mcq_questions', 'chapter_id', chapterId);
    await this._syncDelete('mcq_question_sets', 'chapter_id', chapterId);
    await this._syncDelete('mcq_chapters', 'id', chapterId);
    await this._persist();
    DataSync.emit('mcq');
  }

  async getMediums(): Promise<McqMedium[]> {
    await this.hydrate();
    return [...this._mediums];
  }

  async createMedium(code: string, displayName: string): Promise<McqMedium> {
    await this.hydrate();
    const m: McqMedium = {
      id: `med-${code.toLowerCase()}`,
      code: code.toLowerCase(),
      displayName,
      isActive: true,
    };
    this._mediums.push(m);
    await this._persist();
    DataSync.emit('mcq');
    return m;
  }

  async getQuestionSetsForChapter(
    chapterId: string,
    publishedOnly = false
  ): Promise<McqQuestionSet[]> {
    await this.hydrate();
    const [remoteSets, remoteQuestions] = await Promise.all([
      this._syncFetch('mcq_question_sets', 'created_at'),
      this._syncFetch('mcq_questions', 'display_order'),
    ]);
    let changed = false;
    if (remoteSets && remoteSets.length > 0) {
      this._questionSets = this._mergeById(
        this._questionSets,
        remoteSets.map(mcqQuestionSetFromJson)
      );
      changed = true;
    }
    if (remoteQuestions && remoteQuestions.length > 0) {
      this._mcqQuestions = this._mergeById(
        this._mcqQuestions,
        remoteQuestions.map(lmsMcqQuestionFromJson)
      );
      changed = true;
    }
    if (changed) {
      await this._persist();
    }
    return this._questionSets
      .filter((s) => {
        if (s.chapterId !== chapterId) return false;
        if (!publishedOnly || s.status === 'published') return true;
        return this._mcqQuestions.some(
          (q) => q.questionSetId === s.id && q.status === 'published'
        );
      })
      .map((s) => ({
        ...s,
        questionCount: this._mcqQuestions.filter((q) => q.questionSetId === s.id).length,
      }));
  }

  async attachChapterLanguage(chapterId: string, mediumId: string): Promise<McqQuestionSet> {
    await this.hydrate();
    const existing = this._questionSets.find(
      (s) => s.chapterId === chapterId && s.mediumId === mediumId
    );
    if (existing) return existing;
    const set: McqQuestionSet = {
      id: uid(),
      chapterId,
      mediumId,
      version: 1,
      status: 'published',
      questionCount: 0,
      createdAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
    };
    this._questionSets.push(set);
    await this._syncUpsert('mcq_question_sets', {
      id: set.id,
      chapter_id: set.chapterId,
      medium_id: set.mediumId,
      version: set.version,
      status: set.status,
      created_at: set.createdAt,
      published_at: set.publishedAt,
    });
    await this._persist();
    DataSync.emit('mcq');
    return set;
  }

  async deleteChapterLanguage(chapterId: string, mediumId: string): Promise<void> {
    await this.hydrate();
    const setIds = this._questionSets
      .filter((s) => s.chapterId === chapterId && s.mediumId === mediumId)
      .map((s) => s.id);
    this._mcqQuestions = this._mcqQuestions.filter((q) => !setIds.includes(q.questionSetId));
    this._questionSets = this._questionSets.filter((s) => !setIds.includes(s.id));
    await this._syncDeleteIn('mcq_questions', 'question_set_id', setIds);
    await this._syncDeleteIn('mcq_question_sets', 'id', setIds);
    await this._persist();
    DataSync.emit('mcq');
  }

  async getQuestionsForSet(setId: string): Promise<LmsMcqQuestion[]> {
    await this.hydrate();
    const remote = await this._syncFetch('mcq_questions', 'display_order');
    if (remote && remote.length > 0) {
      this._mcqQuestions = this._mergeById(
        this._mcqQuestions,
        remote.map(lmsMcqQuestionFromJson)
      );
      await this._persist();
    }
    return this._mcqQuestions
      .filter((q) => q.questionSetId === setId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async getPublishedQuestionsForChapter(
    chapterId: string,
    languageCode: string
  ): Promise<LmsMcqQuestion[]> {
    await this.hydrate();
    const [remote, remoteChapters] = await Promise.all([
      this._syncFetch('mcq_questions', 'display_order'),
      this._chapters.some((c) => c.id === chapterId)
        ? Promise.resolve(null)
        : this._syncFetch('mcq_chapters', 'display_order'),
    ]);
    let changed = false;
    if (remote && remote.length > 0) {
      this._mcqQuestions = this._mergeById(
        this._mcqQuestions,
        remote.map(lmsMcqQuestionFromJson)
      );
      changed = true;
    }
    if (remoteChapters && remoteChapters.length > 0) {
      this._chapters = this._mergeById(
        this._chapters,
        remoteChapters.map(mcqChapterFromJson)
      );
      changed = true;
    }
    if (changed) {
      await this._persist();
    }
    const normLang = languageCode.toLowerCase();
    const chapter = this._chapters.find((c) => c.id === chapterId);
    const chapterPublished = Boolean(chapter?.isPublished);
    return this._mcqQuestions
      .filter(
        (q) =>
          q.chapterId === chapterId &&
          q.language.toLowerCase() === normLang &&
          (q.status === 'published' || chapterPublished)
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async addMcqQuestion(q: LmsMcqQuestion): Promise<void> {
    await this.hydrate();
    const item = { ...q, id: q.id || uid() };
    this._mcqQuestions.push(item);
    await this._syncUpsert('mcq_questions', {
      id: item.id,
      question_set_id: item.questionSetId,
      chapter_id: item.chapterId,
      question_key: item.questionKey,
      question_text: item.questionText,
      option_a: item.optionA,
      option_b: item.optionB,
      option_c: item.optionC,
      option_d: item.optionD,
      correct_option: item.correctOption,
      explanation: item.explanation,
      language: item.language,
      difficulty: item.difficulty,
      display_order: item.displayOrder,
      status: item.status,
    });
    await this._persist();
    DataSync.emit('mcq');
  }

  async updateMcqQuestion(q: LmsMcqQuestion): Promise<void> {
    await this.hydrate();
    const idx = this._mcqQuestions.findIndex((x) => x.id === q.id);
    if (idx !== -1) this._mcqQuestions[idx] = q;
    await this._syncUpsert('mcq_questions', {
      id: q.id,
      question_set_id: q.questionSetId,
      chapter_id: q.chapterId,
      question_key: q.questionKey,
      question_text: q.questionText,
      option_a: q.optionA,
      option_b: q.optionB,
      option_c: q.optionC,
      option_d: q.optionD,
      correct_option: q.correctOption,
      explanation: q.explanation,
      language: q.language,
      difficulty: q.difficulty,
      display_order: q.displayOrder,
      status: q.status,
    });
    await this._persist();
    DataSync.emit('mcq');
  }

  async deleteMcqQuestion(questionId: string, _setId: string): Promise<void> {
    await this.hydrate();
    this._mcqQuestions = this._mcqQuestions.filter((q) => q.id !== questionId);
    await this._syncDelete('mcq_questions', 'id', questionId);
    await this._persist();
    DataSync.emit('mcq');
  }

  async clearMcqQuestionSet(setId: string): Promise<void> {
    await this.hydrate();
    this._mcqQuestions = this._mcqQuestions.filter((q) => q.questionSetId !== setId);
    await this._syncDelete('mcq_questions', 'question_set_id', setId);
    await this._persist();
    DataSync.emit('mcq');
  }

  async importMcqQuestions(params: {
    topicId: string;
    chapterId: string;
    mediumId: string;
    mediumCode: string;
    parsed: ImportParseResult;
    fileName: string;
    fileType: string;
    publishImmediately: boolean;
    replaceExisting: boolean;
  }): Promise<McqQuestionSet> {
    await this.hydrate();
    let targetSet = this._questionSets.find(
      (s) => s.chapterId === params.chapterId && s.mediumId === params.mediumId
    );
    if (!targetSet) {
      targetSet = await this.attachChapterLanguage(params.chapterId, params.mediumId);
    }
    if (params.replaceExisting) {
      await this.clearMcqQuestionSet(targetSet.id);
    }
    const status = params.publishImmediately ? 'published' : 'draft';
    if (params.publishImmediately) {
      targetSet = { ...targetSet, status: 'published', publishedAt: new Date().toISOString() };
      this._questionSets = this._questionSets.map((s) =>
        s.id === targetSet!.id ? targetSet! : s
      );
      this._chapters = this._chapters.map((c) =>
        c.id === params.chapterId ? { ...c, isPublished: true } : c
      );
      const ch = this._chapters.find((c) => c.id === params.chapterId);
      if (ch) {
        await this._syncUpsert('mcq_chapters', {
          id: ch.id,
          topic_id: ch.topicId,
          title: ch.title,
          slug: ch.slug,
          description: ch.description,
          display_order: ch.displayOrder,
          is_published: true,
        });
      }
    }
    const insertedRows: Record<string, any>[] = [];
    for (const row of params.parsed.validQuestions) {
      const qObj: LmsMcqQuestion = {
        id: uid(),
        questionSetId: targetSet.id,
        chapterId: params.chapterId,
        questionKey: row.questionKey,
        questionText: row.questionText,
        optionA: row.optionA,
        optionB: row.optionB,
        optionC: row.optionC,
        optionD: row.optionD,
        correctOption: row.correctOption,
        explanation: row.explanation,
        language: params.mediumCode,
        difficulty: 'medium',
        displayOrder: row.displayOrder,
        status,
      };
      this._mcqQuestions.push(qObj);
      insertedRows.push({
        id: qObj.id,
        question_set_id: qObj.questionSetId,
        chapter_id: qObj.chapterId,
        question_key: qObj.questionKey,
        question_text: qObj.questionText,
        option_a: qObj.optionA,
        option_b: qObj.optionB,
        option_c: qObj.optionC,
        option_d: qObj.optionD,
        correct_option: qObj.correctOption,
        explanation: qObj.explanation,
        language: qObj.language,
        difficulty: qObj.difficulty,
        display_order: qObj.displayOrder,
        status: qObj.status,
      });
    }
    await this._syncUpsert('mcq_questions', insertedRows);
    this._importLogs.unshift({
      id: uid(),
      topicId: params.topicId,
      chapterId: params.chapterId,
      mediumId: params.mediumId,
      fileName: params.fileName,
      fileType: params.fileType,
      status: params.parsed.errors.length ? 'partial' : 'success',
      totalRows: params.parsed.totalRows,
      validRows: params.parsed.validQuestions.length,
      invalidRows: params.parsed.errors.length,
      createdAt: new Date().toISOString(),
    });
    this._recordLocalAudit({
      actionType: 'IMPORT_MCQS',
      targetType: 'mcq_set',
      targetName: `${params.fileName} (${params.parsed.validQuestions.length} Qs)`,
    });
    await this._persist();
    DataSync.emit('mcq');
    return targetSet;
  }

  // 3. Live Tests & Folders
  async getLiveTestFolders(): Promise<LiveTestFolder[]> {
    await this.hydrate();
    const remote = await this._syncFetch('live_test_folders', 'created_at');
    if (remote && remote.length > 0) {
      this._liveTestFolders = this._mergeById(
        this._liveTestFolders,
        remote.map(liveTestFolderFromJson)
      );
      await this._persist();
    }
    return [...this._liveTestFolders];
  }

  async createLiveTestFolder(name: string, parentId?: string | null): Promise<LiveTestFolder> {
    await this.hydrate();
    const now = new Date().toISOString();
    const folder: LiveTestFolder = {
      id: uid(),
      name: name.trim(),
      parentId: parentId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this._liveTestFolders.push(folder);
    await this._syncUpsert('live_test_folders', {
      id: folder.id,
      name: folder.name,
      parent_id: folder.parentId ?? null,
      created_at: folder.createdAt,
      updated_at: folder.updatedAt,
    });
    await this._persist();
    DataSync.emit('liveTests');
    return folder;
  }

  async updateLiveTestFolder(folder: LiveTestFolder): Promise<void> {
    await this.hydrate();
    const updated = { ...folder, name: folder.name.trim(), updatedAt: new Date().toISOString() };
    const idx = this._liveTestFolders.findIndex((f) => f.id === folder.id);
    if (idx !== -1) {
      this._liveTestFolders[idx] = updated;
    }
    await this._syncUpsert('live_test_folders', {
      id: updated.id,
      name: updated.name,
      parent_id: updated.parentId ?? null,
      created_at: updated.createdAt,
      updated_at: updated.updatedAt,
    });
    await this._persist();
    DataSync.emit('liveTests');
  }

  async deleteLiveTestFolder(folderId: string): Promise<void> {
    await this.hydrate();
    const toDelete = new Set<string>([folderId]);
    let added = true;
    while (added) {
      added = false;
      for (const f of this._liveTestFolders) {
        if (f.parentId && toDelete.has(f.parentId) && !toDelete.has(f.id)) {
          toDelete.add(f.id);
          added = true;
        }
      }
    }
    const delIds = Array.from(toDelete);
    this._liveTestFolders = this._liveTestFolders.filter((f) => !toDelete.has(f.id));
    this._liveTests = this._liveTests.map((t) =>
      t.folderId && toDelete.has(t.folderId) ? { ...t, folderId: null } : t
    );
    await this._syncDeleteIn('live_test_folders', 'id', delIds);
    await this._persist();
    DataSync.emit('liveTests');
  }

  async getLiveTests(): Promise<LmsLiveTest[]> {
    await this.hydrate();
    const [remoteTests, remoteQs] = await Promise.all([
      this._syncFetch('live_tests', 'created_at'),
      this._syncFetch('live_test_questions', 'display_order'),
    ]);
    let changed = false;
    if (remoteTests && remoteTests.length > 0) {
      this._liveTests = this._mergeById(this._liveTests, remoteTests.map(lmsLiveTestFromJson));
      changed = true;
    }
    if (remoteQs && remoteQs.length > 0) {
      this._liveTestQuestions = this._mergeById(
        this._liveTestQuestions,
        remoteQs.map(lmsLiveTestQuestionFromJson)
      );
      changed = true;
    }
    if (changed) await this._persist();

    return this._liveTests.map((t) => ({
      ...t,
      questionCount: this._liveTestQuestions.filter((q) => q.testId === t.id).length,
      attemptsCount: this._liveTestSubmissions.filter((s) => s.testId === t.id).length,
    }));
  }

  async createLiveTest(params: {
    title: string;
    description: string;
    testDate: string;
    status?: string;
    folderId?: string | null;
    mediumCode?: string;
    shuffleQuestions?: boolean;
  }): Promise<LmsLiveTest> {
    await this.hydrate();
    const t: LmsLiveTest = {
      id: uid(),
      title: params.title.trim(),
      description: params.description.trim(),
      testDate: params.testDate,
      status: params.status ?? 'draft',
      questionCount: 0,
      answersReleased: false,
      attemptsCount: 0,
      folderId: params.folderId ?? null,
      mediumCode: params.mediumCode ?? 'en',
      shuffleQuestions: Boolean(params.shuffleQuestions ?? false),
      createdAt: new Date().toISOString(),
    };
    this._liveTests.unshift(t);
    await this._syncUpsert('live_tests', {
      id: t.id,
      title: t.title,
      description: t.description,
      test_date: t.testDate,
      status: t.status,
      answers_released: t.answersReleased,
      folder_id: t.folderId ?? null,
      medium_code: t.mediumCode ?? 'en',
      shuffle_questions: Boolean(t.shuffleQuestions),
      created_at: t.createdAt,
    });
    await this._persist();
    DataSync.emit('liveTests');
    return t;
  }

  async updateLiveTest(test: LmsLiveTest): Promise<void> {
    await this.hydrate();
    const idx = this._liveTests.findIndex((t) => t.id === test.id);
    let saved = test;
    if (idx !== -1) {
      const prev = this._liveTests[idx];
      // Once a live test is closed, it cannot be re-opened or re-published
      const nextStatus = prev.status === 'closed' ? 'closed' : test.status;
      saved = { ...test, status: nextStatus };
      this._liveTests[idx] = saved;
    }
    await this._syncUpsert('live_tests', {
      id: saved.id,
      title: saved.title,
      description: saved.description,
      test_date: saved.testDate,
      status: saved.status,
      answers_released: saved.answersReleased,
      folder_id: saved.folderId ?? null,
      medium_code: saved.mediumCode ?? 'en',
      shuffle_questions: Boolean(saved.shuffleQuestions),
      created_at: saved.createdAt,
    });
    await this._persist();
    DataSync.emit('liveTests');
  }

  async duplicateAndShuffleLiveTest(testId: string): Promise<LmsLiveTest | null> {
    await this.hydrate();
    const orig = this._liveTests.find((t) => t.id === testId);
    if (!orig) return null;

    const newTestId = uid();
    const origQs = this._liveTestQuestions
      .filter((q) => q.testId === testId)
      .map((q) => ({ ...q }));

    for (let i = origQs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [origQs[i], origQs[j]] = [origQs[j], origQs[i]];
    }

    const clonedQs: LmsLiveTestQuestion[] = origQs.map((q, idx) => ({
      ...q,
      id: uid(),
      testId: newTestId,
      questionKey: `Q${idx + 1}`,
      displayOrder: idx + 1,
    }));

    const newTest: LmsLiveTest = {
      ...orig,
      id: newTestId,
      title: `${orig.title} (Shuffled)`,
      status: 'draft',
      answersReleased: false,
      attemptsCount: 0,
      questionCount: clonedQs.length,
      shuffleQuestions: true,
      createdAt: new Date().toISOString(),
    };

    this._liveTests.unshift(newTest);
    this._liveTestQuestions.push(...clonedQs);
    await this._persist();
    DataSync.emit('liveTests');
    return newTest;
  }

  async deleteLiveTest(testId: string): Promise<void> {
    await this.hydrate();
    this._liveTests = this._liveTests.filter((t) => t.id !== testId);
    this._liveTestQuestions = this._liveTestQuestions.filter((q) => q.testId !== testId);
    await this._syncDelete('live_test_questions', 'test_id', testId);
    await this._syncDelete('live_tests', 'id', testId);
    await this._persist();
    DataSync.emit('liveTests');
  }

  async getLiveTestQuestions(testId: string): Promise<LmsLiveTestQuestion[]> {
    await this.hydrate();
    const remote = await this._syncFetch('live_test_questions', 'display_order');
    if (remote && remote.length > 0) {
      this._liveTestQuestions = this._mergeById(
        this._liveTestQuestions,
        remote.map(lmsLiveTestQuestionFromJson)
      );
      await this._persist();
    }
    return this._liveTestQuestions
      .filter((q) => q.testId === testId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async addLiveTestQuestion(q: LmsLiveTestQuestion): Promise<void> {
    await this.hydrate();
    const item = { ...q, id: q.id || uid() };
    this._liveTestQuestions.push(item);
    await this._syncUpsert('live_test_questions', {
      id: item.id,
      test_id: item.testId,
      question_key: item.questionKey,
      question_text: item.questionText,
      option_a: item.optionA,
      option_b: item.optionB,
      option_c: item.optionC,
      option_d: item.optionD,
      correct_option: item.correctOption ?? null,
      explanation: item.explanation ?? null,
      display_order: item.displayOrder,
    });
    await this._persist();
    DataSync.emit('liveTests');
  }

  async updateLiveTestQuestion(q: LmsLiveTestQuestion): Promise<void> {
    await this.hydrate();
    const idx = this._liveTestQuestions.findIndex((item) => item.id === q.id);
    if (idx !== -1) this._liveTestQuestions[idx] = q;
    await this._syncUpsert('live_test_questions', {
      id: q.id,
      test_id: q.testId,
      question_key: q.questionKey,
      question_text: q.questionText,
      option_a: q.optionA,
      option_b: q.optionB,
      option_c: q.optionC,
      option_d: q.optionD,
      correct_option: q.correctOption ?? null,
      explanation: q.explanation ?? null,
      display_order: q.displayOrder,
    });
    await this._persist();
    DataSync.emit('liveTests');
  }

  async deleteLiveTestQuestion(questionId: string): Promise<void> {
    await this.hydrate();
    this._liveTestQuestions = this._liveTestQuestions.filter((q) => q.id !== questionId);
    await this._syncDelete('live_test_questions', 'id', questionId);
    await this._persist();
    DataSync.emit('liveTests');
  }

  async importLiveTestQuestions(
    testId: string,
    parsed: ImportParseResult,
    replaceExisting = false
  ): Promise<number> {
    await this.hydrate();
    if (replaceExisting) {
      this._liveTestQuestions = this._liveTestQuestions.filter((q) => q.testId !== testId);
      await this._syncDelete('live_test_questions', 'test_id', testId);
    }
    const existingCount = this._liveTestQuestions.filter((q) => q.testId === testId).length;
    const newQuestions: LmsLiveTestQuestion[] = parsed.validQuestions.map((row, idx) => ({
      id: uid(),
      testId,
      questionKey: row.questionKey || `Q${existingCount + idx + 1}`,
      questionText: row.questionText,
      optionA: row.optionA,
      optionB: row.optionB,
      optionC: row.optionC,
      optionD: row.optionD,
      correctOption: row.correctOption,
      explanation: row.explanation,
      displayOrder: existingCount + idx + 1,
    }));
    this._liveTestQuestions.push(...newQuestions);
    await this._syncUpsert(
      'live_test_questions',
      newQuestions.map((item) => ({
        id: item.id,
        test_id: item.testId,
        question_key: item.questionKey,
        question_text: item.questionText,
        option_a: item.optionA,
        option_b: item.optionB,
        option_c: item.optionC,
        option_d: item.optionD,
        correct_option: item.correctOption ?? null,
        explanation: item.explanation ?? null,
        display_order: item.displayOrder,
      }))
    );
    await this._persist();
    DataSync.emit('liveTests');
    return newQuestions.length;
  }

  async getLiveTestSubmissions(testId: string): Promise<LmsLiveTestSubmission[]> {
    await this.hydrate();
    const remote = await this._syncFetch('live_test_submissions', 'submitted_at');
    if (remote && remote.length > 0) {
      this._liveTestSubmissions = this._mergeById(
        this._liveTestSubmissions,
        remote.map(lmsLiveTestSubmissionFromJson)
      );
      await this._persist();
    }
    return this._liveTestSubmissions
      .filter((s) => s.testId === testId)
      .sort((a, b) => b.marksObtained - a.marksObtained)
      .map((s, idx) => ({ ...s, rank: idx + 1 }));
  }

  async hasUserSubmittedLiveTest(
    testId: string,
    user?: { id?: string | null; email?: string | null; phoneNumber?: string | null } | null
  ): Promise<LmsLiveTestSubmission | null> {
    await this.hydrate();
    const subs = await this.getLiveTestSubmissions(testId);
    const match = subs.find(
      (s) =>
        (user?.id && s.userId === user.id) ||
        (user?.email && s.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
        (user?.phoneNumber && s.phoneNumber === user.phoneNumber)
    );
    return match ?? null;
  }

  async recordLiveTestSubmission(sub: LmsLiveTestSubmission): Promise<void> {
    await this.hydrate();
    const existing = this._liveTestSubmissions.some(
      (s) =>
        s.testId === sub.testId &&
        ((sub.userId && s.userId === sub.userId) ||
          (sub.email && s.email && s.email.toLowerCase() === sub.email.toLowerCase()) ||
          (sub.phoneNumber && s.phoneNumber === sub.phoneNumber))
    );
    if (existing) return;
    this._liveTestSubmissions.unshift(sub);
    await this._syncUpsert('live_test_submissions', {
      id: sub.id,
      test_id: sub.testId,
      user_id: sub.userId ?? null,
      student_name: sub.studentName,
      phone_number: sub.phoneNumber,
      location: sub.location,
      email: sub.email,
      total_questions: sub.totalQuestions,
      attempted_count: sub.attemptedCount,
      correct_count: sub.correctCount,
      wrong_count: sub.wrongCount,
      marks_obtained: sub.marksObtained,
      percentage: sub.percentage,
      answers: sub.answers,
      submitted_at: sub.submittedAt,
    });
    await this._persist();
    DataSync.emit('liveTests');
  }

  // 4. Notes & Folders
  async getNoteFolders(): Promise<NoteFolder[]> {
    await this.hydrate();
    const remote = await this._syncFetch('note_folders', 'created_at');
    if (remote && remote.length > 0) {
      this._noteFolders = this._mergeById(this._noteFolders, remote.map(noteFolderFromJson));
      await this._persist();
    }
    return [...this._noteFolders];
  }

  async createNoteFolder(name: string, parentId?: string | null): Promise<NoteFolder> {
    await this.hydrate();
    const now = new Date().toISOString();
    const folder: NoteFolder = {
      id: uid(),
      name: name.trim(),
      parentId: parentId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this._noteFolders.push(folder);
    await this._syncUpsert('note_folders', {
      id: folder.id,
      name: folder.name,
      parent_id: folder.parentId ?? null,
      created_at: folder.createdAt,
      updated_at: folder.updatedAt,
    });
    await this._persist();
    DataSync.emit('notes');
    return folder;
  }

  async updateNoteFolder(folder: NoteFolder): Promise<void> {
    await this.hydrate();
    const updated = { ...folder, name: folder.name.trim(), updatedAt: new Date().toISOString() };
    const idx = this._noteFolders.findIndex((f) => f.id === folder.id);
    if (idx !== -1) {
      this._noteFolders[idx] = updated;
    }
    await this._syncUpsert('note_folders', {
      id: updated.id,
      name: updated.name,
      parent_id: updated.parentId ?? null,
      created_at: updated.createdAt,
      updated_at: updated.updatedAt,
    });
    await this._persist();
    DataSync.emit('notes');
  }

  async deleteNoteFolder(folderId: string): Promise<void> {
    await this.hydrate();
    const toDelete = new Set<string>([folderId]);
    let added = true;
    while (added) {
      added = false;
      for (const f of this._noteFolders) {
        if (f.parentId && toDelete.has(f.parentId) && !toDelete.has(f.id)) {
          toDelete.add(f.id);
          added = true;
        }
      }
    }
    const delIds = Array.from(toDelete);
    this._noteFolders = this._noteFolders.filter((f) => !toDelete.has(f.id));
    this._pdfMaterials = this._pdfMaterials.map((n) =>
      n.folderId && toDelete.has(n.folderId) ? { ...n, folderId: null } : n
    );
    await this._syncDeleteIn('note_folders', 'id', delIds);
    await this._persist();
    DataSync.emit('notes');
  }

  async getNotes(): Promise<PdfMaterial[]> {
    await this.hydrate();
    const remote = await this._syncFetch('pdf_materials', 'created_at');
    if (remote && remote.length > 0) {
      this._pdfMaterials = this._mergeById(
        this._pdfMaterials,
        remote.map(pdfMaterialFromJson)
      );
      await this._persist();
    }
    return [...this._pdfMaterials];
  }

  async createPdfMaterial(note: PdfMaterial): Promise<PdfMaterial> {
    await this.hydrate();
    const created = { ...note, id: note.id || uid() };
    this._pdfMaterials.unshift(created);
    await this._syncUpsert('pdf_materials', {
      id: created.id,
      title: created.title,
      description: created.description,
      category_code: created.categoryCode,
      storage_path: created.storagePath,
      pdf_url: created.pdfUrl,
      file_size: created.fileSize,
      pages_count: created.pagesCount,
      is_free: created.isFree,
      download_count: created.downloadCount,
      allow_download: created.allowDownload,
      is_previewable: created.isPreviewable,
      folder_id: created.folderId ?? null,
      medium_code: created.mediumCode ?? 'en',
      is_published: created.isPublished !== false,
      created_at: created.createdAt,
    });
    await this._persist();
    DataSync.emit('notes');
    return created;
  }

  async updatePdfMaterial(note: PdfMaterial): Promise<void> {
    await this.hydrate();
    const idx = this._pdfMaterials.findIndex((n) => n.id === note.id);
    if (idx !== -1) this._pdfMaterials[idx] = note;
    await this._syncUpsert('pdf_materials', {
      id: note.id,
      title: note.title,
      description: note.description,
      category_code: note.categoryCode,
      storage_path: note.storagePath,
      pdf_url: note.pdfUrl,
      file_size: note.fileSize,
      pages_count: note.pagesCount,
      is_free: note.isFree,
      download_count: note.downloadCount,
      allow_download: note.allowDownload,
      is_previewable: note.isPreviewable,
      folder_id: note.folderId ?? null,
      medium_code: note.mediumCode ?? 'en',
      is_published: note.isPublished !== false,
      created_at: note.createdAt,
    });
    await this._persist();
    DataSync.emit('notes');
  }

  async deletePdfMaterial(noteId: string): Promise<void> {
    await this.hydrate();
    this._pdfMaterials = this._pdfMaterials.filter((n) => n.id !== noteId);
    await this._syncDelete('pdf_materials', 'id', noteId);
    await this._persist();
    DataSync.emit('notes');
  }

  // 5. Students Directory
  async getStudentsDirectory(): Promise<LmsStudentSummary[]> {
    return this._localUsers.map((u) => {
      const uidStr = String(u.id);
      return {
        id: uidStr,
        name: String(u.name ?? 'Student'),
        email: String(u.email ?? ''),
        phone: String(u.phone ?? ''),
        role: String(u.role ?? 'customer'),
        createdAt: String(u.created_at ?? new Date().toISOString()),
        mcqAttempts: this._mcqAttempts.filter((a) => a.userId === uidStr),
        liveTestSubmissions: this._liveTestSubmissions.filter((s) => s.userId === uidStr),
        bookmarkCount: this._bookmarksByUser[uidStr]?.size ?? 0,
      };
    });
  }
}

export const LmsAdminService = new LmsAdminServiceClass();
