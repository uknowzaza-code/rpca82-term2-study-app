import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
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
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onClose: () => void;
  onChangeApiKey: (key: string) => void;
  onReplaceStudyState: (nextState: UserStudyState) => void;
}

export function SettingsModal({
  isOpen,
  geminiApiKey,
  theme,
  onChangeTheme,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งค่าและสำรองข้อมูล"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[var(--bg-card)] rounded-[var(--r-card)] shadow-[var(--shadow-modal)] border border-[var(--border-medium)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[var(--bg-card)] px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              ตั้งค่า & สำรองข้อมูลการเรียน
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              ข้อมูลทั้งหมดจัดเก็บแบบ Local-First ในเบราว์เซอร์ของคุณ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[var(--r-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label="ปิดหน้าต่างตั้งค่า"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {statusMessage && (
            <div
              className={`p-3 rounded-[var(--r-tile)] text-xs font-medium border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25'
                  : 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Theme Appearance Section (Light / Dark Mode) */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              โหมดสีหน้าจอ (Light / Dark Mode)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              เลือกโหมดกระดาษถนอมสายตาสำหรับกลางวัน หรือโหมดมืดสำหรับอ่านทบทวนตอนกลางคืน
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                aria-pressed={theme === 'light'}
                className={`p-3 rounded-[var(--r-tile)] border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[var(--signal-subtle)] border-[var(--signal-primary)] text-[var(--signal-text)] font-semibold'
                    : 'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0 text-[var(--accent-brass)]" />
                <div>
                  <div className="text-xs font-bold">โหมดสว่าง</div>
                  <div className="text-[11px] opacity-80">Warm Editorial Paper</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`p-3 rounded-[var(--r-tile)] border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[var(--signal-subtle)] border-[var(--signal-primary)] text-[var(--signal-text)] font-semibold'
                    : 'bg-[var(--bg-tray)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="w-4 h-4 shrink-0 text-[var(--signal-primary)]" />
                <div>
                  <div className="text-xs font-bold">โหมดมืด (Dark)</div>
                  <div className="text-[11px] opacity-80">Night Reading Room</div>
                </div>
              </button>
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Gemini API Key Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[var(--signal-primary)]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Gemini API Key (สำหรับตรวจคำตอบเชิงลึกด้วย AI)
              </h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              ไม่บังคับต้องใส่ : ระบบตรวจแบบ Offline Rubric ใช้งานได้ครบทุกฟังก์ชัน
              หากใส่ API Key ของคุณเอง คีย์จะถูกเก็บไว้เฉพาะใน{' '}
              <code className="px-1.5 py-0.5 bg-[var(--bg-tray)] rounded-[var(--r-sm)] text-[11px] font-mono">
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
                  className="w-full pr-10 pl-3 py-2 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-medium transition-colors cursor-pointer"
              >
                {keySavedBanner ? (
                  <Check className="w-4 h-4 text-emerald-300" />
                ) : null}
                <span>บันทึกคีย์</span>
              </button>
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Export / Import Section */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              สำรองและย้ายข้อมูลความคืบหน้า (JSON)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              ครอบคลุมตัวบทที่จำได้แล้ว รายการปักดาว โน้ตย่อ ไฮไลต์ส่วนตัว สถิติ
              Flashcard SM-2 และคะแนนทำโจทย์
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--signal-subtle)] hover:opacity-90 text-[var(--signal-text)] border border-[var(--border-subtle)] text-xs font-semibold transition-opacity cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>ส่งออกไฟล์ JSON</span>
              </button>

              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-tray)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-medium transition-colors cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>คัดลอก JSON</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-medium)] text-xs font-medium transition-colors cursor-pointer">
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
                className="w-full p-3 rounded-[var(--r-tile)] bg-[var(--bg-input)] border border-[var(--border-medium)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              {importText.trim() && (
                <button
                  type="button"
                  onClick={() => handleImportJsonString(importText)}
                  className="px-3.5 py-2 rounded-[var(--r-tile)] bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] text-[var(--text-inverse)] text-xs font-medium cursor-pointer"
                >
                  นำเข้าข้อมูลจากข้อความ JSON
                </button>
              )}
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Reset Section */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>ล้างข้อมูลความคืบหน้า</span>
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-tile)] border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/18 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>รีเซ็ตข้อมูลการเรียนทั้งหมด</span>
              </button>
            ) : (
              <div className="p-3.5 rounded-[var(--r-panel)] bg-rose-500/10 border border-rose-500/25 space-y-2.5">
                <p className="text-xs font-medium text-rose-900 dark:text-rose-200">
                  ยืนยันการลบสถิติความคืบหน้า โน้ต และ Flashcard SM-2 ทั้งหมด?
                  (API Key จะไม่ถูกลบ)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="px-3.5 py-1.5 rounded-[var(--r-sm)] bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    ยืนยันการรีเซ็ต
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-1.5 rounded-[var(--r-sm)] bg-[var(--bg-card)] border border-[var(--border-medium)] text-[var(--text-primary)] text-xs font-medium cursor-pointer"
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
