import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileJson,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { AppPersistedState, OverallScoreSummary } from '../types/certification';
import { generateCsvContent, parseBackupJson, triggerFileDownload } from '../utils/exportUtils';

interface ExportModalProps {
  open: boolean;
  state: AppPersistedState;
  summary: OverallScoreSummary;
  onClose: () => void;
  onRestoreState: (next: AppPersistedState) => void;
  onResetDefaults: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  state,
  summary,
  onClose,
  onRestoreState,
  onResetDefaults,
}) => {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const dateStamp = new Date().toISOString().slice(0, 10);
  const safeSchool = (state.schoolMeta.schoolName || '신설고등학교').replace(/[\\/:*?"<>|]/g, '_');

  const handleDownloadCsv = () => {
    const csv = generateCsvContent(state, summary);
    triggerFileDownload(
      csv,
      `${safeSchool}_교육시설안전인증_서류및점수_${dateStamp}.csv`,
      'text/csv;charset=utf-8;'
    );
    setFeedback({
      tone: 'success',
      text: 'CSV 파일(엑셀 호환 UTF-8)이 다운로드되었습니다.',
    });
  };

  const handleDownloadJson = () => {
    // Strip transient blob: URLs before JSON export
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
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `${safeSchool}_안전인증_백업_${dateStamp}.json`,
      'application/json;charset=utf-8;'
    );
    setFeedback({
      tone: 'success',
      text: 'JSON 백업 파일이 저장되었습니다. 다른 PC에서 그대로 복원할 수 있습니다.',
    });
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseBackupJson(text);
      if (!parsed) {
        setFeedback({
          tone: 'error',
          text: '유효한 백업 JSON 파일이 아닙니다. 이 앱에서 내보낸 JSON 파일을 선택하세요.',
        });
        return;
      }
      onRestoreState(parsed);
      setFeedback({
        tone: 'success',
        text: '백업 데이터가 정상적으로 복원되었습니다.',
      });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handlePrint = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-slate-50 border-b border-slate-200">
          <h3 id="export-modal-title" className="text-base font-bold text-slate-900">
            보고서 인쇄 · 내보내기 · 백업 관리
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 text-slate-500 hover:text-slate-900 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {feedback && (
            <div
              className={`px-3 py-2 text-xs font-medium rounded border ${
                feedback.tone === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Export Actions */}
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">인쇄용 보고서 (A4 공문서 양식)</div>
                <p className="text-xs text-slate-500">
                  분야별 시뮬레이션 점수, 감점 목록, 전체 서류 확보 현황을 A4 인쇄/PDF로 출력
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded hover:bg-[#162C49] whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                인쇄 / PDF
              </button>
            </div>

            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">CSV 엑셀 다운로드</div>
                <p className="text-xs text-slate-500">
                  서류 확보 여부·파일명·확보처·메모 및 항목별 시뮬레이션 점수 포함
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                CSV 저장
              </button>
            </div>

            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">JSON 데이터 백업 / 복원</div>
                <p className="text-xs text-slate-500">
                  담당자 인수인계 또는 타 PC 이동을 위한 전체 입력 데이터 백업·복원
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  백업
                </button>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] border border-[#CBD8E6] rounded hover:bg-[#E1EBF4] whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  복원
                </button>
              </div>
            </div>
          </div>

          {/* Reset Section */}
          <div className="pt-2 border-t border-slate-200">
            {!confirmReset ? (
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <FileJson className="w-3.5 h-3.5" />
                  모든 입력값은 브라우저(localStorage)에 자동 저장됩니다.
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  기본값 초기화
                </button>
              </div>
            ) : (
              <div className="p-3 bg-red-50 border border-red-200 rounded flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  모든 체크·메모·시뮬레이션 값을 고등학교 기본 프리셋으로 초기화할까요?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      setConfirmReset(false);
                      setFeedback({
                        tone: 'success',
                        text: '고등학교 기본 프리셋으로 초기화되었습니다.',
                      });
                    }}
                    className="px-2.5 py-1 bg-red-700 text-white font-semibold rounded hover:bg-red-800"
                  >
                    초기화 실행
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
