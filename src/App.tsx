import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  Download,
  Printer,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  ChecklistFilterState,
  CriteriaChecklistView,
} from './components/CriteriaChecklistView';
import { ExportModal } from './components/ExportModal';
import { MasterDocModal } from './components/MasterDocModal';
import { PrintReportView } from './components/PrintReportView';
import { PriorityDeductionBanner } from './components/PriorityDeductionBanner';
import { ResetSchoolModal } from './components/ResetSchoolModal';
import { SchoolGateScreen } from './components/SchoolGateScreen';
import { ScoreSimulatorView } from './components/ScoreSimulatorView';
import { SharedDocumentsView } from './components/SharedDocumentsView';
import { SummaryDashboard } from './components/SummaryDashboard';
import { CRITERIA, createDefaultState } from './data/highSchoolData';
import {
  AppPersistedState,
  DocUserState,
  DomainId,
  FulfillmentChoice,
  SchoolMeta,
} from './types/certification';
import { parseBackupJson, triggerFileDownload } from './utils/exportUtils';
import {
  buildBackupFilename,
  buildCleanBackupJson,
  loadSchoolState,
  mergeWithDefaults,
  migrateLegacyDataIfNeeded,
  normalizeSchoolCode,
  saveSchoolState,
} from './utils/schoolStorage';
import { computeOverallSummary } from './utils/scoring';

type MainViewTab = 'checklist' | 'shared' | 'simulator';

interface ActiveWorkspace {
  code: string;
  state: AppPersistedState;
}

const DEFAULT_FILTERS: ChecklistFilterState = {
  domain: 'ALL',
  search: '',
  source: 'ALL',
  onlyUnacquired: false,
  onlyShared: false,
  onlyDeductionActive: false,
};

export default function App() {
  useEffect(() => {
    migrateLegacyDataIfNeeded();
  }, []);

  const [workspace, setWorkspace] = useState<ActiveWorkspace | null>(null);

  const [activeTab, setActiveTab] = useState<MainViewTab>('checklist');
  const [filters, setFilters] = useState<ChecklistFilterState>(DEFAULT_FILTERS);
  const [editingDocKey, setEditingDocKey] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [highlightedCriterionId, setHighlightedCriterionId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const headerJsonInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((tone: 'success' | 'error', text: string) => {
    setToast({ tone, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Auto-save strictly to `school_safety_${workspace.code}`
  useEffect(() => {
    if (!workspace) return;
    const res = saveSchoolState(workspace.code, workspace.state);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    } else if (storageWarning) {
      setStorageWarning(null);
    }
  }, [workspace]);

  const handleEnterSchool = useCallback((rawCode: string, optionalSchoolName?: string) => {
    const code = normalizeSchoolCode(rawCode);
    const loadedState = loadSchoolState(code, optionalSchoolName);
    // Ensure new school space is written right away so it shows up cleanly in savedSchools
    saveSchoolState(code, loadedState);
    setWorkspace({ code, state: loadedState });
    setActiveTab('checklist');
    setFilters(DEFAULT_FILTERS);
    setEditingDocKey(null);
    setExportOpen(false);
    setResetModalOpen(false);
    setToast(null);
  }, []);

  const handleSwitchSchool = useCallback(() => {
    setWorkspace(null);
    setEditingDocKey(null);
    setExportOpen(false);
    setResetModalOpen(false);
  }, []);

  const updateWorkspaceState = useCallback(
    (updater: (prev: AppPersistedState) => AppPersistedState) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          state: updater(prev.state),
        };
      });
    },
    []
  );

  const handleUpdateSchoolMeta = useCallback(
    (patch: Partial<SchoolMeta>) => {
      updateWorkspaceState((prev) => ({
        ...prev,
        schoolMeta: { ...prev.schoolMeta, ...patch },
      }));
    },
    [updateWorkspaceState]
  );

  const handleUpdateDoc = useCallback(
    (docKey: string, patch: Partial<DocUserState>) => {
      updateWorkspaceState((prev) => ({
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
    },
    [updateWorkspaceState]
  );

  const handleUpdateFulfillment = useCallback(
    (criterionId: string, fulfillment: FulfillmentChoice) => {
      updateWorkspaceState((prev) => ({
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
    [updateWorkspaceState]
  );

  const handleUpdateCriterionMemo = useCallback(
    (criterionId: string, memo: string) => {
      updateWorkspaceState((prev) => ({
        ...prev,
        criteria: {
          ...prev.criteria,
          [criterionId]: {
            ...prev.criteria[criterionId],
            memo,
          },
        },
      }));
    },
    [updateWorkspaceState]
  );

  const handleToggleDeduction = useCallback(
    (criterionId: string, ruleId: string, active: boolean) => {
      updateWorkspaceState((prev) => {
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
    [updateWorkspaceState]
  );

  const handleChangeDeductionQty = useCallback(
    (criterionId: string, ruleId: string, quantity: number) => {
      updateWorkspaceState((prev) => {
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
    [updateWorkspaceState]
  );

  const handleToggleBonus = useCallback(
    (criterionId: string, ruleId: string, active: boolean) => {
      updateWorkspaceState((prev) => {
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
    [updateWorkspaceState]
  );

  const handleClearAllDeductions = useCallback(() => {
    updateWorkspaceState((prev) => {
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
  }, [updateWorkspaceState]);

  const handleSimulateFullCompliance = useCallback(() => {
    updateWorkspaceState((prev) => {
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
  }, [updateWorkspaceState]);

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

  const handleRestoreState = useCallback(
    (restored: AppPersistedState) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const merged = mergeWithDefaults(restored, prev.state.schoolMeta.schoolName);
        return { code: prev.code, state: merged };
      });
    },
    []
  );

  const handleResetCurrentSchool = useCallback(() => {
    setWorkspace((prev) => {
      if (!prev) return prev;
      const fresh = createDefaultState();
      fresh.schoolMeta.schoolName = prev.state.schoolMeta.schoolName;
      return { code: prev.code, state: fresh };
    });
    setFilters(DEFAULT_FILTERS);
    setResetModalOpen(false);
    showToast('success', '현재 학교 공간의 체크 상태와 입력값이 고등학교 기본값으로 초기화되었습니다.');
  }, [showToast]);

  const handleHeaderExportJson = useCallback(() => {
    if (!workspace) return;
    const filename = buildBackupFilename(workspace.state.schoolMeta.schoolName, workspace.code);
    triggerFileDownload(
      buildCleanBackupJson(workspace.state),
      filename,
      'application/json;charset=utf-8;'
    );
    showToast('success', `백업 파일(${filename})이 다운로드되었습니다.`);
  }, [workspace, showToast]);

  const handleHeaderImportJson = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !workspace) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = parseBackupJson(text);
        if (!parsed) {
          showToast(
            'error',
            '유효한 백업 JSON 파일이 아닙니다. 이 앱에서 내보낸 .json 백업 파일을 선택하세요.'
          );
          return;
        }
        handleRestoreState(parsed);
        showToast(
          'success',
          `백업 파일이 현재 학교 공간(${workspace.code})에 복원되었습니다.`
        );
      };
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    },
    [workspace, handleRestoreState, showToast]
  );

  const summary = useMemo(
    () => (workspace ? computeOverallSummary(workspace.state) : null),
    [workspace]
  );

  // First Screen: School Access Code Gate
  if (!workspace || !summary) {
    return <SchoolGateScreen onEnterSchool={handleEnterSchool} />;
  }

  const { code: schoolCode, state } = workspace;

  return (
    <>
      <div className="min-h-screen flex flex-col no-print">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200">
          {/* Primary Header Row: Brand + School Code Badge + Backup/Reset/Print Actions */}
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Left: Brand + Active School Badge + Switch */}
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveTab('checklist')}
                className="text-sm sm:text-base font-bold tracking-tight text-[#1E3A5F] whitespace-nowrap shrink-0 text-left"
              >
                교육시설안전인증 연계 신설학교 시설관리 가이드
              </button>

              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                |
              </span>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#EEF3F8] text-[#1E3A5F] border border-[#CBD8E6] rounded whitespace-nowrap shrink-0">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span className="font-semibold max-w-[140px] truncate">
                  {state.schoolMeta.schoolName || schoolCode}
                </span>
                <span className="text-[#1E3A5F]/40" aria-hidden="true">/</span>
                <span className="font-mono-num font-bold">{schoolCode}</span>
              </div>

              <button
                type="button"
                onClick={handleSwitchSchool}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                학교 전환
              </button>
            </div>

            {/* Right: Direct Backup Export / Import / School Reset / Print-CSV Controls */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleHeaderExportJson}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-[#1E3A5F]" />
                백업 내보내기 (JSON)
              </button>

              <input
                ref={headerJsonInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleHeaderImportJson}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => headerJsonInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-[#1E3A5F]" />
                백업 불러오기 (JSON)
              </button>

              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                이 학교 초기화
              </button>

              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] rounded hover:bg-[#162C49] transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                CSV · 인쇄
              </button>
            </div>
          </div>

          {/* Workspace Navigation Tabs Row */}
          <div className="border-t border-slate-200 bg-slate-50/80">
            <nav
              aria-label="작업 메뉴"
              className="max-w-[1320px] mx-auto px-4 sm:px-6 flex items-center gap-6 overflow-x-auto text-xs sm:text-sm font-medium"
            >
              <button
                type="button"
                onClick={() => setActiveTab('checklist')}
                className={`py-2.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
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
                className={`py-2.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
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
                className={`py-2.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === 'simulator'
                    ? 'text-[#1E3A5F] border-[#1E3A5F] font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                점수·가감점 분석
              </button>
            </nav>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
          {toast && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium rounded border ${
                toast.tone === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-red-50 text-red-900 border-red-200'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {toast.text}
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="알림 닫기"
                className="p-0.5 hover:opacity-70"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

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
              현재 학교 공간({schoolCode})의 입력값은 이 브라우저에 독립 자동 저장됩니다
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

      {/* Export / Print / CSV Modal */}
      <ExportModal
        open={exportOpen}
        schoolCode={schoolCode}
        state={state}
        summary={summary}
        onClose={() => setExportOpen(false)}
        onRestoreState={handleRestoreState}
        onResetDefaults={handleResetCurrentSchool}
      />

      {/* Current School Only Reset Confirmation Modal */}
      <ResetSchoolModal
        open={resetModalOpen}
        schoolName={state.schoolMeta.schoolName || schoolCode}
        schoolCode={schoolCode}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleResetCurrentSchool}
      />

      {/* A4 Print Report View */}
      <PrintReportView schoolCode={schoolCode} state={state} summary={summary} />
    </>
  );
}
