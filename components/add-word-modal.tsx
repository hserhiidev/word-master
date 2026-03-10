"use client";

import { createClient } from "@/lib/supabase/client";
import { Category } from "@/types/type";
import { useEffect, useRef, useState } from "react";

// ─── icons ───────────────────────────────────────────────────
const CloseIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const SpinnerIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    style={{ animation: "spin 0.8s linear infinite" }}
  >
    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
  </svg>
);

// ─── types ───────────────────────────────────────────────────
interface Props {
  open: boolean;
  onClose: () => void;
  onWordAdded: () => void;
}

interface FormState {
  word_en: string;
  word_ua: string;
  category_id: string;
}

const EMPTY_FORM: FormState = { word_en: "", word_ua: "", category_id: "" };

// ─── component ───────────────────────────────────────────────
export default function AddWordModal({ open, onClose, onWordAdded }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [success, setSuccess] = useState(false);

  const firstInputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const supabase = createClient();

  // ── фокус на перше поле при відкритті ──
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        setForm(EMPTY_FORM);
        setErrors({});
        setSuccess(false);
        firstInputRef.current?.focus();
      }, 0);
    }
  }, [open]);

  // ── закрити по Escape ──
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // ── загрузити категорії один раз ──
  useEffect(() => {
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => {
        if (data) setCategories(data as Category[]);
      });
  }, [supabase]);

  // ── валідація ──
  function validate(): boolean {
    const e: Partial<FormState> = {};
    if (!form.word_en.trim()) e.word_en = "Обов'язкове поле";
    if (!form.word_ua.trim()) e.word_ua = "Обов'язкове поле";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // ── збереження ──
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    const payload = {
      word_en: form.word_en.trim(),
      word_ua: form.word_ua.trim(),
      category_id: form.category_id || null,
    };

    const { error } = await supabase.from("words").insert(payload);
    setSaving(false);

    if (error) {
      setErrors({ word_en: error.message });
      return;
    }

    setSuccess(true);
    onWordAdded();
    setTimeout(() => {
      setSuccess(false);
      onClose();
    }, 900);
  }

  function handleChange(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  // ── клік по overlay (поза модалкою) — закрити ──
  function handleOverlayClick(e: React.MouseEvent) {
    if (e.target === overlayRef.current) onClose();
  }

  if (!open) return null;

  return (
    <>
      {/* keyframe animations */}
      <style>{`
        @keyframes overlayIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes modalIn   { from { opacity: 0; transform: translateY(-12px) scale(0.97) } to { opacity: 1; transform: translateY(0) scale(1) } }
        @keyframes spin      { to { transform: rotate(360deg) } }
        @keyframes successPop { 0% { transform: scale(0.8); opacity: 0 } 60% { transform: scale(1.1) } 100% { transform: scale(1); opacity: 1 } }
      `}</style>

      {/* overlay */}
      <div ref={overlayRef} style={s.overlay} onClick={handleOverlayClick}>
        {/* modal */}
        <div
          style={s.modal}
          role="dialog"
          aria-modal="true"
          aria-label="Додати слово"
        >
          {/* ── header ── */}
          <div style={s.header}>
            <div>
              <p style={s.headerLabel}>Словник</p>
              <h2 style={s.headerTitle}>➕ Додати слово</h2>
            </div>
            <button style={s.closeBtn} onClick={onClose} aria-label="Закрити">
              <CloseIcon />
            </button>
          </div>

          {/* ── success state ── */}
          {success ? (
            <div style={s.successBlock}>
              <div style={s.successIcon}>✓</div>
              <p style={s.successText}>Слово додано!</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div style={s.body}>
                {/* англійське слово */}
                <div style={s.field}>
                  <label style={s.label}>
                    Слово англійською
                    <span style={s.required}>*</span>
                  </label>
                  <input
                    ref={firstInputRef}
                    style={{
                      ...s.input,
                      ...(errors.word_en ? s.inputError : {}),
                    }}
                    type="text"
                    placeholder="apple"
                    value={form.word_en}
                    onChange={(e) => handleChange("word_en", e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  {errors.word_en && <p style={s.errorMsg}>{errors.word_en}</p>}
                </div>

                {/* переклад */}
                <div style={s.field}>
                  <label style={s.label}>
                    Переклад українською
                    <span style={s.required}>*</span>
                  </label>
                  <input
                    style={{
                      ...s.input,
                      ...(errors.word_ua ? s.inputError : {}),
                    }}
                    type="text"
                    placeholder="яблуко"
                    value={form.word_ua}
                    onChange={(e) => handleChange("word_ua", e.target.value)}
                    autoComplete="off"
                  />
                  {errors.word_ua && <p style={s.errorMsg}>{errors.word_ua}</p>}
                </div>

                {/* категорія */}
                <div style={s.field}>
                  <label style={s.label}>Категорія</label>
                  <select
                    style={s.select}
                    value={form.category_id}
                    onChange={(e) =>
                      handleChange("category_id", e.target.value)
                    }
                  >
                    <option value="">— без категорії —</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ── footer ── */}
              <div style={s.footer}>
                <button type="button" style={s.cancelBtn} onClick={onClose}>
                  Скасувати
                </button>
                <button
                  type="submit"
                  style={{ ...s.saveBtn, ...(saving ? s.saveBtnDisabled : {}) }}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <SpinnerIcon /> Зберігаємо…
                    </>
                  ) : (
                    "Зберегти слово"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}

// ─── styles ──────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  overlay: {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(17, 24, 39, 0.55)",
    backdropFilter: "blur(3px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 50,
    animation: "overlayIn 0.18s ease",
    padding: "16px",
  },
  modal: {
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    width: "100%",
    maxWidth: "440px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.18), 0 4px 12px rgba(0,0,0,0.08)",
    animation: "modalIn 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)",
    overflow: "hidden",
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: "24px 24px 0",
  },
  headerLabel: {
    margin: 0,
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#9ca3af",
    marginBottom: "2px",
  },
  headerTitle: {
    margin: 0,
    fontSize: "20px",
    fontWeight: 700,
    color: "#111827",
  },
  closeBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#9ca3af",
    padding: "4px",
    borderRadius: "6px",
    display: "flex",
    lineHeight: 1,
    transition: "color 0.15s",
  },
  body: {
    padding: "20px 24px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    fontSize: "13px",
    fontWeight: 600,
    color: "#374151",
  },
  required: {
    color: "#ef4444",
    marginLeft: "3px",
  },
  input: {
    padding: "10px 14px",
    border: "1.5px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "15px",
    color: "#111827",
    outline: "none",
    transition: "border-color 0.15s, box-shadow 0.15s",
    backgroundColor: "#fff",
  },
  inputError: {
    borderColor: "#fca5a5",
    backgroundColor: "#fff5f5",
  },
  errorMsg: {
    margin: 0,
    fontSize: "12px",
    color: "#ef4444",
    fontWeight: 500,
  },
  select: {
    padding: "10px 14px",
    border: "1.5px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "15px",
    color: "#374151",
    backgroundColor: "#fff",
    cursor: "pointer",
    outline: "none",
  },
  footer: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    padding: "0 24px 24px",
  },
  cancelBtn: {
    padding: "10px 18px",
    border: "1.5px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 500,
    color: "#374151",
    backgroundColor: "#fff",
    cursor: "pointer",
    transition: "background 0.15s",
  },
  saveBtn: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "10px 20px",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#fff",
    backgroundColor: "#1a56db",
    cursor: "pointer",
    transition: "background 0.15s, opacity 0.15s",
  },
  saveBtnDisabled: {
    opacity: 0.65,
    cursor: "not-allowed",
  },
  successBlock: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 24px",
    gap: "12px",
  },
  successIcon: {
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    backgroundColor: "#d1fae5",
    color: "#059669",
    fontSize: "28px",
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    animation: "successPop 0.35s cubic-bezier(0.34,1.56,0.64,1)",
  },
  successText: {
    margin: 0,
    fontSize: "16px",
    fontWeight: 600,
    color: "#059669",
  },
};
