import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { createDbWorker } from "sql.js-httpvfs";
import { Volume2, LoaderCircle } from "lucide-react";
import { speakText } from "../services/speech";
import { BookA, ChevronRight, Clock3, Search, X, ArrowUpRight } from "lucide-react";
import type { TabType } from "./Sidebar";
import "./AtiQuickMenu.css";

const HISTORY_KEY = "ati_dictionary_history_v1";

function readHistory(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 6) : [];
  } catch { return []; }
}

type Props = { onNavigate: (tab: TabType) => void };

type QuickDefinition = { definition: string; pos: string | null; example: string | null };
const DB_URL = `${import.meta.env.BASE_URL}data/dictionary_en_vi.db`;

export default function AtiQuickMenu({ onNavigate }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<string[]>(readHistory);
  const [entry, setEntry] = useState<{ word: string; ipa: string[]; regions: string[]; definitions: QuickDefinition[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState("");
  const workerRef = useRef<{ db: { exec: (sql: string, params?: unknown[]) => Promise<{ columns: string[]; values: unknown[][] }[]> } } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const draggedRef = useRef(false);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const suggestions = useMemo(() => history.slice(0, 5), [history]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const worker = await createDbWorker(
          [{ from: "inline", config: { serverMode: "full", url: DB_URL, requestChunkSize: 4096 } }],
          `${import.meta.env.BASE_URL}sqlite.worker.js`,
          `${import.meta.env.BASE_URL}sql-wasm.wasm`,
        );
        if (alive) workerRef.current = worker as unknown as typeof workerRef.current;
      } catch (error) {
        if (alive) setDbError(error instanceof Error ? error.message : "Không thể tải dữ liệu từ điển.");
      }
    })();
    return () => { alive = false; workerRef.current = null; };
  }, []);

  const lookup = useCallback(async (term: string) => {
    const db = workerRef.current?.db;
    if (!db || !term.trim()) return;
    setLoading(true); setEntry(null); setDbError("");
    try {
      const result = await db.exec("SELECT id, word FROM words WHERE lang_code='en' AND word = ? COLLATE NOCASE LIMIT 1", [term.trim()]);
      const first = result[0]?.values[0];
      if (!first) { setEntry(null); setLoading(false); return; }
      const id = Number(first[0]);
      const word = String(first[1]);
      const [pron, defs] = await Promise.all([
        db.exec("SELECT ipa, region FROM pronunciations WHERE word_id=? ORDER BY id", [id]),
        db.exec("SELECT d.definition, d.pos, wd.example FROM word_definitions wd JOIN definitions d ON d.id=wd.definition_id WHERE wd.word_id=? ORDER BY wd.id LIMIT 12", [id]),
      ]);
      const p = pron[0]; const d = defs[0];
      setEntry({ word, ipa: p ? p.values.map(v => String(v[0] || "")) : [], regions: p ? p.values.map(v => String(v[1] || "")) : [], definitions: d ? d.values.map(v => ({ definition: String(v[0] || ""), pos: v[1] == null ? null : String(v[1]), example: v[2] == null ? null : String(v[2]) })) : [] });
      const next = [word, ...readHistory().filter(x => x.toLowerCase() !== word.toLowerCase())].slice(0, 6);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); setHistory(next);
    } catch (error) { setDbError(error instanceof Error ? error.message : "Tra từ không thành công."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!dictionaryOpen || !query.trim()) { setEntry(null); return; }
    const timer = window.setTimeout(() => { void lookup(query); }, 350);
    return () => window.clearTimeout(timer);
  }, [query, dictionaryOpen, lookup]);

  const openDictionary = (term = "") => {
    const clean = term.trim();
    setQuery(clean); setEntry(null); setExpanded(false); setDictionaryOpen(true);
  };
  const openFullPage = (term = query) => {
    if (term.trim()) localStorage.setItem("ati_dictionary_pending_query", term.trim());
    setDictionaryOpen(false); setExpanded(false); onNavigate("dictionary");
  };
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void lookup(query); };
  const clearHistory = () => { localStorage.removeItem(HISTORY_KEY); setHistory([]); };
  const onLauncherPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if ((event.target as HTMLElement).closest(".ati-quick-grip")) {
      const rect = rootRef.current?.getBoundingClientRect();
      if (rect) { draggedRef.current = false; dragRef.current = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top }; event.currentTarget.setPointerCapture(event.pointerId); }
    }
  };
  const onLauncherPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    const d = dragRef.current;
    if (Math.abs(event.clientX - d.x) + Math.abs(event.clientY - d.y) > 5) draggedRef.current = true;
    const left = Math.max(8, Math.min(window.innerWidth - 70, d.left + event.clientX - d.x));
    const top = Math.max(8, Math.min(window.innerHeight - 80, d.top + event.clientY - d.y));
    setPosition({ left, top });
  };
  const onLauncherPointerUp = () => { dragRef.current = null; };

  return (
    <div ref={rootRef} className={`ati-quick-menu-root${position ? " is-positioned" : ""}`} style={position ? { left: position.left, top: position.top } : undefined}>
      {dictionaryOpen && (
        <section className="ati-quick-dictionary" aria-label="Từ điển nhanh">
          <header className="ati-quick-dictionary-head">
            <div className="ati-quick-dictionary-title"><span className="ati-quick-mini-icon"><BookA size={17} /></span><strong>Từ điển nhanh</strong></div>
            <div className="ati-quick-head-actions">
              <button type="button" className="ati-quick-detail-button" onClick={() => openFullPage()}>Mở trang chi tiết <ArrowUpRight size={17} /></button>
              <button type="button" className="ati-quick-close" aria-label="Đóng từ điển nhanh" onClick={() => setDictionaryOpen(false)}><X size={19} /></button>
            </div>
          </header>
          <form className="ati-quick-search" onSubmit={submit}>
            <Search size={19} />
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Gõ từ tiếng Anh hoặc tiếng Việt..." aria-label="Nhập từ cần tra" autoFocus />
            {query && <button type="button" aria-label="Xóa nội dung" onClick={() => { setQuery(""); setEntry(null); }}><X size={16} /></button>}
          </form>
          {query.trim() ? (
            <div className="ati-quick-result">
              {loading ? <div className="ati-quick-result-state"><LoaderCircle size={18}/> Đang tra từ...</div> : entry ? <>
                <div className="ati-quick-result-word"><strong>{entry.word}</strong><div className="ati-quick-result-audio">
                  {(["US", "UK"] as const).map(region => { const idx = entry.regions.findIndex(r => region === "US" ? ["US", "NAmE", "General-American"].includes(r) : ["UK", "uk", "BrE", "Received-Pronunciation"].includes(r)); const ipa = idx >= 0 ? entry.ipa[idx] : entry.ipa[0] || ""; return <button key={region} onClick={() => speakText(entry.word, { lang: region === "US" ? "en-US" : "en-GB" })}><b>{region}</b><span>{ipa || "IPA chưa có"}</span><Volume2 size={15}/></button>; })}
                </div></div>
                <div className="ati-quick-result-definitions">{entry.definitions.slice(0, 4).map((d, i) => <article key={`${d.definition}-${i}`}><strong>{i + 1}. {d.definition}</strong>{d.pos && <small>{d.pos}</small>}{d.example && <p>{d.example}</p>}</article>)}</div>
                <button className="ati-quick-open-full" onClick={() => openFullPage(entry.word)}>Xem đầy đủ nghĩa, ví dụ và cụm từ <ChevronRight size={16}/></button>
              </> : <div className="ati-quick-result-state">{dbError || (loading ? "Đang tra cứu..." : "Không tìm thấy từ chính xác. Nhấn Enter để thử lại hoặc mở trang chi tiết.")}</div>}
            </div>
          ) : (
            <div className="ati-quick-history">
              {suggestions.length ? suggestions.map(word => <button type="button" className="ati-quick-history-item" key={word} onClick={() => { setQuery(word); void lookup(word); }}><Clock3 size={17}/><span>{word}</span><ChevronRight size={15}/></button>) : <p className="ati-quick-empty">Từ bạn tra gần đây sẽ xuất hiện ở đây.</p>}
              <button type="button" className="ati-quick-clear-history" onClick={clearHistory} disabled={!history.length}>Xóa lịch sử</button>
            </div>
          )}
          <p className="ati-quick-hint">Nhập từ để xem nghĩa ngay tại đây. Nhấn Enter để tra cứu.</p>
        </section>
      )}
      {expanded && !dictionaryOpen && <div className="ati-quick-actions" aria-label="ATI Quick Menu"><button type="button" onClick={() => openDictionary()}><span className="ati-quick-action-icon"><BookA size={18}/></span><span>Từ điển nhanh</span><ChevronRight size={15}/></button></div>}
      <button type="button" className={`ati-quick-launcher ${expanded ? "is-open" : ""}`} aria-label={expanded ? "Thu gọn ATI Quick Menu" : "Mở ATI Quick Menu"} aria-expanded={expanded} onPointerDown={onLauncherPointerDown} onPointerMove={onLauncherPointerMove} onPointerUp={onLauncherPointerUp} onPointerCancel={onLauncherPointerUp} onClick={() => { if (draggedRef.current) { draggedRef.current = false; return; } setExpanded(value => !value); setDictionaryOpen(false); }}>
        <span className="ati-quick-grip" aria-hidden="true"><i/><i/><i/><i/><i/><i/></span>
        <img className="ati-quick-logo-image" src={`${import.meta.env.BASE_URL}ati-approved-logo.png`} alt="ATI" draggable={false}/>
      </button>
    </div>
  );
}
