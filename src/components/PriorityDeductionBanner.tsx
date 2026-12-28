import React, { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { PRIORITY_DEDUCTION_RULES } from '../data/highSchoolData';
import { AppPersistedState } from '../types/certification';

interface PriorityDeductionBannerProps {
  state: AppPersistedState;
  onToggleDeduction: (criterionId: string, ruleId: string, active: boolean) => void;
  onChangeDeductionQty: (criterionId: string, ruleId: string, quantity: number) => void;
  onJumpToCriterion: (criterionId: string) => void;
}

export const PriorityDeductionBanner: React.FC<PriorityDeductionBannerProps> = ({
  state,
  onToggleDeduction,
  onChangeDeductionQty,
  onJumpToCriterion,
}) => {
  const [expanded, setExpanded] = useState(true);

  const activeCount = PRIORITY_DEDUCTION_RULES.filter(
    ({ rule, criterion }) => state.criteria[criterion.id]?.deductions?.[rule.id]?.active
  ).length;

  const totalPriorityDeduction = PRIORITY_DEDUCTION_RULES.reduce((acc, { rule, criterion }) => {
    const dState = state.criteria[criterion.id]?.deductions?.[rule.id];
    if (!dState?.active) return acc;
    const qty = rule.allowQuantity ? Math.max(1, dState.quantity || 1) : 1;
    return acc + Math.min(rule.maxPoints, rule.unitPoints * qty);
  }, 0);

  return (
    <section
      aria-label="감점 우선 확인 고정 패널"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#FFFBEB] border-b border-amber-200/80">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded bg-amber-700 text-white whitespace-nowrap shrink-0">
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            감점 우선 확인
          </span>
          <h2 className="text-sm font-semibold text-slate-900">
            고등학교 개교 전·후 중점 감점 6대 항목
          </h2>
          <span className="text-xs text-slate-600 hidden sm:inline">
            현장실사 빈출 감점 요인을 상단에서 바로 점검·시뮬레이션합니다
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-xs font-medium tabular-nums">
            {activeCount > 0 ? (
              <span className="text-red-700 font-semibold">
                감점 발생 {activeCount}건 · -{Math.round(totalPriorityDeduction * 10) / 10}점
              </span>
            ) : (
              <span className="text-emerald-700 font-medium">
                우선 감점 6항목 이상없음 (0점)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            aria-expanded={expanded}
          >
            {expanded ? (
              <>
                접기 <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                펼치기 <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-200">
          {PRIORITY_DEDUCTION_RULES.map(({ rule, criterion }) => {
            const dState = state.criteria[criterion.id]?.deductions?.[rule.id] ?? {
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
                className={`p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                  dState.active ? 'bg-red-50/70' : 'bg-white'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-mono-num font-semibold text-[#1E3A5F]">
                        {criterion.id}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500">{rule.priorityCheckTiming}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToCriterion(criterion.id)}
                      className="inline-flex items-center gap-0.5 text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
                    >
                      항목 보기
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[13px] font-semibold text-slate-900 leading-snug">
                    {rule.label}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {rule.detail}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onToggleDeduction(criterion.id, rule.id, !dState.active)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                      dState.active
                        ? 'bg-red-700 text-white border-red-700 hover:bg-red-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {dState.active ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        감점 발생 (-{deducted}점)
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        이상없음
                      </>
                    )}
                  </button>

                  {dState.active && rule.allowQuantity ? (
                    <div className="flex items-center gap-1.5 text-xs text-slate-700">
                      <label htmlFor={`prio-qty-${rule.id}`} className="text-slate-500">
                        수량
                      </label>
                      <input
                        id={`prio-qty-${rule.id}`}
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
                        className="w-12 px-1.5 py-1 text-right font-mono-num text-xs bg-white border border-red-300 rounded focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                      <span className="text-slate-500">
                        {rule.unitLabel} (최대 -{rule.maxPoints})
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] font-mono-num text-slate-500 whitespace-nowrap">
                      -{rule.unitPoints}점/{rule.unitLabel} · 최대 -{rule.maxPoints}점
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
