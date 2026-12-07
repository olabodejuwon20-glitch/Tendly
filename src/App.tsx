import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AIMessage,
  AppTab,
  CaregiverMember,
  ChildProfile,
  ScanResult,
} from './types/tendly';
import { ENABLE_SUPABASE_AUTH } from './lib/appConfig';
import {
  buildInitialMessages,
  INITIAL_STARTER_CHILDREN,
  LOCAL_PARENT_ID,
} from './lib/demoData';
import {
  buildWorkspaceExportJson,
  getLocalDbStats,
  loadLocalWorkspace,
  LOCAL_DB_KEYS,
  readStorageRecord,
  saveLocalWorkspace,
  writeStorageRecord,
} from './lib/localDb';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { fetchCaregiversFromSupabase } from './lib/tendlyApi';
import { TopHeader } from './components/TopHeader';
import { BottomDock } from './components/BottomDock';
import { HomeView } from './components/HomeView';
import { ScanView } from './components/ScanView';
import { HistoryView } from './components/HistoryView';
import { AiChatView } from './components/AiChatView';
import { VerdictDrawer } from './components/VerdictDrawer';
import { ChildProfileModal } from './components/ChildProfileModal';
import { FamilyAccountModal } from './components/FamilyAccountModal';
import { LocalDataModal } from './components/LocalDataModal';
import { InstallAppBanner } from './components/InstallAppBanner';
import { usePwaInstall } from './lib/pwaInstall';

export const App: React.FC = () => {
  const [initialWorkspace] = useState(() => loadLocalWorkspace());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [childrenList, setChildrenList] = useState<ChildProfile[]>(initialWorkspace.children);
  const [activeChildId, setActiveChildId] = useState<string>(initialWorkspace.activeChildId);
  const [scanLogs, setScanLogs] = useState<ScanResult[]>(initialWorkspace.scans);
  const [aiMessages, setAiMessages] = useState<AIMessage[]>(initialWorkspace.messages);
  const [caregivers, setCaregivers] = useState<CaregiverMember[]>(() =>
    readStorageRecord<CaregiverMember[]>(LOCAL_DB_KEYS.caregivers, [])
  );

  const [selectedVerdictScan, setSelectedVerdictScan] = useState<ScanResult | null>(null);
  const [attachedAiScan, setAttachedAiScan] = useState<ScanResult | null>(null);
  const [childModalOpen, setChildModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const pwaInstall = usePwaInstall();
  const isLiveMode = Boolean(ENABLE_SUPABASE_AUTH && isSupabaseConfigured && supabase && userId);

  const loadSupabaseData = useCallback(async (uid: string) => {
    if (!supabase) return;

    const [{ data: childRows }, { data: logRows }, { data: msgRows }, cgRows] = await Promise.all([
      supabase.from('children').select('*').order('created_at', { ascending: true }),
      supabase.from('scan_logs').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('ai_messages').select('*').order('created_at', { ascending: true }).limit(200),
      fetchCaregiversFromSupabase(uid),
    ]);

    if (childRows && childRows.length > 0) {
      setChildrenList(childRows as ChildProfile[]);
      setActiveChildId((prev) =>
        childRows.some((c) => c.id === prev) ? prev : String(childRows[0].id)
      );
    } else {
      setChildrenList([]);
      setChildModalOpen(true);
    }

    setScanLogs((logRows as ScanResult[]) ?? []);
    setAiMessages((msgRows as AIMessage[]) ?? []);
    setCaregivers(cgRows);
  }, []);

  useEffect(() => {
    if (!ENABLE_SUPABASE_AUTH || !isSupabaseConfigured || !supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        setUserId(user.id);
        setUserEmail(user.email ?? null);
        void loadSupabaseData(user.id);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      if (user) {
        setUserId(user.id);
        setUserEmail(user.email ?? null);
        void loadSupabaseData(user.id);
      } else {
        setUserId(null);
        setUserEmail(null);
        const local = loadLocalWorkspace();
        setChildrenList(local.children);
        setActiveChildId(local.activeChildId);
        setScanLogs(local.scans);
        setAiMessages(local.messages);
        setCaregivers(readStorageRecord<CaregiverMember[]>(LOCAL_DB_KEYS.caregivers, []));
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [loadSupabaseData]);

  // Persist local database automatically while Supabase auth/sync is disabled
  useEffect(() => {
    if (isLiveMode) return;
    saveLocalWorkspace({
      children: childrenList,
      activeChildId,
      scans: scanLogs,
      messages: aiMessages,
    });
    writeStorageRecord(LOCAL_DB_KEYS.caregivers, caregivers);
  }, [isLiveMode, childrenList, activeChildId, scanLogs, aiMessages, caregivers]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const activeChild = useMemo(
    () => childrenList.find((c) => c.id === activeChildId) ?? childrenList[0] ?? INITIAL_STARTER_CHILDREN[0],
    [childrenList, activeChildId]
  );

  const scansForActiveChild = useMemo(
    () => scanLogs.filter((s) => s.child_id === activeChild.id),
    [scanLogs, activeChild.id]
  );

  const messagesForActiveChild = useMemo(() => {
    const filtered = aiMessages.filter((m) => m.child_id === activeChild.id);
    if (filtered.length > 0) return filtered;
    return [
      {
        id: `welcome-${activeChild.id}`,
        child_id: activeChild.id,
        scan_log_id: null,
        role: 'assistant' as const,
        content: `Hi! I'm Tendly AI, tuned to **${activeChild.name}**'s profile. Scan an item or ask me anything about ingredients, choking-safe food prep, or safe plastics.`,
        created_at: new Date().toISOString(),
      },
    ];
  }, [aiMessages, activeChild]);

  const handleScanComplete = (result: ScanResult) => {
    setScanLogs((prev) => [result, ...prev.filter((s) => s.id !== result.id)]);
    setSelectedVerdictScan(result);
  };

  const handleDeleteScan = async (scanId: string) => {
    if (isLiveMode && supabase) {
      await supabase.from('scan_logs').delete().eq('id', scanId);
    }
    setScanLogs((prev) => prev.filter((s) => s.id !== scanId));
    setSelectedVerdictScan(null);
  };

  const handleAskAiFromVerdict = (scan: ScanResult) => {
    setSelectedVerdictScan(null);
    setAttachedAiScan(scan);
    setActiveTab('ai');
  };

  const handleSaveChild = async (data: {
    id?: string;
    name: string;
    birth_date: string;
    allergies: string[];
    sensitivities: string[];
  }) => {
    if (isLiveMode && supabase && userId) {
      if (data.id) {
        const { data: updated } = await supabase
          .from('children')
          .update({
            name: data.name,
            birth_date: data.birth_date,
            allergies: data.allergies,
            sensitivities: data.sensitivities,
          })
          .eq('id', data.id)
          .select('*')
          .single();
        if (updated) {
          setChildrenList((prev) => prev.map((c) => (c.id === data.id ? (updated as ChildProfile) : c)));
        }
      } else {
        const { data: created } = await supabase
          .from('children')
          .insert({
            parent_id: userId,
            name: data.name,
            birth_date: data.birth_date,
            allergies: data.allergies,
            sensitivities: data.sensitivities,
          })
          .select('*')
          .single();
        if (created) {
          const next = created as ChildProfile;
          setChildrenList((prev) => [...prev, next]);
          setActiveChildId(next.id);
        }
      }
      setChildModalOpen(false);
      setEditingChild(null);
      return;
    }

    if (data.id) {
      setChildrenList((prev) =>
        prev.map((c) =>
          c.id === data.id
            ? {
                ...c,
                name: data.name,
                birth_date: data.birth_date,
                allergies: data.allergies,
                sensitivities: data.sensitivities,
              }
            : c
        )
      );
    } else {
      const nextChild: ChildProfile = {
        id: crypto.randomUUID(),
        parent_id: LOCAL_PARENT_ID,
        name: data.name,
        birth_date: data.birth_date,
        allergies: data.allergies,
        sensitivities: data.sensitivities,
        created_at: new Date().toISOString(),
      };
      setChildrenList((prev) => [...prev, nextChild]);
      setActiveChildId(nextChild.id);
    }
    setChildModalOpen(false);
    setEditingChild(null);
  };

  const handleDeleteChild = async (childId: string) => {
    if (childrenList.length <= 1) return;
    if (isLiveMode && supabase) {
      await supabase.from('children').delete().eq('id', childId);
    }
    const remaining = childrenList.filter((c) => c.id !== childId);
    setChildrenList(remaining);
    if (activeChildId === childId && remaining[0]) {
      setActiveChildId(remaining[0].id);
    }
    setChildModalOpen(false);
    setEditingChild(null);
  };

  const handleInviteCaregiver = async (email: string) => {
    if (isLiveMode && supabase && userId) {
      const { data, error } = await supabase
        .from('caregiver_members')
        .insert({
          owner_parent_id: userId,
          caregiver_email: email.toLowerCase(),
          role: 'caregiver',
          status: 'pending',
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      if (data) setCaregivers((prev) => [data as CaregiverMember, ...prev]);
      return;
    }

    setCaregivers((prev) => [
      {
        id: crypto.randomUUID(),
        owner_parent_id: LOCAL_PARENT_ID,
        caregiver_email: email.toLowerCase(),
        caregiver_user_id: null,
        role: 'caregiver',
        status: 'pending',
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleRemoveCaregiver = async (id: string) => {
    if (isLiveMode && supabase) {
      await supabase.from('caregiver_members').delete().eq('id', id);
    }
    setCaregivers((prev) => prev.filter((c) => c.id !== id));
  };

  const handleClearHistory = () => {
    setScanLogs([]);
    setAiMessages([]);
    setSelectedVerdictScan(null);
    setAttachedAiScan(null);
  };

  const handleResetAllData = () => {
    const freshChildren = INITIAL_STARTER_CHILDREN;
    setChildrenList(freshChildren);
    setActiveChildId(freshChildren[0].id);
    setScanLogs([]);
    setAiMessages(buildInitialMessages(freshChildren));
    setCaregivers([]);
    setSelectedVerdictScan(null);
    setAttachedAiScan(null);
  };

  const localStats = useMemo(
    () => getLocalDbStats(childrenList, scanLogs, aiMessages),
    [childrenList, scanLogs, aiMessages]
  );

  return (
    <div className="min-h-[100dvh] bg-tendly-canvas sm:bg-[#E9EFEA] sm:py-5">
      <div className="relative mx-auto flex min-h-[100dvh] sm:min-h-[calc(100dvh-2.5rem)] w-full max-w-[430px] flex-col bg-tendly-canvas sm:rounded-[38px] sm:border sm:border-tendly-line sm:shadow-2xl">
        <TopHeader
          childrenList={childrenList.length ? childrenList : [activeChild]}
          activeChild={activeChild}
          onSelectChild={setActiveChildId}
          onAddChild={() => {
            setEditingChild(null);
            setChildModalOpen(true);
          }}
          onEditChild={(child) => {
            setEditingChild(child);
            setChildModalOpen(true);
          }}
          onOpenAccount={() => setAccountModalOpen(true)}
          isLiveMode={isLiveMode}
        />

        <InstallAppBanner
          canPromptInstall={pwaInstall.canPromptInstall}
          isIosInstallable={pwaInstall.isIosInstallable}
          isInstalled={pwaInstall.isInstalled}
          dismissed={pwaInstall.dismissed}
          onInstall={() => void pwaInstall.promptInstall()}
          onDismiss={pwaInstall.dismissBanner}
        />

        <main className="flex-1">
          {activeTab === 'home' && (
            <HomeView
              activeChild={activeChild}
              scansForChild={scansForActiveChild}
              onNavigate={setActiveTab}
              onSelectScan={setSelectedVerdictScan}
              onEditChild={(child) => {
                setEditingChild(child);
                setChildModalOpen(true);
              }}
            />
          )}

          {activeTab === 'scan' && (
            <ScanView
              activeChild={activeChild}
              isLiveMode={isLiveMode}
              onScanComplete={handleScanComplete}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              activeChild={activeChild}
              scansForChild={scansForActiveChild}
              onSelectScan={setSelectedVerdictScan}
            />
          )}

          {activeTab === 'ai' && (
            <AiChatView
              activeChild={activeChild}
              messages={messagesForActiveChild}
              attachedScan={attachedAiScan}
              recentScans={scansForActiveChild}
              isLiveMode={isLiveMode}
              onClearAttachedScan={() => setAttachedAiScan(null)}
              onSelectAttachedScan={setAttachedAiScan}
              onAppendMessages={(newMsgs) => setAiMessages((prev) => [...prev, ...newMsgs])}
            />
          )}
        </main>

        <BottomDock activeTab={activeTab} onChangeTab={setActiveTab} />

        <VerdictDrawer
          scan={selectedVerdictScan}
          child={activeChild}
          onClose={() => setSelectedVerdictScan(null)}
          onAskAi={handleAskAiFromVerdict}
          onDelete={(id) => void handleDeleteScan(id)}
        />

        <ChildProfileModal
          isOpen={childModalOpen}
          editingChild={editingChild}
          canDelete={childrenList.length > 1}
          onClose={() => {
            setChildModalOpen(false);
            setEditingChild(null);
          }}
          onSave={(data) => void handleSaveChild(data)}
          onDelete={(id) => void handleDeleteChild(id)}
        />

        {ENABLE_SUPABASE_AUTH ? (
          <FamilyAccountModal
            isOpen={accountModalOpen}
            userEmail={userEmail}
            caregivers={caregivers}
            canPromptInstall={pwaInstall.canPromptInstall}
            isIosInstallable={pwaInstall.isIosInstallable}
            isInstalled={pwaInstall.isInstalled}
            onPromptInstall={() => void pwaInstall.promptInstall()}
            onClose={() => setAccountModalOpen(false)}
            onInviteCaregiver={handleInviteCaregiver}
            onRemoveCaregiver={handleRemoveCaregiver}
            onAuthSuccess={() => {
              if (userId) void loadSupabaseData(userId);
            }}
          />
        ) : (
          <LocalDataModal
            isOpen={accountModalOpen}
            stats={localStats}
            canPromptInstall={pwaInstall.canPromptInstall}
            isIosInstallable={pwaInstall.isIosInstallable}
            isInstalled={pwaInstall.isInstalled}
            onPromptInstall={() => void pwaInstall.promptInstall()}
            onExportData={() => buildWorkspaceExportJson(childrenList, scanLogs, aiMessages)}
            onClearHistory={handleClearHistory}
            onResetAllData={handleResetAllData}
            onClose={() => setAccountModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

export default App;
