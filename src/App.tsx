import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ChecklistFilterState,
  CriteriaChecklistView,
} from './components/CriteriaChecklistView';
import { ExportModal } from './components/ExportModal';
import { MasterDocModal } from './components/MasterDocModal';
import { PrintReportView } from './components/PrintReportView';
import { PriorityDeductionBanner } from './components/PriorityDeductionBanner';
import { ScoreSimulatorView } from './components/ScoreSimulatorView';
import { SharedDocumentsView } from './components/SharedDocumentsView';
import { SummaryDashboard } from './components/SummaryDashboard';
import { CRITERIA, createDefaultState, MASTER_DOCS } from './data/highSchoolData';
import {
  AppPersistedState,
  DocUserState,
  DomainId,
  FulfillmentChoice,
  SchoolMeta,
} from './types/certification';
import { computeOverallSummary } from './utils/scoring';

const STORAGE_KEY = 'hs_edu_safety_cert_v1';

type MainViewTab = 'checklist' | 'shared' | 'simulator';

const DEFAULT_FILTERS: ChecklistFilterState = {
  domain: 'ALL',
  search: '',
  source: 'ALL',
  onlyUnacquired: false,
  onlyShared: false,
  onlyDeductionActive: false,
};

function mergeWithDefaults(raw: Partial<AppPersistedState> | null): AppPersistedState {
  const base = createDefaultState();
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

  return {
    version: 1,
    preset: 'high_school',
    schoolMeta: {
      ...base.schoolMeta,
      ...(raw.schoolMeta ?? {}),
    },
    docs,
    criteria,
    lastSavedAt: raw.lastSavedAt,
  };
}

function loadInitialState(): AppPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export default function App() {
  const [state, setState] = useState<AppPersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<MainViewTab>('checklist');
  const [filters, setFilters] = useState<ChecklistFilterState>(DEFAULT_FILTERS);
  const [editingDocKey, setEditingDocKey] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [highlightedCriterionId, setHighlightedCriterionId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Auto-save to localStorage
  useEffect(() => {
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      if (storageWarning) setStorageWarning(null);
    } catch {
      setStorageWarning(
        '브라우저 저장 용량이 초과되어 대용량 첨부 이미지는 저장되지 않을 수 있습니다. JSON 백업을 권장합니다.'
      );
    }
  }, [state]);

  const summary = useMemo(() => computeOverallSummary(state), [state]);

  const handleUpdateSchoolMeta = useCallback((patch: Partial<SchoolMeta>) => {
    setState((prev) => ({
      ...prev,
      schoolMeta: { ...prev.schoolMeta, ...patch },
    }));
  }, []);

  const handleUpdateDoc = useCallback((docKey: string, patch: Partial<DocUserState>) => {
    setState((prev) => ({
      ...prev,
      docs: {
        ...prev.docs,
        [docKey]: {
          ...prev.docs[docKey],
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }, []);

  const handleUpdateFulfillment = useCallback(
    (criterionId: string, fulfillment: FulfillmentChoice) => {
      setState((prev) => ({
        ...prev,
        criteria: {
          ...prev.criteria,
          [criterionId]: {
            ...prev.criteria[criterionId],
            fulfillment,
          },
        },
      }));
    },
    []
  );

  const handleUpdateCriterionMemo = useCallback((criterionId: string, memo: string) => {
    setState((prev) => ({
      ...prev,
      criteria: {
        ...prev.criteria,
        [criterionId]: {
          ...prev.criteria[criterionId],
          memo,
        },
      },
    }));
  }, []);

  const handleToggleDeduction = useCallback(
    (criterionId: string, ruleId: string, active: boolean) => {
      setState((prev) => {
        const current = prev.criteria[criterionId];
        const prevDed = current?.deductions?.[ruleId] ?? { active: false, quantity: 1 };
        return {
          ...prev,
          criteria: {
            ...prev.criteria,
            [criterionId]: {
              ...current,
              deductions: {
                ...current.deductions,
                [ruleId]: { ...prevDed, active },
              },
            },
          },
        };
      });
    },
    []
  );

  const handleChangeDeductionQty = useCallback(
    (criterionId: string, ruleId: string, quantity: number) => {
      setState((prev) => {
        const current = prev.criteria[criterionId];
        const prevDed = current?.deductions?.[ruleId] ?? { active: true, quantity: 1 };
        return {
          ...prev,
          criteria: {
            ...prev.criteria,
            [criterionId]: {
              ...current,
              deductions: {
                ...current.deductions,
                [ruleId]: { ...prevDed, active: true, quantity: Math.max(1, quantity) },
              },
            },
          },
        };
      });
    },
    []
  );

  const handleToggleBonus = useCallback(
    (criterionId: string, ruleId: string, active: boolean) => {
      setState((prev) => {
        const current = prev.criteria[criterionId];
        return {
          ...prev,
          criteria: {
            ...prev.criteria,
            [criterionId]: {
              ...current,
              bonuses: {
                ...current.bonuses,
                [ruleId]: active,
              },
            },
          },
        };
      });
    },
    []
  );

  const handleClearAllDeductions = useCallback(() => {
    setState((prev) => {
      const nextCriteria = { ...prev.criteria };
      for (const c of CRITERIA) {
        const current = nextCriteria[c.id];
        if (!current) continue;
        const resetDed: typeof current.deductions = {};
        for (const r of c.deductionRules) {
          resetDed[r.id] = { active: false, quantity: 1 };
        }
        nextCriteria[c.id] = { ...current, deductions: resetDed };
      }
      return { ...prev, criteria: nextCriteria };
    });
  }, []);

  const handleSimulateFullCompliance = useCallback(() => {
    setState((prev) => {
      const nextCriteria = { ...prev.criteria };
      for (const c of CRITERIA) {
        const current = nextCriteria[c.id];
        if (!current) continue;
        if (current.fulfillment === 'na') continue;
        nextCriteria[c.id] = {
          ...current,
          fulfillment: c.scoringType === 'ratio' ? '100' : 'yes',
        };
      }
      return { ...prev, criteria: nextCriteria };
    });
  }, []);

  const handleJumpToCriterion = useCallback((criterionId: string) => {
    setActiveTab('checklist');
    setFilters(DEFAULT_FILTERS);
    setHighlightedCriterionId(criterionId);
    setTimeout(() => {
      const el = document.getElementById(`criterion-${criterionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    setTimeout(() => {
      setHighlightedCriterionId((prev) => (prev === criterionId ? null : prev));
    }, 1800);
  }, []);

  const handleSelectDomainFromSummary = useCallback((domain: DomainId) => {
    setActiveTab('checklist');
    setFilters((prev) => ({ ...prev, domain }));
  }, []);

  const handleRestoreState = useCallback((restored: AppPersistedState) => {
    setState(mergeWithDefaults(restored));
  }, []);

  const handleResetDefaults = useCallback(() => {
    setState(createDefaultState());
    setFilters(DEFAULT_FILTERS);
  }, []);

  return (
    <>
      <div className="min-h-screen flex flex-col no-print">
        {/* Top Bar Contract: Single Row, 3 Zones separated by gap-8 */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
            {/* Zone 1: Single-line Brand Title */}
            <button
              type="button"
              onClick={() => setActiveTab('checklist')}
              className="text-base sm:text-lg font-bold tracking-tight text-[#1E3A5F] whitespace-nowrap shrink-0 text-left"
            >
              교육시설안전인증 연계 신설학교 시설관리 가이드
            </button>

            {/* Zone 2: Concise single-line navigation links */}
            <nav
              aria-label="주요 메뉴"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              <button
                type="button"
                onClick={() => setActiveTab('checklist')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === 'checklist'
                    ? 'text-[#1E3A5F] border-[#1E3A5F] font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                항목별 체크·시뮬레이터
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('shared')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === 'shared'
                    ? 'text-[#1E3A5F] border-[#1E3A5F] font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                공통 서류 일괄 등록 ({summary.sharedDocsAcquired}/{summary.sharedDocsTotal})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('simulator')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === 'simulator'
                    ? 'text-[#1E3A5F] border-[#1E3A5F] font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                점수·가감점 분석
              </button>
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded hover:bg-[#162C49] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                내보내기 · 인쇄
              </button>
            </div>
          </div>

          {/* Mobile Nav Bar (only visible < md, non-bloated single row) */}
          <div className="md:hidden border-t border-slate-200 px-3 py-1.5 bg-slate-50 flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('checklist')}
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded whitespace-nowrap ${
                activeTab === 'checklist'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              항목별 체크
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shared')}
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded whitespace-nowrap ${
                activeTab === 'shared'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              공통 서류함 ({summary.sharedDocsAcquired}/{summary.sharedDocsTotal})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded whitespace-nowrap ${
                activeTab === 'simulator'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              점수 분석
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
          {storageWarning && (
            <div className="px-4 py-2.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded">
              {storageWarning}
            </div>
          )}

          {/* Top Summary Strip */}
          <SummaryDashboard
            state={state}
            summary={summary}
            onUpdateSchoolMeta={handleUpdateSchoolMeta}
            onSelectDomainTab={handleSelectDomainFromSummary}
            onOpenSharedDocs={() => setActiveTab('shared')}
            onOpenScoreView={() => setActiveTab('simulator')}
          />

          {/* Top Pinned Priority Deduction Check Panel */}
          <PriorityDeductionBanner
            state={state}
            onToggleDeduction={handleToggleDeduction}
            onChangeDeductionQty={handleChangeDeductionQty}
            onJumpToCriterion={handleJumpToCriterion}
          />

          {/* Active View */}
          {activeTab === 'checklist' && (
            <CriteriaChecklistView
              state={state}
              filters={filters}
              highlightedCriterionId={highlightedCriterionId}
              onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              onUpdateDoc={handleUpdateDoc}
              onUpdateFulfillment={handleUpdateFulfillment}
              onUpdateCriterionMemo={handleUpdateCriterionMemo}
              onToggleDeduction={handleToggleDeduction}
              onChangeDeductionQty={handleChangeDeductionQty}
              onToggleBonus={handleToggleBonus}
              onOpenDocModal={setEditingDocKey}
            />
          )}

          {activeTab === 'shared' && (
            <SharedDocumentsView
              state={state}
              onUpdateDoc={handleUpdateDoc}
              onOpenDocModal={setEditingDocKey}
              onJumpToCriterion={handleJumpToCriterion}
            />
          )}

          {activeTab === 'simulator' && (
            <ScoreSimulatorView
              state={state}
              summary={summary}
              onToggleDeduction={handleToggleDeduction}
              onToggleBonus={handleToggleBonus}
              onClearAllDeductions={handleClearAllDeductions}
              onSimulateFullCompliance={handleSimulateFullCompliance}
              onJumpToCriterion={handleJumpToCriterion}
            />
          )}
        </main>

        {/* Footer with Mandatory 2021.09 Guideline Notice */}
        <footer className="mt-8 border-t border-slate-200 bg-white">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p className="font-medium text-slate-600">
              2021년 9월 가이드라인 기준 (최신 고시·운영규정 및 관할 교육청·인증기관 지침 대조 필요)
            </p>
            <p className="text-slate-400">
              입력 데이터는 사용자 브라우저(localStorage)에 자동 저장됩니다
            </p>
          </div>
        </footer>
      </div>

      {/* Master Document Detail / Attachment / Sync Modal */}
      <MasterDocModal
        docKey={editingDocKey}
        docState={editingDocKey ? state.docs[editingDocKey] ?? null : null}
        onClose={() => setEditingDocKey(null)}
        onUpdateDoc={handleUpdateDoc}
        onJumpToCriterion={handleJumpToCriterion}
      />

      {/* Export / Print / JSON Backup Modal */}
      <ExportModal
        open={exportOpen}
        state={state}
        summary={summary}
        onClose={() => setExportOpen(false)}
        onRestoreState={handleRestoreState}
        onResetDefaults={handleResetDefaults}
      />

      {/* A4 Print Report View */}
      <PrintReportView state={state} summary={summary} />
    </>
  );
}
