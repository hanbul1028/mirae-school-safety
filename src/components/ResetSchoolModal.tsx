import React from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';

interface ResetSchoolModalProps {
  open: boolean;
  schoolName: string;
  schoolCode: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ResetSchoolModal: React.FC<ResetSchoolModalProps> = ({
  open,
  schoolName,
  schoolCode,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-school-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-red-50/70 border-b border-red-200">
          <div className="flex items-center gap-2 text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h3 id="reset-school-modal-title" className="text-sm font-bold">
              이 학교 데이터 초기화 확인
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="p-1 text-slate-500 hover:text-slate-900 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            현재 접속 중인{' '}
            <strong className="text-slate-900">
              {schoolName} (<span className="font-mono-num">{schoolCode}</span>)
            </strong>{' '}
            공간의 서류 확보 체크, 파일명·메모, 이행률 및 가·감점 시뮬레이션 입력값을 모두 고등학교 기본값으로 초기화합니다.
          </p>
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded px-3 py-2">
            다른 학교 접속 코드에 저장된 데이터는 영향을 받지 않습니다. 초기화 전 필요하다면 상단의 [백업 내보내기]로 JSON 파일을 저장해 두세요.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-red-700 rounded hover:bg-red-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            이 학교만 초기화
          </button>
        </div>
      </div>
    </div>
  );
};
