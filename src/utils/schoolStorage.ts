import { CRITERIA, createDefaultState, MASTER_DOCS } from '../data/highSchoolData';
import { AppPersistedState } from '../types/certification';

export const SCHOOL_KEY_PREFIX = 'school_safety_';
export const LEGACY_STORAGE_KEY = 'hs_edu_safety_cert_v1';
export const DEFAULT_SCHOOL_CODE = 'MIRAE2027';
export const DEFAULT_SCHOOL_NAME = '미래고등학교';

const CODE_REGEX = /^[A-Za-z0-9-]{3,32}$/;

export interface SavedSchoolSummary {
  code: string;
  schoolName: string;
  acquiredDocs: number;
  totalDocs: number;
  lastSavedAt?: string;
}

export function normalizeSchoolCode(input: string): string {
  return input.trim().toUpperCase();
}

export function validateSchoolCode(input: string): { valid: boolean; code: string; error?: string } {
  const code = normalizeSchoolCode(input);
  if (!code) {
    return { valid: false, code, error: '학교 접속 코드를 입력하세요. (예: SCHOOL-2027)' };
  }
  if (code.length < 3) {
    return { valid: false, code, error: '접속 코드는 3자 이상 입력해야 합니다.' };
  }
  if (!CODE_REGEX.test(code)) {
    return {
      valid: false,
      code,
      error: '영문, 숫자, 하이픈(-)만 사용할 수 있습니다. (공백·특수문자 제외)',
    };
  }
  return { valid: true, code };
}

export function getSchoolStorageKey(code: string): string {
  return `${SCHOOL_KEY_PREFIX}${normalizeSchoolCode(code)}`;
}

export function mergeWithDefaults(
  raw: Partial<AppPersistedState> | null,
  fallbackSchoolName?: string
): AppPersistedState {
  const base = createDefaultState();
  if (fallbackSchoolName && fallbackSchoolName.trim()) {
    base.schoolMeta.schoolName = fallbackSchoolName.trim();
  }

  if (!raw || typeof raw !== 'object') return base;

  const docs: AppPersistedState['docs'] = { ...base.docs };
  if (raw.docs && typeof raw.docs === 'object') {
    for (const def of MASTER_DOCS) {
      const saved = raw.docs[def.docKey];
      if (saved && typeof saved === 'object') {
        docs[def.docKey] = {
          ...base.docs[def.docKey],
          ...saved,
          attachmentUrl:
            typeof saved.attachmentUrl === 'string' && !saved.attachmentUrl.startsWith('blob:')
              ? saved.attachmentUrl
              : '',
        };
      }
    }
  }

  const criteria: AppPersistedState['criteria'] = { ...base.criteria };
  if (raw.criteria && typeof raw.criteria === 'object') {
    for (const c of CRITERIA) {
      const saved = raw.criteria[c.id];
      if (saved && typeof saved === 'object') {
        criteria[c.id] = {
          fulfillment: saved.fulfillment ?? base.criteria[c.id].fulfillment,
          memo: typeof saved.memo === 'string' ? saved.memo : '',
          deductions: {
            ...base.criteria[c.id].deductions,
            ...(saved.deductions ?? {}),
          },
          bonuses: {
            ...base.criteria[c.id].bonuses,
            ...(saved.bonuses ?? {}),
          },
        };
      }
    }
  }

  const mergedMeta = {
    ...base.schoolMeta,
    ...(raw.schoolMeta ?? {}),
  };

  if (
    (!mergedMeta.schoolName || mergedMeta.schoolName === '신설 고등학교 (가칭)') &&
    fallbackSchoolName &&
    fallbackSchoolName.trim()
  ) {
    mergedMeta.schoolName = fallbackSchoolName.trim();
  }

  return {
    version: 1,
    preset: 'high_school',
    schoolMeta: mergedMeta,
    docs,
    criteria,
    lastSavedAt: raw.lastSavedAt,
  };
}

/**
 * Automatically migrates legacy data stored under `hs_edu_safety_cert_v1`
 * into `school_safety_MIRAE2027` if the target space does not yet exist.
 */
export function migrateLegacyDataIfNeeded(): boolean {
  try {
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return false;

    const targetKey = getSchoolStorageKey(DEFAULT_SCHOOL_CODE);
    if (localStorage.getItem(targetKey)) {
      return false;
    }

    const parsed = JSON.parse(legacyRaw) as Partial<AppPersistedState>;
    const migrated = mergeWithDefaults(parsed, DEFAULT_SCHOOL_NAME);
    localStorage.setItem(targetKey, JSON.stringify(migrated));
    return true;
  } catch {
    return false;
  }
}

export function loadSchoolState(code: string, optionalSchoolName?: string): AppPersistedState {
  const normalized = normalizeSchoolCode(code);
  const key = getSchoolStorageKey(normalized);
  const fallbackName =
    optionalSchoolName?.trim() ||
    (normalized === DEFAULT_SCHOOL_CODE ? DEFAULT_SCHOOL_NAME : `${normalized} 고등학교`);

  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const fresh = createDefaultState();
      fresh.schoolMeta.schoolName = fallbackName;
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
    const merged = mergeWithDefaults(parsed, fallbackName);
    if (optionalSchoolName && optionalSchoolName.trim()) {
      merged.schoolMeta.schoolName = optionalSchoolName.trim();
    }
    return merged;
  } catch {
    const fresh = createDefaultState();
    fresh.schoolMeta.schoolName = fallbackName;
    return fresh;
  }
}

export function saveSchoolState(
  code: string,
  state: AppPersistedState
): { ok: boolean; error?: string } {
  try {
    const cleanedDocs: AppPersistedState['docs'] = {};
    for (const [k, v] of Object.entries(state.docs)) {
      cleanedDocs[k] = {
        ...v,
        attachmentUrl: v.attachmentUrl.startsWith('blob:') ? '' : v.attachmentUrl,
      };
    }
    const toSave: AppPersistedState = {
      ...state,
      docs: cleanedDocs,
      lastSavedAt: new Date().toISOString(),
    };
    localStorage.setItem(getSchoolStorageKey(code), JSON.stringify(toSave));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        '브라우저 저장 용량이 초과되어 대용량 첨부 이미지는 저장되지 않을 수 있습니다. 상단의 [백업 내보내기]를 권장합니다.',
    };
  }
}

export function listSavedSchools(): SavedSchoolSummary[] {
  const results: SavedSchoolSummary[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(SCHOOL_KEY_PREFIX)) continue;
      const code = key.slice(SCHOOL_KEY_PREFIX.length);
      if (!code) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
        const docsObj = parsed.docs ?? {};
        const acquiredDocs = MASTER_DOCS.filter((d) => Boolean(docsObj[d.docKey]?.acquired)).length;
        results.push({
          code,
          schoolName:
            parsed.schoolMeta?.schoolName ||
            (code === DEFAULT_SCHOOL_CODE ? DEFAULT_SCHOOL_NAME : code),
          acquiredDocs,
          totalDocs: MASTER_DOCS.length,
          lastSavedAt: parsed.lastSavedAt,
        });
      } catch {
        // Skip malformed entries
      }
    }
  } catch {
    return [];
  }

  return results.sort((a, b) => {
    if (a.code === DEFAULT_SCHOOL_CODE) return -1;
    if (b.code === DEFAULT_SCHOOL_CODE) return 1;
    return (b.lastSavedAt || '').localeCompare(a.lastSavedAt || '');
  });
}

export function formatCompactDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function buildBackupFilename(schoolName: string, schoolCode: string): string {
  const safeSchool = (schoolName || '신설학교')
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '_');
  const safeCode = normalizeSchoolCode(schoolCode);
  return `${safeSchool}_${safeCode}_안전인증_백업_${formatCompactDate()}.json`;
}

export function buildCleanBackupJson(state: AppPersistedState): string {
  const cleanedDocs: AppPersistedState['docs'] = {};
  for (const [k, v] of Object.entries(state.docs)) {
    cleanedDocs[k] = {
      ...v,
      attachmentUrl: v.attachmentUrl.startsWith('blob:') ? '' : v.attachmentUrl,
    };
  }
  const payload: AppPersistedState = {
    ...state,
    docs: cleanedDocs,
    lastSavedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}
