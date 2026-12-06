import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { UserStudyState } from '../types/study';
import {
  exportStudyStateJson,
  importStudyStateJson,
  resetStudyState,
  saveGeminiApiKey,
} from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  geminiApiKey: string;
  onClose: () => void;
  onChangeApiKey: (key: string) => void;
  onReplaceStudyState: (nextState: UserStudyState) => void;
}

export function SettingsModal({
  isOpen,
  geminiApiKey,
  onClose,
  onChangeApiKey,
  onReplaceStudyState,
}: SettingsModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState(geminiApiKey);
  const [showKey, setShowKey] = useState(false);
  const [keySavedBanner, setKeySavedBanner] = useState(false);
  const [importText, setImportText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKeyInput(geminiApiKey);
      setStatusMessage(null);
      setConfirmReset(false);
      setKeySavedBanner(false);
    }
  }, [isOpen, geminiApiKey]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSaveApiKey = () => {
    const trimmed = apiKeyInput.trim();
    saveGeminiApiKey(trimmed);
    onChangeApiKey(trimmed);
    setKeySavedBanner(true);
    setStatusMessage({
      type: 'success',
      text: trimmed
        ? 'บันทึก Gemini API Key ใน localStorage ของเบราว์เซอร์แล้ว'
        : 'ลบ Gemini API Key ออกจากเบราว์เซอร์แล้ว',
    });
  };

  const handleDownloadBackup = () => {
    const json = exportStudyStateJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rpca82-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: 'ดาวน์โหลดไฟล์สำรองความคืบหน้า JSON เรียบร้อย',
    });
  };

  const handleCopyJson = async () => {
    const json = exportStudyStateJson();
    try {
      await navigator.clipboard.writeText(json);
      setStatusMessage({
        type: 'success',
        text: 'คัดลอก JSON ความคืบหน้าไปยังคลิปบอร์ดแล้ว',
      });
    } catch {
      setImportText(json);
      setStatusMessage({
        type: 'success',
        text: 'แสดง JSON ในช่องด้านล่างเพื่อให้คัดลอกได้ทันที',
      });
    }
  };

  const handleImportJsonString = (raw: string) => {
    try {
      const next = importStudyStateJson(raw);
      onReplaceStudyState(next);
      setImportText('');
      setStatusMessage({
        type: 'success',
        text: 'นำเข้าข้อมูลความคืบหน้าสำเร็จ และบันทึกเรียบร้อย',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatusMessage({
        type: 'error',
        text: `นำเข้าไม่สำเร็จ: ${message}`,
      });
    }
  };

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportJsonString(reader.result);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleResetAll = () => {
    const fresh = resetStudyState();
    onReplaceStudyState(fresh);
    setConfirmReset(false);
    setStatusMessage({
      type: 'success',
      text: 'รีเซ็ตความคืบหน้าการเรียนทั้งหมดเรียบร้อยแล้ว',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งค่าและสำรองข้อมูล"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ตั้งค่า & สำรองข้อมูลการเรียน
            </h2>
            <p className="text-xs text-slate-500">
              ข้อมูลทั้งหมดจัดเก็บแบบ Local-First ในเบราว์เซอร์ของคุณ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="ปิดหน้าต่างตั้งค่า"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {statusMessage && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Gemini API Key Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Gemini API Key (สำหรับตรวจคำตอบเชิงลึกด้วย AI)
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              ไม่บังคับต้องใส่ — ระบบตรวจแบบ Offline Rubric ใช้งานได้ครบทุกฟังก์ชัน
              หากใส่ API Key ของคุณเอง คีย์จะถูกเก็บไว้เฉพาะใน{' '}
              <code className="px-1 py-0.5 bg-slate-100 rounded text-[11px]">
                localStorage
              </code>{' '}
              ของเครื่องคุณเท่านั้น และส่งตรงไปยัง Google Gemini API
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => {
                    setApiKeyInput(e.target.value);
                    setKeySavedBanner(false);
                  }}
                  placeholder="AIza..."
                  className="w-full pr-10 pl-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showKey ? 'ซ่อน API Key' : 'แสดง API Key'}
                >
                  {showKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {keySavedBanner ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : null}
                <span>บันทึกคีย์</span>
              </button>
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Export / Import Section */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              สำรองและย้ายข้อมูลความคืบหน้า (JSON)
            </h3>
            <p className="text-xs text-slate-600">
              ครอบคลุมตัวบทที่จำได้แล้ว รายการปักดาว โน้ตย่อ ไฮไลต์ส่วนตัว สถิติ
              Flashcard SM-2 และคะแนนทำโจทย์
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>ส่งออกไฟล์ JSON</span>
              </button>

              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>คัดลอก JSON</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium transition-colors cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>นำเข้าจากไฟล์ .json</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2 pt-1">
              <textarea
                rows={3}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="หรือวาง JSON ความคืบหน้าที่นี่เพื่อนำเข้า..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {importText.trim() && (
                <button
                  type="button"
                  onClick={() => handleImportJsonString(importText)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                >
                  นำเข้าข้อมูลจากข้อความ JSON
                </button>
              )}
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Reset Section */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>ล้างข้อมูลความคืบหน้า</span>
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>รีเซ็ตข้อมูลการเรียนทั้งหมด</span>
              </button>
            ) : (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5">
                <p className="text-xs font-medium text-rose-900">
                  ยืนยันการลบสถิติความคืบหน้า โน้ต และ Flashcard SM-2 ทั้งหมด?
                  (API Key จะไม่ถูกลบ)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    ยืนยันการรีเซ็ต
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
