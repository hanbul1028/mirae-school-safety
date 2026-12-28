import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  Check,
  CheckSquare,
  Edit3,
  Info,
  Link2,
  Paperclip,
  RotateCcw,
  Search,
  ShieldAlert,
  Square,
} from 'lucide-react';
import {
  CRITERIA,
  DOC_LINKED_CRITERIA,
  DOC_SOURCES,
  DOMAINS,
  MASTER_DOC_MAP,
} from '../data/highSchoolData';
import {
  AppPersistedState,
  CriterionDefinition,
  DocSource,
  DocUserState,
  DomainId,
  FulfillmentChoice,
} from '../types/certification';
import { getCriterionScore, RATIO_OPTIONS, YESNO_OPTIONS } from '../utils/scoring';
import { SOURCE_BADGE_STYLES } from '../utils/sourceStyles';

export interface ChecklistFilterState {
  domain: DomainId | 'ALL';
  search: string;
  source: DocSource | 'ALL';
  onlyUnacquired: boolean;
  onlyShared: boolean;
  onlyDeductionActive: boolean;
}

interface CriteriaChecklistViewProps {
  state: AppPersistedState;
  filters: ChecklistFilterState;
  highlightedCriterionId: string | null;
  onChangeFilters: (patch: Partial<ChecklistFilterState>) => void;
  onResetFilters: () => void;
  onUpdateDoc: (docKey: string, patch: Partial<DocUserState>) => void;
  onUpdateFulfillment: (criterionId: string, fulfillment: FulfillmentChoice) => void;
  onUpdateCriterionMemo: (criterionId: string, memo: string) => void;
  onToggleDeduction: (criterionId: string, ruleId: string, active: boolean) => void;
  onChangeDeductionQty: (criterionId: string, ruleId: string, quantity: number) => void;
  onToggleBonus: (criterionId: string, ruleId: string, active: boolean) => void;
  onOpenDocModal: (docKey: string) => void;
}

export const CriteriaChecklistView: React.FC<CriteriaChecklistViewProps> = ({
  state,
  filters,
  highlightedCriterionId,
  onChangeFilters,
  onResetFilters,
  onUpdateDoc,
  onUpdateFulfillment,
  onUpdateCriterionMemo,
  onToggleDeduction,
  onChangeDeductionQty,
  onToggleBonus,
  onOpenDocModal,
}) => {
  const filteredCriteria = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    return CRITERIA.filter((c) => {
      if (filters.domain !== 'ALL' && c.domainId !== filters.domain) return false;

      const cState = state.criteria[c.id];
      if (filters.onlyDeductionActive) {
        const hasActiveDeduction = c.deductionRules.some(
          (r) => cState?.deductions?.[r.id]?.active
        );
        if (!hasActiveDeduction) return false;
      }

      // Check document-level filters
      const matchingDocs = c.docKeys.filter((key) => {
        const def = MASTER_DOC_MAP[key];
        const dState = state.docs[key];
        if (!def) return false;
        if (filters.source !== 'ALL' && def.source !== filters.source) return false;
        if (filters.onlyUnacquired && dState?.acquired) return false;
        if (filters.onlyShared && (DOC_LINKED_CRITERIA[key]?.length ?? 0) < 2) return false;
        return true;
      });

      if (
        (filters.source !== 'ALL' || filters.onlyUnacquired || filters.onlyShared) &&
        matchingDocs.length === 0
      ) {
        return false;
      }

      if (!q) return true;

      const matchesCriterion =
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.categoryName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (cState?.memo || '').toLowerCase().includes(q);

      const matchesAnyDoc = c.docKeys.some((key) => {
        const def = MASTER_DOC_MAP[key];
        const dState = state.docs[key];
        return (
          key.toLowerCase().includes(q) ||
          (def?.title || '').toLowerCase().includes(q) ||
          (def?.description || '').toLowerCase().includes(q) ||
          (dState?.fileName || '').toLowerCase().includes(q) ||
          (dState?.sourceNote || '').toLowerCase().includes(q)
        );
      });

      return matchesCriterion || matchesAnyDoc;
    });
  }, [filters, state]);

  // Group filtered criteria by category
  const groupedByCategory = useMemo(() => {
    const groups: {
      domainId: DomainId;
      categoryId: string;
      categoryName: string;
      categoryMax: number;
      items: CriterionDefinition[];
    }[] = [];

    for (const domain of DOMAINS) {
      for (const cat of domain.categories) {
        const items = filteredCriteria.filter((c) => c.categoryId === cat.id);
        if (items.length > 0) {
          groups.push({
            domainId: domain.id,
            categoryId: cat.id,
            categoryName: cat.name,
            categoryMax: cat.maxPoints,
            items,
          });
        }
      }
    }
    return groups;
  }, [filteredCriteria]);

  const hasActiveFilter =
    filters.domain !== 'ALL' ||
    filters.search.trim() !== '' ||
    filters.source !== 'ALL' ||
    filters.onlyUnacquired ||
    filters.onlyShared ||
    filters.onlyDeductionActive;

  return (
    <div className="space-y-4">
      {/* Search & Filter Control Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        {/* Top Row: Domain Tabs + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="평가 분야 선택"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filters.domain === 'ALL'}
              onClick={() => onChangeFilters({ domain: 'ALL' })}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                filters.domain === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              전체 분야 ({CRITERIA.length})
            </button>
            {DOMAINS.map((d) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={filters.domain === d.id}
                onClick={() => onChangeFilters({ domain: d.id })}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  filters.domain === d.id
                    ? 'bg-white text-[#1E3A5F] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {d.name} ({d.baseMaxPoints}점)
              </button>
            ))}
          </div>

          <div className="relative flex-1 lg:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChangeFilters({ search: e.target.value })}
              placeholder="코드(A-5-4), 항목명, 서류명, 파일명 검색..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
        </div>

        {/* Bottom Row: 5 Source Badges + Boolean Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">출처 필터:</span>
            <button
              type="button"
              onClick={() => onChangeFilters({ source: 'ALL' })}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                filters.source === 'ALL'
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              전체
            </button>
            {DOC_SOURCES.map((src) => {
              const style = SOURCE_BADGE_STYLES[src];
              const active = filters.source === src;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => onChangeFilters({ source: active ? 'ALL' : src })}
                  className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                    active
                      ? `${style.activeBg} ${style.activeText} border-transparent`
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {src}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeFilters({ onlyUnacquired: !filters.onlyUnacquired })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                filters.onlyUnacquired
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {filters.onlyUnacquired ? (
                <CheckSquare className="w-3.5 h-3.5" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              미확보 서류만
            </button>

            <button
              type="button"
              onClick={() => onChangeFilters({ onlyShared: !filters.onlyShared })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                filters.onlyShared
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              중복 연동만
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeFilters({ onlyDeductionActive: !filters.onlyDeductionActive })
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                filters.onlyDeductionActive
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              감점 발생만
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                초기화
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-600 px-1">
        <span>
          표시 중인 인증 항목{' '}
          <strong className="font-mono-num text-slate-900">{filteredCriteria.length}</strong> /{' '}
          <span className="font-mono-num">{CRITERIA.length}</span>개
        </span>
        <span className="hidden sm:inline text-slate-500">
          공통 서류는 어느 항목에서 체크·수정해도 모든 연동 항목에 즉시 반영됩니다
        </span>
      </div>

      {/* Category Groups */}
      {groupedByCategory.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            선택한 검색·필터 조건에 해당하는 항목이 없습니다.
          </p>
          <p className="text-xs text-slate-500">
            검색어를 지우거나 출처·감점 필터를 해제해 전체 고등학교 인증 항목을 확인하세요.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded hover:bg-[#162C49]"
          >
            전체 필터 초기화
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByCategory.map((group) => (
            <section
              key={group.categoryId}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              {/* Category Header */}
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">{group.categoryName}</h3>
                <span className="text-xs font-mono-num text-slate-600">
                  중분류 기본배점 {group.categoryMax}점 · {group.items.length}개 항목
                </span>
              </div>

              {/* Criteria Rows separated by hairline dividers */}
              <div className="divide-y divide-slate-200">
                {group.items.map((criterion) => {
                  const cState = state.criteria[criterion.id];
                  const score = getCriterionScore(criterion, state);
                  const fulfillment = cState?.fulfillment ?? criterion.defaultFulfillment;
                  const options = criterion.scoringType === 'ratio' ? RATIO_OPTIONS : YESNO_OPTIONS;
                  const isHighlighted = highlightedCriterionId === criterion.id;

                  // Filter displayed docs inside item when document filters are active
                  const visibleDocKeys = criterion.docKeys.filter((key) => {
                    const def = MASTER_DOC_MAP[key];
                    const dState = state.docs[key];
                    if (!def) return false;
                    if (filters.source !== 'ALL' && def.source !== filters.source) return false;
                    if (filters.onlyUnacquired && dState?.acquired) return false;
                    if (filters.onlyShared && (DOC_LINKED_CRITERIA[key]?.length ?? 0) < 2) {
                      return false;
                    }
                    return true;
                  });

                  const acquiredCount = criterion.docKeys.filter(
                    (k) => state.docs[k]?.acquired
                  ).length;

                  return (
                    <article
                      key={criterion.id}
                      id={`criterion-${criterion.id}`}
                      className={`p-4 sm:p-5 space-y-3.5 scroll-mt-24 transition-colors ${
                        isHighlighted ? 'bg-[#EEF3F8]/70 criterion-highlight' : ''
                      } ${score.isNa ? 'bg-slate-50/70' : ''}`}
                    >
                      {/* Criterion Top Header */}
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-num font-bold text-[#1E3A5F] text-sm">
                              {criterion.id}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="font-mono-num text-slate-600">
                              배점 {criterion.maxPoints}점
                            </span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="font-mono-num text-slate-600">
                              서류 {acquiredCount}/{criterion.docKeys.length} 확보
                            </span>
                            {criterion.isPriorityDeduction && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded whitespace-nowrap">
                                <ShieldAlert className="w-3 h-3" />
                                감점 우선 확인
                              </span>
                            )}
                            {criterion.isHighSchoolNaDefault && (
                              <span className="px-1.5 py-0.5 text-[11px] font-medium bg-slate-200 text-slate-700 rounded whitespace-nowrap">
                                고등학교 해당없음 검토
                              </span>
                            )}
                          </div>

                          <h4 className="text-base font-bold text-slate-900 leading-snug">
                            {criterion.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-slate-600">
                            {criterion.description}
                          </p>
                        </div>

                        {/* Live Score Readout */}
                        <div className="flex md:flex-col items-center md:items-end justify-between md:justify-start gap-1 shrink-0 pt-1 md:pt-0">
                          {score.isNa ? (
                            <span className="px-2.5 py-1 text-xs font-semibold bg-slate-200 text-slate-700 rounded whitespace-nowrap">
                              해당없음 (모수 제외)
                            </span>
                          ) : (
                            <div className="flex items-baseline gap-1 font-mono-num">
                              <span className="text-lg font-bold text-slate-900">
                                {score.earned.toFixed(1)}
                              </span>
                              <span className="text-xs text-slate-500">
                                / {criterion.maxPoints}점
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-xs font-mono-num">
                            {score.bonus > 0 && (
                              <span className="text-emerald-700 font-semibold">
                                가산 +{score.bonus}
                              </span>
                            )}
                            {score.deduction > 0 && (
                              <span className="text-red-700 font-semibold">
                                감점 -{score.deduction}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* High School Preset / Operational Memo */}
                      {criterion.presetMemo && (
                        <div className="flex items-start gap-2 px-3 py-2 text-xs text-slate-700 bg-[#F4F7FA] border border-[#D8E2EC] rounded">
                          <Info className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                          <span>{criterion.presetMemo}</span>
                        </div>
                      )}

                      {/* Simulator Controls: Fulfillment + Deductions + Bonuses */}
                      <div className="space-y-2.5 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-600 mr-1 whitespace-nowrap">
                            이행률 선택:
                          </span>
                          {options.map((opt) => {
                            const selected = fulfillment === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => onUpdateFulfillment(criterion.id, opt.value)}
                                className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                                  selected
                                    ? opt.value === 'na'
                                      ? 'bg-slate-700 text-white border-slate-700'
                                      : opt.value === '0' || opt.value === 'no'
                                      ? 'bg-red-700 text-white border-red-700'
                                      : 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {opt.shortLabel}{' '}
                                <span className={`font-mono-num text-[11px] ${selected ? 'opacity-85' : 'text-slate-400'}`}>
                                  ({opt.factorText})
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Deductions & Bonuses for this Criterion */}
                        {(criterion.deductionRules.length > 0 || criterion.bonusRules.length > 0) && (
                          <div className="flex flex-col gap-2 pt-1">
                            {criterion.deductionRules.map((rule) => {
                              const dState = cState?.deductions?.[rule.id] ?? {
                                active: false,
                                quantity: 1,
                              };
                              const qty = rule.allowQuantity ? Math.max(1, dState.quantity || 1) : 1;
                              const deducted = dState.active
                                ? Math.min(rule.maxPoints, Math.round(rule.unitPoints * qty * 10) / 10)
                                : 0;

                              return (
                                <div
                                  key={rule.id}
                                  className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded border text-xs ${
                                    dState.active
                                      ? 'bg-red-50 border-red-300 text-red-950'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onToggleDeduction(criterion.id, rule.id, !dState.active)
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border font-semibold whitespace-nowrap shrink-0 transition-colors ${
                                        dState.active
                                          ? 'bg-red-700 text-white border-red-700'
                                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                      }`}
                                    >
                                      <AlertTriangle className="w-3.5 h-3.5" />
                                      {dState.active ? `감점 적용 (-${deducted}점)` : '감점 토글'}
                                    </button>
                                    <span className="font-medium leading-snug">{rule.label}</span>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {dState.active && rule.allowQuantity ? (
                                      <div className="flex items-center gap-1.5">
                                        <label
                                          htmlFor={`qty-${rule.id}`}
                                          className="text-slate-600"
                                        >
                                          발생 수량
                                        </label>
                                        <input
                                          id={`qty-${rule.id}`}
                                          type="number"
                                          min={1}
                                          max={20}
                                          value={qty}
                                          onChange={(e) =>
                                            onChangeDeductionQty(
                                              criterion.id,
                                              rule.id,
                                              Math.max(1, parseInt(e.target.value, 10) || 1)
                                            )
                                          }
                                          className="w-14 px-1.5 py-1 text-right font-mono-num bg-white border border-red-300 rounded focus:outline-none focus:ring-2 focus:ring-red-500/30"
                                        />
                                        <span className="text-slate-600">
                                          {rule.unitLabel} (최대 -{rule.maxPoints}점)
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="font-mono-num text-[11px] text-slate-500">
                                        -{rule.unitPoints}점/{rule.unitLabel} · 최대 -{rule.maxPoints}점
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}

                            {criterion.bonusRules.map((rule) => {
                              const isActive = Boolean(cState?.bonuses?.[rule.id]);
                              return (
                                <div
                                  key={rule.id}
                                  className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded border text-xs ${
                                    isActive
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onToggleBonus(criterion.id, rule.id, !isActive)
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border font-semibold whitespace-nowrap shrink-0 transition-colors ${
                                        isActive
                                          ? 'bg-emerald-700 text-white border-emerald-700'
                                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                      }`}
                                    >
                                      <Award className="w-3.5 h-3.5" />
                                      {isActive ? `가산 적용 (+${rule.points}점)` : '가산점 토글'}
                                    </button>
                                    <span className="font-medium leading-snug">{rule.label}</span>
                                  </div>
                                  <span className="font-mono-num text-[11px] text-emerald-700 shrink-0">
                                    +{rule.points}점
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Required Documents Table (Flat hairline rows, no nested card clutter) */}
                      <div className="border-t border-slate-200 pt-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
                          <span>필수 제출서류 목록 ({visibleDocKeys.length}건 표시)</span>
                          <span className="font-normal text-[11px] text-slate-500">
                            공통 서류 배지 클릭 시 연동 항목 확인 및 일괄 편집
                          </span>
                        </div>

                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden">
                          {visibleDocKeys.map((docKey) => {
                            const def = MASTER_DOC_MAP[docKey];
                            const dState = state.docs[docKey];
                            if (!def) return null;

                            const linkedCriteria = DOC_LINKED_CRITERIA[docKey] ?? [];
                            const isShared = linkedCriteria.length >= 2;
                            const sourceStyle = SOURCE_BADGE_STYLES[def.source];

                            return (
                              <div
                                key={docKey}
                                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3 py-2.5 text-xs transition-colors ${
                                  dState?.acquired ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50/70'
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateDoc(docKey, { acquired: !dState?.acquired })
                                    }
                                    aria-label={`${def.title} 확보 체크`}
                                    className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                      dState?.acquired
                                        ? 'bg-emerald-700 border-emerald-700 text-white'
                                        : 'bg-white border-slate-300 text-transparent hover:border-[#1E3A5F]'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>

                                  <div className="space-y-1 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span
                                        className={`px-1.5 py-0.5 text-[11px] font-medium border rounded whitespace-nowrap ${sourceStyle.bg} ${sourceStyle.text} ${sourceStyle.border}`}
                                      >
                                        {def.source}
                                      </span>

                                      {isShared && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenDocModal(docKey)}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-semibold bg-[#EEF3F8] text-[#1E3A5F] border border-[#CBD8E6] rounded hover:bg-[#E1EBF4] transition-colors whitespace-nowrap"
                                        >
                                          <Link2 className="w-3 h-3" />
                                          연동 항목 {linkedCriteria.length}곳
                                        </button>
                                      )}

                                      {def.kind === '공통 현장사진' && (
                                        <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-800 font-medium">
                                          <Camera className="w-3 h-3" />
                                          공통 공간 사진
                                        </span>
                                      )}
                                      {def.kind === '개별 현장사진' && (
                                        <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500">
                                          <Camera className="w-3 h-3" />
                                          항목별 개별 사진
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`font-medium text-[13px] ${
                                          dState?.acquired ? 'text-emerald-950' : 'text-slate-900'
                                        }`}
                                      >
                                        {def.title}
                                      </span>
                                      {dState?.attachmentUrl && (
                                        <span className="inline-flex items-center gap-0.5 text-[11px] text-[#1E3A5F] font-medium">
                                          <Paperclip className="w-3 h-3" />
                                          파일 첨부됨
                                        </span>
                                      )}
                                    </div>

                                    {(dState?.fileName || dState?.sourceNote || dState?.memo) && (
                                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                        {dState.fileName && <span>파일: {dState.fileName}</span>}
                                        {dState.sourceNote && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span>확보처: {dState.sourceNote}</span>
                                          </>
                                        )}
                                        {dState.memo && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span>메모: {dState.memo}</span>
                                          </>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-2 shrink-0 pl-7 sm:pl-0">
                                  <span
                                    className={`text-[11px] font-semibold whitespace-nowrap ${
                                      dState?.acquired ? 'text-emerald-700' : 'text-slate-400'
                                    }`}
                                  >
                                    {dState?.acquired ? '확보 완료' : '미확보'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onOpenDocModal(docKey)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-colors whitespace-nowrap"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    메모·첨부
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Criterion Memo Row */}
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`crit-memo-${criterion.id}`}
                          className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0"
                        >
                          항목 비고:
                        </label>
                        <input
                          id={`crit-memo-${criterion.id}`}
                          type="text"
                          value={cState?.memo || ''}
                          onChange={(e) => onUpdateCriterionMemo(criterion.id, e.target.value)}
                          placeholder="현장 확인 사항, 보완 일정, 교육청 협의 내용 등 기록..."
                          className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
