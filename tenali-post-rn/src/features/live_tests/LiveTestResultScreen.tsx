import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AppColors, AppStyles } from '../../core/theme';
import { DataSync } from '../../core/utils/dataSync';
import { TenaliTopAppBar } from '../../shared/TenaliTopAppBar';
import { useLiveTest } from '../../providers/LiveTestContext';
import { LiveTest, LiveTestSubmission } from '../../models';

export const LiveTestResultScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const submission: LiveTestSubmission | undefined = route.params?.submission;
  const paramTest: LiveTest | undefined = route.params?.test;
  const { liveTests, loadLiveTests } = useLiveTest();

  const [released, setReleased] = useState<boolean>(
    Boolean(route.params?.resultsReleased ?? paramTest?.isResultsPublished)
  );

  useEffect(() => {
    const matched = liveTests.find((t) => t.id === (submission?.testId || paramTest?.id));
    if (matched) {
      setReleased(Boolean(matched.isResultsPublished));
    }
  }, [liveTests, submission?.testId, paramTest?.id]);

  useEffect(() => {
    loadLiveTests();
    return DataSync.subscribe((topic) => {
      if (topic === 'all' || topic === 'liveTests') {
        loadLiveTests();
      }
    });
  }, []);

  const attemptedCount =
    (submission?.correctCount ?? 0) + (submission?.wrongCount ?? 0);

  return (
    <View style={AppStyles.screenContainer}>
      <TenaliTopAppBar title="Test Scorecard" showBack />
      <ScrollView contentContainerStyle={styles.scroll}>
        {released ? (
          <>
            <View style={[AppStyles.card, styles.hero]}>
              <Ionicons name="trophy" size={54} color={AppColors.goldBorder} />
              <Text style={styles.title}>Live Test Results</Text>
              <Text style={styles.score}>
                {submission?.marksObtained ?? 0} / {submission?.totalMarks ?? 0}
              </Text>
              <Text style={styles.percent}>
                {(submission?.percentage ?? 0).toFixed(1)}% Accuracy
              </Text>
            </View>

            <View style={styles.grid}>
              <StatBox
                label="Correct"
                value={submission?.correctCount ?? 0}
                color={AppColors.successGreen}
              />
              <StatBox
                label="Wrong"
                value={submission?.wrongCount ?? 0}
                color={AppColors.errorRed}
              />
              <StatBox
                label="Skipped"
                value={submission?.skippedCount ?? 0}
                color={AppColors.textSecondary}
              />
              <StatBox
                label="Rank"
                value={`#${submission?.rank ?? 1}`}
                color={AppColors.primaryNavy}
              />
            </View>
          </>
        ) : (
          <>
            <View style={[AppStyles.card, styles.hero]}>
              <Ionicons name="checkmark-circle" size={54} color={AppColors.successGreen} />
              <Text style={styles.title}>Test Submitted Successfully!</Text>
              <Text style={styles.pendingNote}>
                Results & answers are currently hidden. Your marks, accuracy, correct/wrong counts, and rank will appear once the Administrator reveals the results.
              </Text>
            </View>

            <View style={styles.grid}>
              <StatBox
                label="Total Questions"
                value={submission?.totalMarks ?? 0}
                color={AppColors.primaryNavy}
              />
              <StatBox
                label="Attempted"
                value={attemptedCount}
                color={AppColors.goldBorder}
              />
              <StatBox
                label="Skipped"
                value={submission?.skippedCount ?? 0}
                color={AppColors.textSecondary}
              />
              <StatBox
                label="Result Status"
                value="Pending"
                color={AppColors.secondaryMaroon}
              />
            </View>
          </>
        )}

        <TouchableOpacity
          style={AppStyles.navyButton}
          onPress={() => navigation.navigate('MainNav')}
        >
          <Text style={AppStyles.primaryButtonText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const StatBox: React.FC<{ label: string; value: string | number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <View style={[AppStyles.card, styles.statBox]}>
    <Text style={[styles.statVal, { color }]}>{value}</Text>
    <Text style={styles.statLbl}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 16 },
  hero: { padding: 24, alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '600', color: AppColors.primaryNavy, textAlign: 'center' },
  pendingNote: {
    fontSize: 13,
    color: AppColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 4,
  },
  score: { fontSize: 34, fontWeight: '600', color: AppColors.secondaryMaroon },
  percent: { fontSize: 14, fontWeight: '500', color: AppColors.successGreen },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statBox: { width: '48%', padding: 16, alignItems: 'center', gap: 4 },
  statVal: { fontSize: 22, fontWeight: '600' },
  statLbl: { fontSize: 12, fontWeight: '500', color: AppColors.textSecondary },
});
