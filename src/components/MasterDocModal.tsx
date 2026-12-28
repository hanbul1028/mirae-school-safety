import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DOC_LINKED_CRITERIA, MASTER_DOC_MAP } from '../data/highSchoolData';
import { DocUserState } from '../types/certification';
import { SOURCE_BADGE_STYLES } from '../utils/sourceStyles';

interface MasterDocModalProps {
  docKey: string | null;
  docState: DocUserState | null;
  onClose: () => void;
  onUpdateDoc: (docKey: string, patch: Partial<DocUserState>) => void;
  onJumpToCriterion: (criterionId: string) => void;
}

export const MasterDocModal: React.FC<MasterDocModalProps> = ({
  docKey,
  docState,
  onClose,
  onUpdateDoc,
  onJumpToCriterion,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  if (!docKey || !docState) return null;
  const def = MASTER_DOC_MAP[docKey];
  if (!def) return null;

  const linkedCriteria = DOC_LINKED_CRITERIA[docKey] ?? [];
  const sourceStyle = SOURCE_BADGE_STYLES[def.source];
  const isImagePreview =
    docState.attachmentUrl &&
    (docState.attachmentType.startsWith('image/') ||
      /\.(png|jpe?g|gif|webp|svg)$/i.test(docState.attachmentName || docState.attachmentUrl));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadNotice(null);
    const maxInlineBytes = 400 * 1024; // Keep localStorage safe (~400KB)

    if (file.size <= maxInlineBytes && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        onUpdateDoc(docKey, {
          acquired: true,
          fileName: docState.fileName || file.name,
          attachmentName: file.name,
          attachmentType: file.type,
          attachmentUrl: result,
        });
        setUploadNotice('이미지가 첨부되어 자동 저장 및 모든 연동 항목에 반영되었습니다.');
      };
      reader.readAsDataURL(file);
    } else {
      const objectUrl = URL.createObjectURL(file);
      onUpdateDoc(docKey, {
        acquired: true,
        fileName: docState.fileName || file.name,
        attachmentName: file.name,
        attachmentType: file.type || 'application/octet-stream',
        attachmentUrl: objectUrl,
      });
      setUploadNotice(
        file.size > maxInlineBytes
          ? '파일명과 현재 세션 미리보기가 등록되었습니다. (대용량 파일은 브라우저 새로고침 시 파일명/메모만 유지됩니다)'
          : '첨부파일이 현재 세션 미리보기로 등록되었으며 모든 연동 항목에 반영되었습니다.'
      );
    }

    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="master-doc-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`px-1.5 py-0.5 font-medium border rounded ${sourceStyle.bg} ${sourceStyle.text} ${sourceStyle.border}`}
              >
                {def.source}
              </span>
              <span className="text-slate-500">{def.kind}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono-num text-slate-500">docKey: {def.docKey}</span>
            </div>
            <h3 id="master-doc-modal-title" className="text-base font-bold text-slate-900">
              {def.title}
            </h3>
            <p className="text-xs text-slate-600">{def.description}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded transition-colors shrink-0"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Sync Status & Linked Criteria */}
          <div className="p-3.5 bg-[#F4F7FA] border border-[#D8E2EC] rounded-md space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F]">
                <Link2 className="w-4 h-4" />
                {linkedCriteria.length >= 2
                  ? `중복 서류 자동 연동 (${linkedCriteria.length}개 인증 항목 동시 반영)`
                  : '단일 인증 항목 연동 서류'}
              </div>
              <button
                type="button"
                onClick={() => onUpdateDoc(docKey, { acquired: !docState.acquired })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap ${
                  docState.acquired
                    ? 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                {docState.acquired ? '확보 완료 (전체 연동됨)' : '확보 완료로 체크'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {linkedCriteria.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToCriterion(c.id);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-white border border-slate-300 rounded hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-colors"
                >
                  <span className="font-mono-num font-semibold">{c.id}</span>
                  <span className="max-w-[180px] truncate text-slate-600">{c.title}</span>
                  <ArrowUpRight className="w-3 h-3 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Procurement Tip */}
          <div className="text-xs text-slate-600 bg-slate-50 px-3.5 py-2.5 rounded border border-slate-200">
            <span className="font-semibold text-slate-800">실무 확보 팁: </span>
            {def.procurementTip}
          </div>

          {/* Editable Metadata Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="doc-filename" className="block text-xs font-semibold text-slate-700 mb-1">
                확보 파일명 / 문서철 명칭
              </label>
              <input
                id="doc-filename"
                type="text"
                value={docState.fileName}
                onChange={(e) => onUpdateDoc(docKey, { fileName: e.target.value })}
                placeholder="예: 01_준공배치도_최종.pdf"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>

            <div>
              <label htmlFor="doc-source-note" className="block text-xs font-semibold text-slate-700 mb-1">
                확보처 / 담당자
              </label>
              <input
                id="doc-source-note"
                type="text"
                value={docState.sourceNote}
                onChange={(e) => onUpdateDoc(docKey, { sourceNote: e.target.value })}
                placeholder="예: 시공사 공무팀, 교육청 시설과, 행정실"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="doc-memo" className="block text-xs font-semibold text-slate-700 mb-1">
              검토 메모 / 보완사항
            </label>
            <textarea
              id="doc-memo"
              rows={2}
              value={docState.memo}
              onChange={(e) => onUpdateDoc(docKey, { memo: e.target.value })}
              placeholder="수령 예정일, 누락 도면 여부, 현장실사 비치 위치 등 기록"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          {/* Attachment / URL Preview */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Paperclip className="w-3.5 h-3.5" />
                첨부파일(미리보기) 또는 공유문서 URL
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.hwp,.hwpx,.xlsx,.xls,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  파일 선택
                </button>
                {docState.attachmentUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDoc(docKey, {
                        attachmentUrl: '',
                        attachmentName: '',
                        attachmentType: '',
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    첨부 삭제
                  </button>
                )}
              </div>
            </div>

            <input
              type="url"
              aria-label="공유 문서 링크 URL"
              value={docState.attachmentUrl.startsWith('data:') || docState.attachmentUrl.startsWith('blob:') ? '' : docState.attachmentUrl}
              onChange={(e) =>
                onUpdateDoc(docKey, {
                  attachmentUrl: e.target.value,
                  attachmentName: e.target.value ? '외부 링크 문서' : '',
                  attachmentType: 'url',
                })
              }
              placeholder="내부 업무포털·클라우드 문서 URL 직접 입력 (https://...)"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />

            {uploadNotice && (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
                {uploadNotice}
              </p>
            )}

            {docState.attachmentUrl && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 truncate">
                    {isImagePreview ? (
                      <ImageIcon className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    {docState.attachmentName || docState.fileName || '첨부 자료'}
                  </span>
                  {(docState.attachmentUrl.startsWith('http://') ||
                    docState.attachmentUrl.startsWith('https://') ||
                    docState.attachmentUrl.startsWith('blob:')) && (
                    <a
                      href={docState.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#1E3A5F] font-medium hover:underline shrink-0"
                    >
                      새 탭으로 보기 <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {isImagePreview && (
                  <img
                    src={docState.attachmentUrl}
                    alt={docState.attachmentName || def.title}
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-auto rounded border border-slate-200 object-contain bg-white"
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded hover:bg-[#162C49] transition-colors"
          >
            저장 완료 (자동동기화)
          </button>
        </div>
      </div>
    </div>
  );
};
