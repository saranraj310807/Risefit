import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Accelerometer } from 'expo-sensors';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import {
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const onboardingSlides = [
  {
    title: 'Wake up with motion',
    text: 'RiseFit turns your alarm into a quick movement challenge so you start the day active.',
  },
  {
    title: 'Follow the steps',
    text: 'Each exercise comes with short beginner-friendly instructions to keep you moving safely.',
  },
  {
    title: 'Stay safe',
    text: 'The alarm cannot be dismissed normally. Only finishing the reps unlocks the stop button.',
  },
];

const EXERCISES = [
  {
    id: 'squats',
    name: 'Bodyweight Squats',
    reps: 12,
    icon: '⬇️',
    description: 'Stand tall, sit back and down, then push through the heels.',
    motionHint: 'Lower body squat motion with a steady rise.',
    focus: 'Legs + core',
    difficulty: 'Beginner',
    steps: [
      'Stand with feet hip-width apart.',
      'Lower down as if sitting into a chair.',
      'Press through your feet to stand tall again.',
    ],
  },
  {
    id: 'pushups',
    name: 'Incline Push-ups',
    reps: 8,
    icon: '💪',
    description: 'Hands on a sturdy surface and keep your core tight.',
    motionHint: 'Upper-body push with controlled lowering and rise.',
    focus: 'Chest + arms',
    difficulty: 'Beginner',
    steps: [
      'Place hands on a bench or wall.',
      'Keep body in one straight line.',
      'Bend elbows and push back up slowly.',
    ],
  },
  {
    id: 'lunges',
    name: 'Reverse Lunges',
    reps: 10,
    icon: '🦵',
    description: 'Step back, lower your hips, then drive back up.',
    motionHint: 'Alternating leg drive with controlled balance.',
    focus: 'Balance + glutes',
    difficulty: 'Beginner',
    steps: [
      'Step one foot back and keep the chest lifted.',
      'Lower until both knees bend softly.',
      'Push back up to standing and switch sides.',
    ],
  },
  {
    id: 'march',
    name: 'Power March',
    reps: 20,
    icon: '🏃',
    description: 'March in place with an upright chest and lifted knees.',
    motionHint: 'Steady, repeated marching steps and arm swings.',
    focus: 'Cardio + posture',
    difficulty: 'Easy',
    steps: [
      'Stand straight with arms relaxed.',
      'Lift one knee and alternate quickly.',
      'Keep the movement smooth and controlled.',
    ],
  },
];

const cardColors: Record<string, string> = {
  squats: '#ffb86c',
  pushups: '#ff8a80',
  lunges: '#c9a7ff',
  march: '#7ad7ff',
};

function clampMinutes(value: number) {
  const total = (value + 24 * 60) % (24 * 60);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export default function App() {
  const [selectedTime, setSelectedTime] = useState('06:30');
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [activeDays, setActiveDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [exerciseId, setExerciseId] = useState('squats');
  const [challengeActive, setChallengeActive] = useState(false);
  const [completedReps, setCompletedReps] = useState(0);
  const [motionStatus, setMotionStatus] = useState('Waiting for valid movement');
  const [challengeComplete, setChallengeComplete] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [poseViewActive, setPoseViewActive] = useState(false);

  const animatedScale = useRef(new Animated.Value(1)).current;
  const selectedExercise = useMemo(
    () => EXERCISES.find((exercise) => exercise.id === exerciseId) ?? EXERCISES[0],
    [exerciseId],
  );

  useEffect(() => {
    Animated.spring(animatedScale, {
      toValue: 1.02,
      friction: 7,
      tension: 90,
      useNativeDriver: true,
    }).start(() => {
      Animated.spring(animatedScale, {
        toValue: 1,
        friction: 8,
        tension: 100,
        useNativeDriver: true,
      }).start();
    });
  }, [exerciseId, animatedScale]);

  useEffect(() => {
    if (!challengeActive) {
      return;
    }

    let lastPeakAt = 0;
    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();

      if (magnitude > 1.8 && now - lastPeakAt > 600) {
        lastPeakAt = now;
        setCompletedReps((previous) => {
          const next = previous + 1;
          if (next >= selectedExercise.reps) {
            setChallengeComplete(true);
            setMotionStatus('Goal achieved — alarm unlocked');
          } else {
            setMotionStatus('Valid movement detected');
          }
          return next;
        });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [challengeActive, selectedExercise.reps]);

  const updateTime = (deltaMinutes: number) => {
    const [hours, minutes] = selectedTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + deltaMinutes;
    setSelectedTime(clampMinutes(totalMinutes));
  };

  const toggleDay = (day: string) => {
    setActiveDays((previous) =>
      previous.includes(day) ? previous.filter((item) => item !== day) : [...previous, day],
    );
  };

  const startChallenge = () => {
    setChallengeActive(true);
    setCompletedReps(0);
    setChallengeComplete(false);
    setMotionStatus('Waiting for valid movement');
    setPoseViewActive(true);
  };

  const stopAlarm = () => {
    if (!challengeComplete && challengeActive) {
      return;
    }

    setChallengeActive(false);
    setCompletedReps(0);
    setChallengeComplete(false);
    setMotionStatus('Alarm stopped');
    setPoseViewActive(false);
  };

  const emergencyExit = () => {
    setChallengeActive(false);
    setCompletedReps(0);
    setChallengeComplete(false);
    setMotionStatus('Emergency exit used');
    setPoseViewActive(false);
  };

  const selectedDayText = activeDays.length > 0 ? activeDays.join(', ') : 'No weekdays selected';
  const isStopLocked = challengeActive && !challengeComplete;
  const accent = cardColors[selectedExercise.id] ?? '#7ef0d7';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <LinearGradient colors={['#120b1f', '#24163b', '#36285b']} style={styles.background}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.topBar}>
            <View>
              <Text style={styles.appName}>RiseFit</Text>
              <Text style={styles.subtitle}>Wake up smarter</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>Daily Reset</Text>
            </View>
          </View>

          <View style={styles.dashboardRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Streak</Text>
              <Text style={styles.statValue}>12d</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Energy</Text>
              <Text style={styles.statValue}>88%</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Recovery</Text>
              <Text style={styles.statValue}>Good</Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <View>
                <Text style={styles.heroLabel}>Next alarm</Text>
                <Text style={styles.timeText}>{selectedTime}</Text>
              </View>
              <View style={[styles.statusDot, { backgroundColor: alarmEnabled ? '#7ef0d7' : '#ff8fab' }]} />
            </View>
            <View style={styles.heroMetaRow}>
              <Text style={styles.heroMeta}>Mon–Fri</Text>
              <Text style={styles.heroMeta}>Smart wake</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Alarm schedule</Text>
            <View style={styles.timeRow}>
              <TouchableOpacity style={styles.stepButton} onPress={() => updateTime(-5)}>
                <Text style={styles.stepButtonText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.timeTextLarge}>{selectedTime}</Text>
              <TouchableOpacity style={styles.stepButton} onPress={() => updateTime(5)}>
                <Text style={styles.stepButtonText}>＋</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.daysGrid}>
              {DAYS.map((day) => {
                const active = activeDays.includes(day);
                return (
                  <TouchableOpacity
                    key={day}
                    style={[styles.dayChip, active && styles.dayChipActive]}
                    onPress={() => toggleDay(day)}
                  >
                    <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>{day}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Alarm enabled</Text>
              <Switch
                value={alarmEnabled}
                onValueChange={setAlarmEnabled}
                trackColor={{ false: '#48567c', true: accent }}
                thumbColor="#fff"
              />
            </View>
            <Text style={styles.helperText}>Selected days: {selectedDayText}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Exercise challenge</Text>
            {EXERCISES.map((exercise) => {
              const active = exercise.id === exerciseId;
              return (
                <Animated.View key={exercise.id} style={[active && { transform: [{ scale: animatedScale }] }]}>
                  <TouchableOpacity
                    onPress={() => setExerciseId(exercise.id)}
                    style={[
                      styles.exerciseRow,
                      active && styles.exerciseRowActive,
                      active && { borderColor: accent },
                    ]}
                  >
                    <Text style={styles.exerciseIcon}>{exercise.icon}</Text>
                    <View style={styles.exerciseInfo}>
                      <Text style={styles.exerciseName}>{exercise.name}</Text>
                      <Text style={styles.exerciseMeta}>{exercise.reps} reps • {exercise.motionHint}</Text>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}

            <View style={[styles.exerciseSummary, { borderColor: accent, backgroundColor: `${accent}18` }]}> 
              <Text style={styles.exerciseSummaryLabel}>Current workout</Text>
              <Text style={styles.exerciseSummaryName}>{selectedExercise.name}</Text>
              <Text style={styles.exerciseSummaryText}>{selectedExercise.description}</Text>

              <View style={styles.metaInline}>
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>{selectedExercise.focus}</Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>{selectedExercise.difficulty}</Text>
                </View>
              </View>

              <View style={styles.stepGuide}>
                <Text style={styles.stepGuideTitle}>How to do it</Text>
                {selectedExercise.steps.map((step, index) => (
                  <View key={step} style={styles.stepRow}>
                    <View style={[styles.stepNumber, { backgroundColor: accent }]}>
                      <Text style={styles.stepNumberText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={[styles.challengeCard, { borderColor: accent }]}> 
            <Text style={styles.sectionTitle}>Wake-up challenge</Text>
            <Text style={[styles.challengeStatus, { color: accent }]}>
              {challengeActive ? 'Alarm ringing' : 'Ready for tomorrow'}
            </Text>

            <View style={styles.counterBox}>
              <Text style={styles.counterValue}>{completedReps}</Text>
              <Text style={styles.counterGoal}>/{selectedExercise.reps}</Text>
            </View>

            <Text style={styles.motionStatus}>{motionStatus}</Text>

            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: accent }]} onPress={startChallenge}>
              <Text style={styles.primaryButtonText}>{challengeActive ? 'Restart challenge' : 'Start alarm challenge'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, { borderColor: accent }]}
              onPress={() => setPoseViewActive((value) => !value)}
            >
              <Text style={[styles.secondaryButtonText, { color: accent }]}> 
                {poseViewActive ? 'Hide pose check' : 'View pose check'}
              </Text>
            </TouchableOpacity>

            {poseViewActive && (
              <View style={styles.poseCard}>
                <Text style={styles.poseTitle}>Pose monitor</Text>
                <View style={styles.poseArea}>
                  <View style={[styles.poseCircle, { left: 90, top: 18 }]} />
                  <View style={[styles.poseCircle, { left: 88, top: 72 }]} />
                  <View style={[styles.poseCircle, { left: 110, top: 65 }]} />
                  <View style={[styles.poseCircle, { left: 70, top: 120 }]} />
                  <View style={[styles.poseCircle, { left: 120, top: 120 }]} />
                  <View style={[styles.poseLine, { left: 98, top: 34, width: 40, height: 2 }]} />
                  <View style={[styles.poseLine, { left: 95, top: 82, width: 2, height: 40 }]} />
                  <View style={[styles.poseLine, { left: 72, top: 105, width: 30, height: 2 }]} />
                  <View style={[styles.poseLine, { left: 115, top: 105, width: 30, height: 2 }]} />
                </View>
                <Text style={styles.poseMeter}>Pose match 87%</Text>
              </View>
            )}

            <Text style={styles.lockHint}>Normal dismissal is disabled until the target reps are complete.</Text>

            <TouchableOpacity
              style={[styles.stopButton, isStopLocked && styles.stopButtonLocked]}
              disabled={isStopLocked}
              onPress={stopAlarm}
            >
              <Text style={styles.stopButtonText}>
                {isStopLocked ? 'Locked until challenge is complete' : 'Stop alarm'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.emergencyButton} onPress={emergencyExit}>
              <Text style={styles.emergencyButtonText}>Emergency exit</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>

      {showOnboarding && (
        <View style={styles.modalOverlay}>
          <View style={styles.onboardingCard}>
            <Text style={styles.onboardingBadge}>RiseFit</Text>
            <Text style={styles.onboardingTitle}>{onboardingSlides[0].title}</Text>
            <Text style={styles.onboardingText}>{onboardingSlides[0].text}</Text>

            <View style={styles.dotsRow}>
              {onboardingSlides.map((_, index) => (
                <View
                  key={index}
                  style={[styles.dot, index === 0 && styles.dotActive]}
                />
              ))}
            </View>

            <TouchableOpacity style={styles.onboardingButton} onPress={() => setShowOnboarding(false)}>
              <Text style={styles.onboardingButtonText}>Get started</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#120b1f',
  },
  background: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 16,
  },
  appName: {
    fontSize: 34,
    fontWeight: '900',
    color: '#fff7ff',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#f4d7ff',
    marginTop: 3,
    fontWeight: '600',
  },
  pill: {
    backgroundColor: '#3c2d5e',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#6e5bbd',
  },
  pillText: {
    color: '#f4ebff',
    fontWeight: '700',
    fontSize: 11,
  },
  dashboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    padding: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statLabel: {
    color: '#afc8ff',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statValue: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 8,
  },
  heroCard: {
    backgroundColor: 'rgba(255, 151, 110, 0.15)',
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 170, 120, 0.45)',
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    color: '#b9d2ff',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.3,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    shadowColor: '#7ef0d7',
    shadowOpacity: 0.7,
    shadowRadius: 10,
  },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  heroMeta: {
    color: '#dfe9ff',
    fontWeight: '700',
    fontSize: 12,
  },
  card: {
    backgroundColor: 'rgba(34, 24, 50, 0.9)',
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(204, 170, 255, 0.18)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f6f8ff',
    marginBottom: 14,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  stepButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#1d2b4f',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#33497b',
  },
  stepButtonText: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 30,
  },
  timeText: {
    color: '#ecf5ff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1,
  },
  timeTextLarge: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 1,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  dayChip: {
    minWidth: 44,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#182443',
    borderWidth: 1,
    borderColor: '#2d3e66',
    marginRight: 8,
    marginBottom: 8,
  },
  dayChipActive: {
    backgroundColor: '#ffb86c',
    borderColor: '#ffb86c',
  },
  dayChipText: {
    color: '#dfe7ff',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  dayChipTextActive: {
    color: '#1b1028',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  toggleLabel: {
    color: '#edf2ff',
    fontSize: 15,
    fontWeight: '700',
  },
  helperText: {
    color: '#adc2ff',
    fontSize: 13,
    marginTop: 12,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: '#101b36',
    marginBottom: 10,
    borderWidth: 2,
  },
  exerciseRowActive: {
    backgroundColor: '#122a36',
  },
  exerciseIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f4f7ff',
  },
  exerciseMeta: {
    color: '#b7c6ee',
    fontSize: 12,
    marginTop: 2,
  },
  exerciseSummary: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
  },
  exerciseSummaryLabel: {
    color: '#9bb3ee',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  exerciseSummaryName: {
    marginTop: 6,
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  exerciseSummaryText: {
    color: '#dbe5ff',
    lineHeight: 20,
    marginTop: 8,
  },
  metaInline: {
    flexDirection: 'row',
    marginTop: 12,
  },
  metaChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#111d39',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginRight: 8,
  },
  metaChipText: {
    color: '#edf4ff',
    fontSize: 11,
    fontWeight: '700',
  },
  stepGuide: {
    backgroundColor: '#0f1326',
    borderRadius: 18,
    padding: 12,
    marginTop: 14,
  },
  stepGuideTitle: {
    color: '#f5f7ff',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stepNumberText: {
    color: '#071120',
    fontWeight: '900',
    fontSize: 12,
  },
  stepText: {
    color: '#dfe8ff',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  challengeCard: {
    backgroundColor: 'rgba(25, 18, 38, 0.94)',
    borderRadius: 24,
    padding: 18,
    borderWidth: 2,
  },
  challengeStatus: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 16,
  },
  counterBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  counterValue: {
    color: '#fff',
    fontSize: 58,
    fontWeight: '900',
    lineHeight: 60,
  },
  counterGoal: {
    color: '#b8c6ee',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 8,
  },
  motionStatus: {
    color: '#edf2ff',
    fontSize: 15,
    marginBottom: 18,
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  primaryButtonText: {
    color: '#081120',
    fontSize: 16,
    fontWeight: '900',
  },
  secondaryButton: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '800',
  },
  poseCard: {
    backgroundColor: '#0d162c',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    marginBottom: 12,
  },
  poseTitle: {
    color: '#edf3ff',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  poseArea: {
    position: 'relative',
    height: 180,
    backgroundColor: '#0a1224',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(126, 240, 215, 0.35)',
  },
  poseCircle: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 999,
    backgroundColor: '#ffb86c',
  },
  poseLine: {
    position: 'absolute',
    backgroundColor: '#ffb86c',
    borderRadius: 999,
  },
  poseMeter: {
    color: '#dfe8ff',
    fontSize: 13,
    marginTop: 10,
    fontWeight: '700',
  },
  lockHint: {
    color: '#b9c6ee',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 14,
  },
  stopButton: {
    backgroundColor: '#354a83',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  stopButtonLocked: {
    backgroundColor: '#1f2948',
    opacity: 0.8,
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  emergencyButton: {
    backgroundColor: '#ff4d6d',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
  },
  emergencyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(3, 8, 18, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  onboardingCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1e1832',
    borderRadius: 28,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 108, 0.35)',
  },
  onboardingBadge: {
    color: '#ffb86c',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  onboardingTitle: {
    color: '#f4f7ff',
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 8,
  },
  onboardingText: {
    color: '#d8e6ff',
    fontSize: 15,
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    marginTop: 18,
    marginBottom: 18,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#2d3d6d',
    marginRight: 8,
  },
  dotActive: {
    backgroundColor: '#ffb86c',
    width: 22,
  },
  onboardingButton: {
    backgroundColor: '#ffb86c',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  onboardingButtonText: {
    color: '#20152d',
    fontWeight: '900',
    fontSize: 16,
  },
});
