"use client";

import { useState, type FormEvent, Component, type ReactNode } from "react";
import { Check, Trash2, AlertCircle } from "lucide-react";
import type { Lang, TranslationKey } from "@/lib/i18n";
import { localeFor, translate } from "@/lib/i18n";
import type { PlannerItem } from "@/lib/types";
import { dateISO, formatDate } from "@/lib/utils";
import { Modal, Spinner } from "./ui";

class JournalErrorBoundary extends Component<{ children: ReactNode; onClose: () => void }, { hasError: boolean; errorMsg: string }> {
  state = { hasError: false, errorMsg: "" };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error?.message || String(error) || "Unknown error" };
  }
  componentDidCatch(error: Error, errorInfo: any) {
    console.error("JournalDialog crashed:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <Modal title="Journal Error" eyebrow="ezlife26" onClose={this.props.onClose} wide={false}>
          <div style={{ padding: "20px", textAlign: "center", display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
            <AlertCircle size={36} color="#ef4444" />
            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#16132c", margin: 0 }}>Journal Error</h3>
            <p style={{ fontSize: "12px", color: "#ef4444", margin: 0, whiteSpace: "pre-wrap", fontFamily: "monospace", textAlign: "left", background: "#f8fafc", padding: "12px", borderRadius: "8px", width: "100%", maxHeight: "200px", overflow: "auto" }}>{this.state.errorMsg}</p>
            <button className="button primary" onClick={this.props.onClose} style={{ marginTop: "10px" }}>Close</button>
          </div>
        </Modal>
      );
    }
    return this.props.children;
  }
}

export function JournalDialog(props: {
  dateStr: string;
  existingItem?: PlannerItem | null;
  language?: Lang;
  onClose: () => void;
  onSave: (title: string, description: string, dateStr: string, existingItem?: PlannerItem | null) => Promise<unknown>;
  onDelete?: (item: PlannerItem) => void;
}) {
  return (
    <JournalErrorBoundary onClose={props.onClose}>
      <JournalDialogContent {...props} />
    </JournalErrorBoundary>
  );
}

function JournalDialogContent({
  dateStr,
  existingItem,
  language = "en",
  onClose,
  onSave,
  onDelete
}: {
  dateStr: string;
  existingItem?: PlannerItem | null;
  language?: Lang;
  onClose: () => void;
  onSave: (title: string, description: string, dateStr: string, existingItem?: PlannerItem | null) => Promise<unknown>;
  onDelete?: (item: PlannerItem) => void;
}) {
  const [text, setText] = useState(() => {
    try {
      return existingItem && existingItem.data && typeof existingItem.data === "object"
        ? (existingItem.data.description || "")
        : "";
    } catch (e) {
      return "";
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const tr = (key: TranslationKey, vars?: Record<string, string | number>) => {
    try {
      return translate(language, key, vars);
    } catch (e) {
      return key;
    }
  };

  const safeDateStr = typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : dateISO();
  const formattedDate = (() => {
    try {
      return formatDate(safeDateStr, { weekday: "long", month: "long", day: "numeric", year: "numeric" }, localeFor(language));
    } catch (e) {
      return safeDateStr;
    }
  })();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const title = `Journal - ${safeDateStr}`;
      await onSave(title, text, safeDateStr, existingItem);
      onClose();
    } catch (err) {
      console.error("Journal save error:", err);
      setError(language === "tr" ? "Günlük kaydedilirken bir hata oluştu." : "Couldn't save your journal. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`📖 Journal · ${formattedDate}`}
      eyebrow="ezlife26 · PERSONAL NOTEBOOK"
      onClose={onClose}
      disableClose={busy}
      className="journal-modal"
      wide={true}
    >
      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "16px", padding: "8px 0 0 0" }}>
        {error && <div className="form-error" role="alert" style={{ color: "#ef4444", fontSize: "13px", fontWeight: "600" }}>{error}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #16132c", paddingBottom: "10px", marginBottom: "8px" }}>
            <span style={{ fontSize: "15px", fontWeight: "700", color: "#16132c", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "20px" }}>📝</span> {formattedDate}
            </span>
            <span style={{ fontSize: "12px", color: "#8b5cf6", fontWeight: "700", backgroundColor: "#f3e8ff", padding: "4px 14px", borderRadius: "14px" }}>
              {language === "tr" ? "Kişisel Günlük" : "Personal Journal"}
            </span>
          </div>

          <textarea
            autoFocus
            rows={15}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={language === "tr" ? "Bugününüz hakkındaki kişisel notlarınızı ve düşüncelerinizi buraya yazın..." : "Write your personal thoughts, notes, and reflections for today here..."}
            style={{
              backgroundColor: "#fdfbf7",
              backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #cbd5e1 31px, #cbd5e1 32px)",
              lineHeight: "32px",
              fontSize: "15px",
              fontFamily: "'Manrope', 'DM Sans', sans-serif",
              color: "#1e293b",
              padding: "12px 20px",
              border: "1px solid #cbd5e1",
              borderRadius: "14px",
              boxShadow: "inset 0 2px 6px rgba(0,0,0,0.03)",
              width: "100%",
              minHeight: "400px",
              resize: "vertical",
              outline: "none"
            }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #e2e8f0" }}>
          {existingItem ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(language === "tr" ? "Bu günlük sayfasını silmek istediğinize emin misiniz?" : "Are you sure you want to delete this journal page?")) {
                  if (onDelete) onDelete(existingItem);
                  onClose();
                }
              }}
              disabled={busy}
              style={{ display: "flex", alignItems: "center", gap: "6px", color: "#ef4444", background: "transparent", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "13px" }}
            >
              <Trash2 size={16} /> {tr("delete")}
            </button>
          ) : <div />}

          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="button secondary" onClick={onClose} disabled={busy}>
              {tr("cancel")}
            </button>
            <button type="submit" className="button primary" disabled={busy} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {busy ? <Spinner size={16}/> : <Check size={16}/>}
              {tr("save")}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
