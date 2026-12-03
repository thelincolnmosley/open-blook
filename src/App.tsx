import { useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { BlookLockerDialog } from './components/BlookLockerDialog';
import { ImportDialog } from './components/ImportDialog';
import { SettingsDialog } from './components/SettingsDialog';
import { StudySetupDialog } from './components/StudySetupDialog';
import { createInitialMastery } from './engine/mastery';
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  deleteSetById,
  loadAllMastery,
  loadAllSets,
  loadProfile,
  loadSettings,
  saveProfile,
  saveSet,
  saveSetMastery,
  saveSettings,
} from './storage/db';
import type {
  QuestionSet,
  SessionResult,
  SetMasteryMap,
  StudySettings,
  UserProfile,
} from './types/study';
import { SetEditorView } from './views/SetEditorView';
import { SetLibraryView } from './views/SetLibraryView';
import { StudySessionView } from './views/StudySessionView';
import { StudySummaryView } from './views/StudySummaryView';
import { TitleScreenView } from './views/TitleScreenView';

type Screen =
  | { kind: 'title' }
  | { kind: 'library' }
  | { kind: 'study'; setId: string; sessionKey: number; onlyQuestionIds: Set<string> | null }
  | { kind: 'summary'; result: SessionResult }
  | { kind: 'editor'; editingSet: QuestionSet | null };

export function App() {
  const [loading, setLoading] = useState(true);
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [masteryBySet, setMasteryBySet] = useState<Record<string, SetMasteryMap>>({});
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<StudySettings>(DEFAULT_SETTINGS);

  const [screen, setScreen] = useState<Screen>({ kind: 'title' });
  const [setupSet, setSetupSet] = useState<QuestionSet | null>(null);
  const [blookLockerOpen, setBlookLockerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const creditedSessionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedSets, loadedProfile, loadedSettings] = await Promise.all([
        loadAllSets(),
        loadProfile(),
        loadSettings(),
      ]);
      const loadedMastery = await loadAllMastery(loadedSets);
      if (!active) return;
      setSets(loadedSets);
      setMasteryBySet(loadedMastery);
      setProfile(loadedProfile);
      setSettings(loadedSettings);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Locked music rule: Classic on Title Screen, Medieval in Study Session, off elsewhere
  useEffect(() => {
    document.documentElement.setAttribute('data-text-scale', settings.textScale);
    document.documentElement.setAttribute(
      'data-high-contrast',
      settings.highContrast ? 'true' : 'false'
    );
    const activeTrack =
      screen.kind === 'title'
        ? 'classic'
        : screen.kind === 'study'
          ? 'medieval'
          : null;

    soundEngine.configure({
      sfxEnabled: settings.sfxEnabled,
      sfxVolume: settings.sfxVolume,
      musicEnabled: settings.musicEnabled,
      musicVolume: settings.musicVolume,
      activeTrack,
    });
  }, [settings, screen.kind]);

  function updateSettings(patch: Partial<StudySettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  }

  function updateProfile(patch: Partial<UserProfile>) {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      void saveProfile(next);
      return next;
    });
  }

  function handleMasteryChange(setId: string, nextMap: SetMasteryMap) {
    setMasteryBySet((prev) => ({ ...prev, [setId]: nextMap }));
    void saveSetMastery(setId, nextMap);
  }

  async function handleSaveSet(savedSet: QuestionSet) {
    await saveSet(savedSet);
    const updatedSets = await loadAllSets();
    const updatedMastery = await loadAllMastery(updatedSets);
    setSets(updatedSets);
    setMasteryBySet(updatedMastery);
    setScreen({ kind: 'library' });
  }

  async function handleDeleteSet(setId: string) {
    await deleteSetById(setId);
    setSets((prev) => prev.filter((s) => s.id !== setId));
  }

  function handleStartStudy(resetMastery: boolean) {
    if (!setupSet) return;
    let nextMastery = masteryBySet[setupSet.id] ?? createInitialMastery(setupSet.questions);
    if (resetMastery) {
      nextMastery = createInitialMastery(setupSet.questions);
      handleMasteryChange(setupSet.id, nextMastery);
    }
    const targetId = setupSet.id;
    setSetupSet(null);
    setScreen({
      kind: 'study',
      setId: targetId,
      sessionKey: Date.now(),
      onlyQuestionIds: null,
    });
  }

  function handleFinishSession(result: SessionResult) {
    if (!creditedSessionsRef.current.has(result.sessionId)) {
      creditedSessionsRef.current.add(result.sessionId);
      setProfile((prev) => {
        const next: UserProfile = {
          ...prev,
          tokens: prev.tokens + result.tokensEarned,
          xp: prev.xp + result.xpEarned,
          totalCorrect: prev.totalCorrect + result.correctCount,
          totalAnswered: prev.totalAnswered + result.totalAnswered,
          sessionsCompleted: prev.sessionsCompleted + 1,
        };
        void saveProfile(next);
        return next;
      });
    }
    setScreen({ kind: 'summary', result });
  }

  if (loading) {
    return (
      <div
        className="blk-checkers-bg blk-checkers-bg--purple"
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          fontFamily: 'var(--blk-font-display)',
          fontSize: '1.8rem',
        }}
      >
        Loading Open Blook...
      </div>
    );
  }

  const activeStudySet =
    screen.kind === 'study' ? sets.find((s) => s.id === screen.setId) ?? null : null;

  return (
    <>
      {screen.kind === 'title' ? (
        <TitleScreenView
          equippedBlookId={profile.equippedBlookId}
          tokens={profile.tokens}
          setCount={sets.length}
          musicEnabled={settings.musicEnabled}
          onToggleMusic={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
          onPlay={() => setScreen({ kind: 'library' })}
        />
      ) : null}

      {screen.kind === 'library' ? (
        <SetLibraryView
          sets={sets}
          masteryBySet={masteryBySet}
          profile={profile}
          onGoTitle={() => setScreen({ kind: 'title' })}
          onOpenBlookLocker={() => setBlookLockerOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenImport={() => setImportOpen(true)}
          onCreateNewSet={() => setScreen({ kind: 'editor', editingSet: null })}
          onEditSet={(s) => setScreen({ kind: 'editor', editingSet: s })}
          onDeleteSet={(id) => void handleDeleteSet(id)}
          onLaunchStudy={(s) => setSetupSet(s)}
        />
      ) : null}

      {screen.kind === 'study' && activeStudySet ? (
        <StudySessionView
          key={`${activeStudySet.id}-${screen.sessionKey}`}
          set={activeStudySet}
          initialMastery={
            masteryBySet[activeStudySet.id] ?? createInitialMastery(activeStudySet.questions)
          }
          equippedBlookId={profile.equippedBlookId}
          settings={settings}
          onlyQuestionIds={screen.onlyQuestionIds}
          onMasteryChange={handleMasteryChange}
          onOpenSettings={() => setSettingsOpen(true)}
          onFinishSession={handleFinishSession}
        />
      ) : null}

      {screen.kind === 'summary' ? (
        <StudySummaryView
          result={screen.result}
          equippedBlookId={profile.equippedBlookId}
          onStudyMissedOnly={(missedIds) =>
            setScreen({
              kind: 'study',
              setId: screen.result.setId,
              sessionKey: Date.now(),
              onlyQuestionIds: missedIds,
            })
          }
          onContinueStudying={() =>
            setScreen({
              kind: 'study',
              setId: screen.result.setId,
              sessionKey: Date.now(),
              onlyQuestionIds: null,
            })
          }
          onBackToSets={() => setScreen({ kind: 'library' })}
        />
      ) : null}

      {screen.kind === 'editor' ? (
        <SetEditorView
          initialSet={screen.editingSet}
          onSave={(saved) => void handleSaveSet(saved)}
          onCancel={() => setScreen({ kind: 'library' })}
        />
      ) : null}

      <BlookLockerDialog
        open={blookLockerOpen}
        equippedBlookId={profile.equippedBlookId}
        onSelect={(blookId) => updateProfile({ equippedBlookId: blookId })}
        onClose={() => setBlookLockerOpen(false)}
      />

      <StudySetupDialog
        open={Boolean(setupSet)}
        set={setupSet}
        masteryMap={setupSet ? masteryBySet[setupSet.id] ?? {} : {}}
        settings={settings}
        onUpdateSettings={updateSettings}
        onStart={handleStartStudy}
        onClose={() => setSetupSet(null)}
      />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
      />

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportSet={(newSet) => void handleSaveSet(newSet)}
      />
    </>
  );
}

export default App;
