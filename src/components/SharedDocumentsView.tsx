import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckSquare,
  Edit3,
  Link2,
  Paperclip,
  Search,
  Square,
} from 'lucide-react';
import { DOC_LINKED_CRITERIA, DOC_SOURCES, MASTER_DOCS } from '../data/highSchoolData';
import { AppPersistedState, DocSource, DocUserState } from '../types/certification';
import { SOURCE_BADGE_STYLES } from '../utils/sourceStyles';

interface SharedDocumentsViewProps {
  state: AppPersistedState;
  onUpdateDoc: (docKey: string, patch: Partial<DocUserState>) => void;
  onOpenDocModal: (docKey: string) => void;
  onJumpToCriterion: (criterionId: string) => void;
}

export const SharedDocumentsView: React.FC<SharedDocumentsViewProps> = ({
  state,
  onUpdateDoc,
  onOpenDocModal,
  onJumpToCriterion,
}) => {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<DocSource | 'ALL'>('ALL');
  const [onlyUnacquired, setOnlyUnacquired] = useState(false);
  const [expandedLinkKey, setExpandedLinkKey] = useState<string | null>(null);

  const sharedDocs = useMemo(() => {
    return MASTER_DOCS.filter((doc) => (DOC_LINKED_CRITERIA[doc.docKey]?.length ?? 0) >= 2).sort(
      (a, b) =>
        (DOC_LINKED_CRITERIA[b.docKey]?.length ?? 0) -
        (DOC_LINKED_CRITERIA[a.docKey]?.length ?? 0)
    );
  }, []);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sharedDocs.filter((doc) => {
      const docState = state.docs[doc.docKey];
      if (sourceFilter !== 'ALL' && doc.source !== sourceFilter) return false;
      if (onlyUnacquired && docState?.acquired) return false;
      if (!q) return true;
      const linked = DOC_LINKED_CRITERIA[doc.docKey] ?? [];
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.docKey.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        (docState?.fileName || '').toLowerCase().includes(q) ||
        (docState?.sourceNote || '').toLowerCase().includes(q) ||
        linked.some((c) => c.id.toLowerCase().includes(q) || c.title.toLowerCase().includes(q))
      );
    });
  }, [sharedDocs, search, sourceFilter, onlyUnacquired, state.docs]);

  const acquiredSharedCount = sharedDocs.filter((d) => state.docs[d.docKey]?.acquired).length;
  const totalAutoRefSlots = sharedDocs.reduce(
    (sum, d) => sum + (DOC_LINKED_CRITERIA[d.docKey]?.length ?? 0),
    0
  );
  const acquiredAutoRefSlots = sharedDocs.reduce(
    (sum, d) =>
      sum + (state.docs[d.docKey]?.acquired ? DOC_LINKED_CRITERIA[d.docKey]?.length ?? 0 : 0),
    0
  );

  return (
    <div className="space-y-4">
      {/* Banner Info */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              공통 서류 일괄 등록함 (One-Source, Multi-Use)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              여러 인증 항목에 중복 제출되는 핵심 도면·확인서·공통 현장사진 {sharedDocs.length}종을 한 번에 등록합니다.
              여기서 체크하거나 파일명·메모를 입력하면 연결된 총 {totalAutoRefSlots}개 인증 항목에 즉시 자동 동기화됩니다.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0 text-xs sm:text-sm font-mono-num">
            <div className="text-right">
              <div className="text-slate-500 text-xs">공통 서류 확보</div>
              <div className="text-lg font-bold text-[#1E3A5F]">
                {acquiredSharedCount} / {sharedDocs.length}종
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
            <div className="text-right">
              <div className="text-slate-500 text-xs">연동 항목 반영</div>
              <div className="text-lg font-bold text-emerald-700">
                {acquiredAutoRefSlots} / {totalAutoRefSlots}건
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="공통 서류명, docKey, 연동 항목코드(예: C-1-1, A-2-3) 검색..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSourceFilter('ALL')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                sourceFilter === 'ALL'
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              전체 출처
            </button>
            {DOC_SOURCES.map((src) => {
              const style = SOURCE_BADGE_STYLES[src];
              const isActive = sourceFilter === src;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(isActive ? 'ALL' : src)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                    isActive
                      ? `${style.activeBg} ${style.activeText} border-transparent`
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {src}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyUnacquired((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              onlyUnacquired
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {onlyUnacquired ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            미확보만 보기
          </button>
        </div>
      </div>

      {/* Master Shared Documents List */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 overflow-hidden">
        {filteredDocs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">조건에 해당하는 공통 서류가 없습니다.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSourceFilter('ALL');
                setOnlyUnacquired(false);
              }}
              className="px-3 py-1.5 text-xs font-medium text-[#1E3A5F] border border-[#1E3A5F] rounded hover:bg-[#EEF3F8]"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const docState = state.docs[doc.docKey];
            const linked = DOC_LINKED_CRITERIA[doc.docKey] ?? [];
            const sourceStyle = SOURCE_BADGE_STYLES[doc.source];
            const isLinksOpen = expandedLinkKey === doc.docKey;

            return (
              <div
                key={doc.docKey}
                className={`p-4 transition-colors ${
                  docState?.acquired ? 'bg-emerald-50/35' : 'bg-white'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start gap-3.5">
                  {/* Left: Checkbox & Doc Title */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onUpdateDoc(doc.docKey, { acquired: !docState?.acquired })}
                      aria-label={`${doc.title} 확보 여부 전환`}
                      className={`mt-0.5 w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        docState?.acquired
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-slate-300 text-transparent hover:border-[#1E3A5F]'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-1.5 py-0.5 text-[11px] font-medium border rounded whitespace-nowrap ${sourceStyle.bg} ${sourceStyle.text} ${sourceStyle.border}`}
                        >
                          {doc.source}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLinkKey(isLinksOpen ? null : doc.docKey)
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#EEF3F8] text-[#1E3A5F] border border-[#CBD8E6] rounded hover:bg-[#E1EBF4] transition-colors whitespace-nowrap"
                        >
                          <Link2 className="w-3 h-3" />
                          연동 항목 {linked.length}곳
                        </button>
                        <span className="text-[11px] text-slate-500">
                          {doc.kind} · <span className="font-mono-num">{doc.docKey}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm font-semibold ${
                            docState?.acquired ? 'text-emerald-950' : 'text-slate-900'
                          }`}
                        >
                          {doc.title}
                        </h3>
                        {docState?.attachmentUrl && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A5F]">
                            <Paperclip className="w-3 h-3" />
                            첨부됨
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600">{doc.description}</p>

                      {/* Linked criteria inline preview */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {linked.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onJumpToCriterion(c.id)}
                            title={`${c.id} ${c.title}`}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-mono-num bg-slate-100 text-slate-700 border border-slate-200 rounded hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-colors"
                          >
                            {c.id}
                          </button>
                        ))}
                      </div>

                      {isLinksOpen && (
                        <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                          <div className="text-xs font-semibold text-slate-700">
                            자동 동기화 대상 인증 항목 ({linked.length}곳)
                          </div>
                          <ul className="space-y-1">
                            {linked.map((c) => (
                              <li
                                key={c.id}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="text-slate-700 truncate">
                                  <span className="font-mono-num font-semibold text-[#1E3A5F] mr-1.5">
                                    {c.id}
                                  </span>
                                  {c.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onJumpToCriterion(c.id)}
                                  className="inline-flex items-center gap-0.5 text-[#1E3A5F] font-medium hover:underline shrink-0"
                                >
                                  이동 <ArrowUpRight className="w-3 h-3" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Quick inline inputs + Detail Modal button */}
                  <div className="lg:w-[400px] shrink-0 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label={`${doc.title} 파일명`}
                      value={docState?.fileName || ''}
                      onChange={(e) => onUpdateDoc(doc.docKey, { fileName: e.target.value })}
                      placeholder="파일명 (예: 배치도_최종.pdf)"
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                    />
                    <input
                      type="text"
                      aria-label={`${doc.title} 확보처`}
                      value={docState?.sourceNote || ''}
                      onChange={(e) => onUpdateDoc(doc.docKey, { sourceNote: e.target.value })}
                      placeholder="확보처 (예: 시공사 공무팀)"
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                    />
                    <input
                      type="text"
                      aria-label={`${doc.title} 메모`}
                      value={docState?.memo || ''}
                      onChange={(e) => onUpdateDoc(doc.docKey, { memo: e.target.value })}
                      placeholder="메모 / 비고"
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenDocModal(doc.docKey)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] border border-[#CBD8E6] rounded hover:bg-[#E1EBF4] transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      파일 첨부·상세
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
