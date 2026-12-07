import type { AIMessage, ChildProfile, ScanResult } from '../types/tendly';
import { buildInitialMessages, INITIAL_STARTER_CHILDREN } from './demoData';

export const LOCAL_DB_KEYS = {
  children: 'tendly.children.v2',
  scans: 'tendly.scans.v2',
  messages: 'tendly.messages.v2',
  caregivers: 'tendly.caregivers.v2',
  activeChildId: 'tendly.activeChildId.v2',
} as const;

export interface LocalWorkspaceSnapshot {
  children: ChildProfile[];
  activeChildId: string;
  scans: ScanResult[];
  messages: AIMessage[];
}

export interface LocalDbStats {
  childCount: number;
  scanCount: number;
  messageCount: number;
  approxKb: number;
}

export function readStorageRecord<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorageRecord<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalWorkspace(): LocalWorkspaceSnapshot {
  const storedChildren = readStorageRecord<ChildProfile[]>(
    LOCAL_DB_KEYS.children,
    INITIAL_STARTER_CHILDREN
  );
  const children = storedChildren.length > 0 ? storedChildren : INITIAL_STARTER_CHILDREN;

  const storedActiveId = readStorageRecord<string>(
    LOCAL_DB_KEYS.activeChildId,
    children[0].id
  );
  const activeChildId = children.some((c) => c.id === storedActiveId)
    ? storedActiveId
    : children[0].id;

  const scans = readStorageRecord<ScanResult[]>(LOCAL_DB_KEYS.scans, []);
  const messages = readStorageRecord<AIMessage[]>(
    LOCAL_DB_KEYS.messages,
    buildInitialMessages(children)
  );

  return {
    children,
    activeChildId,
    scans,
    messages,
  };
}

export function saveLocalWorkspace(snapshot: LocalWorkspaceSnapshot): void {
  writeStorageRecord(LOCAL_DB_KEYS.children, snapshot.children);
  writeStorageRecord(LOCAL_DB_KEYS.activeChildId, snapshot.activeChildId);
  writeStorageRecord(LOCAL_DB_KEYS.scans, snapshot.scans);
  writeStorageRecord(LOCAL_DB_KEYS.messages, snapshot.messages);
}

export function getLocalDbStats(
  children: ChildProfile[],
  scans: ScanResult[],
  messages: AIMessage[]
): LocalDbStats {
  const bytes =
    new Blob([JSON.stringify({ children, scans, messages })]).size;
  return {
    childCount: children.length,
    scanCount: scans.length,
    messageCount: messages.length,
    approxKb: Math.max(1, Math.round((bytes / 1024) * 10) / 10),
  };
}

export function buildWorkspaceExportJson(
  children: ChildProfile[],
  scans: ScanResult[],
  messages: AIMessage[]
): string {
  return JSON.stringify(
    {
      app: 'Tendly',
      storageEngine: 'localStorage',
      exportedAt: new Date().toISOString(),
      data: {
        children,
        scan_logs: scans,
        ai_messages: messages,
      },
    },
    null,
    2
  );
}
