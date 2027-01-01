import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  KeyRound,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import type { PracticeQuestion, SubjectData } from '../types/study';
import {
  generateHypotheticalCaseWithGemini,
  type CaseDifficulty,
} from '../utils/aiCaseGenerator';

interface AiCaseGeneratorPanelProps {
  subject: SubjectData;
  hasStatutes: boolean;
  geminiApiKey: string;
  onGenerated: (question: PracticeQuestion) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export function AiCaseGeneratorPanel({
  subject,
  hasStatutes,
  geminiApiKey,
  onGenerated,
  onOpenSettings,
  onClose,
}: AiCaseGeneratorPanelProps) {
  const [selectedProvIds, setSelectedProvIds] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<CaseDifficulty>('standard');
  const [focusHint, setFocusHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingKey, setMissingKey] = useState(false);

  const toggleProv = (id: string) => {
    setSelectedProvIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleGenerate = async () => {
    setError(null);
    setMissingKey(false);
    if (!geminiApiKey.trim()) {
      setMissingKey(true);
      return;
    }

    setLoading(true);
    try {
      const created = await generateHypotheticalCaseWithGemini(
        subject,
        {
          selectedProvisionIds: selectedProvIds,
          difficulty,
          customFocusHint: focusHint,
        },
        geminiApiKey,
      );
      onGenerated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="surface-dossier p-5 space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-brass-text)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI HYPOTHETICAL GENERATOR · สร้างโจทย์ตุ๊กตาใหม่</span>
          </div>
          <h3 className="font-editorial text-lg font-bold text-[var(--text-primary)]">
            สร้างโจทย์ตุ๊กตาใหม่สำหรับวิชา {subject.shortName}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {hasStatutes
              ? 'เลือกมาตราที่ต้องการให้ AI แต่งเป็นโจทย์ตุ๊กตา (หรือปล่อยว่างให้สุ่มจากประเด็นสำคัญ/โผ 82) พร้อมธงคำตอบ Rubric และแผนที่ชี้ท่อนเข้าข้อกฎหมาย บันทึกเก็บไว้ฝึกซ้ำได้ทันที'
              : 'เลือกหลักสำคัญที่ต้องการให้ AI แต่งเป็นโจทย์กรณีศึกษาใหม่ พร้อมธงคำตอบและ Rubric บันทึกเก็บไว้ฝึกซ้ำได้ทันที'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
          aria-label="ปิดแผงสร้างโจทย์ AI"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Provision chips */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--text-primary)]">
            {hasStatutes
              ? `เลือกมาตราเป้าหมาย (${selectedProvIds.length === 0 ? 'อัตโนมัติตามโผ 82' : `เลือกแล้ว ${selectedProvIds.length}`})`
              : `เลือกหลักสำคัญเป้าหมาย (${selectedProvIds.length === 0 ? 'อัตโนมัติ' : `เลือกแล้ว ${selectedProvIds.length}`})`}
          </span>
          {selectedProvIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedProvIds([])}
              className="text-[11px] font-semibold text-[var(--signal-text)] hover:underline cursor-pointer"
            >
              ล้างที่เลือก
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 bg-[var(--bg-tray)] border border-[var(--border-subtle)]">
          {subject.provisions.map((prov) => {
            const active = selectedProvIds.includes(prov.id);
            return (
              <button
                key={prov.id}
                type="button"
                onClick={() => toggleProv(prov.id)}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-[var(--border-strong)] font-bold'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {prov.code}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[var(--text-primary)] block">
            ระดับความซับซ้อนของโจทย์
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'standard', label: 'มาตรฐานสอบ นรต.' },
                { id: 'trap', label: 'ซับซ้อน / มีกับดัก' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDifficulty(opt.id)}
                className={`py-2 px-2.5 text-xs font-bold border transition-colors cursor-pointer ${
                  difficulty === opt.id
                    ? 'bg-[var(--signal-subtle)] text-[var(--signal-text)] border-[var(--signal-primary)]'
                    : 'bg-[var(--bg-tray)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5 block">
          <span className="text-xs font-bold text-[var(--text-primary)]">
            จุดเน้นเพิ่มเติม (ไม่บังคับ)
          </span>
          <input
            type="text"
            value={focusHint}
            onChange={(e) => setFocusHint(e.target.value)}
            placeholder="เช่น เน้นประเด็นผู้เสียหายตายก่อนฟ้อง หรือคดีแพ่งเกี่ยวเนื่อง"
            className="w-full px-3 py-2 text-xs bg-[var(--bg-input)] border border-[var(--border-medium)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </label>
      </div>

      {missingKey && (
        <div className="p-3.5 bg-amber-500/12 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 dark:text-amber-100">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
            <span>กรุณาตั้งค่า Gemini API Key (ซิงก์คลาวด์ส่วนตัวได้ครั้งเดียวใช้ทุกเครื่อง)</span>
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3 py-1.5 bg-amber-600 text-white font-bold cursor-pointer"
          >
            ตั้งค่า API Key
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-500/12 border border-rose-500/30 flex items-start gap-2 text-xs text-rose-900 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 text-xs font-semibold bg-[var(--bg-tray)] text-[var(--text-secondary)] border border-[var(--border-subtle)] cursor-pointer"
        >
          ยกเลิก
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--signal-primary)] hover:bg-[var(--signal-hover)] disabled:opacity-60 text-[var(--text-inverse)] text-xs font-bold border border-[var(--border-strong)] shadow-[2px_2px_0_var(--accent-brass)] cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Bot className="w-4 h-4" />
          )}
          <span>{loading ? 'กำลังแต่งโจทย์ตุ๊กตา...' : 'สร้างโจทย์ตุ๊กตาใหม่เลย'}</span>
        </button>
      </div>
    </section>
  );
}
