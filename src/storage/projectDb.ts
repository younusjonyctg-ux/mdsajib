import { createDefaultProjects, normalizeProject } from '../engine/scriptPlanner';
import { StudioProject, VisualTemplate } from '../types/studio';

const DB_NAME = 'sajib_motion_studio_db';
const DB_VERSION = 2;
const STORE_PROJECTS = 'projects';
const STORE_CUSTOM_TEMPLATES = 'customTemplates';
const FAV_TEMPLATES_KEY = 'sajib_motion_fav_templates_v1';
const RECENT_TEMPLATES_KEY = 'sajib_motion_recent_templates_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('এই ব্রাউজারে IndexedDB সমর্থিত নয়।'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        const store = db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_CUSTOM_TEMPLATES)) {
        db.createObjectStore(STORE_CUSTOM_TEMPLATES, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('IndexedDB খোলা যায়নি।'));
  });
}

export async function loadAllProjects(): Promise<StudioProject[]> {
  try {
    const db = await openDb();
    const existing: StudioProject[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StudioProject[]) || []);
      req.onerror = () => reject(req.error);
    });

    if (existing.length === 0) {
      const seeded = createDefaultProjects();
      for (const proj of seeded) {
        await saveProject(proj);
      }
      return seeded.sort((a, b) => b.updatedAt - a.updatedAt);
    }

    return existing
      .map((p) => normalizeProject(p))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return createDefaultProjects();
  }
}

export async function saveProject(project: StudioProject): Promise<void> {
  const updated: StudioProject = {
    ...project,
    updatedAt: Date.now(),
  };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.put(updated);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore storage quota errors gracefully
  }
}

export async function deleteProjectById(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

export async function loadCustomTemplates(): Promise<VisualTemplate[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_TEMPLATES, 'readonly');
      const store = tx.objectStore(STORE_CUSTOM_TEMPLATES);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as VisualTemplate[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomTemplate(
  template: VisualTemplate
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_TEMPLATES, 'readwrite');
      const store = tx.objectStore(STORE_CUSTOM_TEMPLATES);
      const req = store.put({ ...template, isCustom: true });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_TEMPLATES, 'readwrite');
      const store = tx.objectStore(STORE_CUSTOM_TEMPLATES);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

export function exportProjectToJsonFile(project: StudioProject): void {
  const payload = JSON.stringify(
    {
      schema: 'sajib-motion-studio-project-v2',
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName =
    project.title
      .trim()
      .replace(/[^\u0980-\u09FFa-zA-Z0-9\s_-]/g, '')
      .replace(/\s+/g, '_') || 'project';
  a.href = url;
  a.download = `${safeName}.sajib.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedProjectJson(rawText: string): StudioProject {
  const parsed = JSON.parse(rawText);
  const candidate: Partial<StudioProject> = parsed?.project || parsed;
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.title ||
    !Array.isArray(candidate.scenes)
  ) {
    throw new Error('অবৈধ প্রজেক্ট ফাইল। সঠিক .sajib.json ফাইল নির্বাচন করুন।');
  }
  const now = Date.now();
  return normalizeProject({
    ...(candidate as StudioProject),
    id: `imported_${now}`,
    createdAt: now,
    updatedAt: now,
  });
}

export function loadFavoriteTemplateIds(): string[] {
  try {
    const raw = localStorage.getItem(FAV_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteTemplateIds(ids: string[]): void {
  try {
    localStorage.setItem(FAV_TEMPLATES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadRecentTemplateIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentTemplateId(id: string): string[] {
  const current = loadRecentTemplateIds().filter((x) => x !== id);
  const next = [id, ...current].slice(0, 12);
  try {
    localStorage.setItem(RECENT_TEMPLATES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
