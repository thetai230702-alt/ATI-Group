import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createDbWorker } from "sql.js-httpvfs";
import { Search, Volume2, Bookmark, BookmarkCheck, Clock3, X, ArrowLeft, BookOpen, Languages, LoaderCircle, ChevronRight } from "lucide-react";
import { speakText } from "../services/speech";
import "./Dictionary.css";

type Definition = { text: string; pos: string; examples: string[] };
type Entry = { id: number; word: string; ipa: string[]; region: string[]; definitions: Definition[] };
type Tab = "search" | "history" | "saved";
type Phrase = { phrase: string; meaning: string };
type SqlResult = { columns: string[]; values: unknown[][] };
type DictWorker = { db: { exec: (sql: string, params?: unknown[]) => Promise<SqlResult[]> } };
const DB_URL = `${import.meta.env.BASE_URL}data/dictionary_en_vi.bin`;
const SAVED_KEY = "ati_dictionary_saved_v1";
const HISTORY_KEY = "ati_dictionary_history_v1";

function readStore(key: string): string[] {
  try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; }
}
function posLabel(pos: string): string {
  const map: Record<string, string> = { N: "Danh từ", V: "Động từ", O: "Thán từ", A: "Tính từ", D: "Trạng từ", E: "Giới từ", P: "Đại từ", C: "Liên từ", S: "Cụm từ", X: "Từ loại khác" };
  return map[pos.toUpperCase()] || pos || "Từ loại khác";
}
function rows<T>(result: SqlResult[] | undefined): T[] {
  if (!result?.length) return [];
  const { columns, values } = result[0];
  return values.map(value => Object.fromEntries(columns.map((column, index) => [column, value[index]])) as T);
}

export default function Dictionary() {
  const workerRef = useRef<DictWorker | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(() => { const pending = localStorage.getItem("ati_dictionary_pending_query") || ""; if (pending) localStorage.removeItem("ati_dictionary_pending_query"); return pending || new URLSearchParams(window.location.search).get("q") || ""; });
  const [results, setResults] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [tab, setTab] = useState<Tab>("search");
  const [saved, setSaved] = useState<string[]>(() => readStore(SAVED_KEY));
  const [history, setHistory] = useState<string[]>(() => readStore(HISTORY_KEY));
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const workerUrl = `${import.meta.env.BASE_URL}sqlite.worker.js`;
        const wasmUrl = `${import.meta.env.BASE_URL}sql-wasm.wasm`;
        const worker = await createDbWorker(
          [{ from: "inline", config: { serverMode: "full", url: DB_URL, requestChunkSize: 4096 } }],
          workerUrl,
          wasmUrl,
        );
        if (!alive) return;
        workerRef.current = worker as unknown as DictWorker;
        setReady(true);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Không thể khởi tạo cơ sở dữ liệu từ điển.");
      }
    })();
    return () => { alive = false; workerRef.current = null; };
  }, []);

  const queryRows = useCallback(async <T,>(sql: string, params: unknown[] = []): Promise<T[]> => {
    const worker = workerRef.current;
    if (!worker) return [];
    return rows<T>(await worker.db.exec(sql, params));
  }, []);

  const lookup = useCallback(async (term: string): Promise<Entry[]> => {
    const clean = term.trim();
    if (!clean) return [];
    type WordRow = { id: number; word: string };
    let words = await queryRows<WordRow>(
      "SELECT id, word FROM words WHERE lang_code='en' AND word = ? COLLATE NOCASE LIMIT 10", [clean],
    );
    if (!words.length) {
      const upper = clean + "\uffff";
      words = await queryRows<WordRow>(
        "SELECT id, word FROM words WHERE lang_code='en' AND word >= ? COLLATE NOCASE AND word < ? COLLATE NOCASE ORDER BY word LIMIT 25", [clean, upper],
      );
    }
    if (!words.length) {
      words = await queryRows<WordRow>(
        "SELECT DISTINCT w.id, w.word FROM words w JOIN word_definitions wd ON wd.word_id=w.id JOIN definitions d ON d.id=wd.definition_id WHERE w.lang_code='en' AND d.definition LIKE ? COLLATE NOCASE ORDER BY w.word LIMIT 25", [`%${clean}%`],
      );
    }
    const entries: Entry[] = [];
    for (const item of words.slice(0, 25)) {
      const [pronunciations, senses] = await Promise.all([
        queryRows<{ ipa: string; region: string | null }>("SELECT ipa, region FROM pronunciations WHERE word_id=? ORDER BY id", [item.id]),
        queryRows<{ definition: string; pos: string | null; example: string | null }>(
          "SELECT d.definition, d.pos, wd.example FROM word_definitions wd JOIN definitions d ON d.id=wd.definition_id WHERE wd.word_id=? ORDER BY wd.id LIMIT 40", [item.id],
        ),
      ]);
      const definitions: Definition[] = [];
      for (const sense of senses) {
        const pos = sense.pos || "";
        let definition = definitions.find(value => value.text === sense.definition && value.pos === pos);
        if (!definition) { definition = { text: sense.definition, pos, examples: [] }; definitions.push(definition); }
        if (sense.example && !definition.examples.includes(sense.example)) definition.examples.push(sense.example);
      }
      const ipa: string[] = [];
      const region: string[] = [];
      for (const pronunciation of pronunciations) {
        if (pronunciation.ipa && !ipa.includes(pronunciation.ipa)) { ipa.push(pronunciation.ipa); region.push(pronunciation.region || ""); }
      }
      entries.push({ id: item.id, word: item.word, ipa, region, definitions });
    }
    return entries;
  }, [queryRows]);

  const loadPhrases = useCallback(async (word: string) => {
    const prefix = `${word} `;
    const related = await queryRows<{ id: number; word: string }>(
      "SELECT id, word FROM words WHERE lang_code='en' AND word >= ? AND word < ? ORDER BY word LIMIT 12", [prefix, `${word}!`],
    );
    const found: Phrase[] = [];
    for (const item of related) {
      const meanings = await queryRows<{ definition: string }>(
        "SELECT d.definition FROM word_definitions wd JOIN definitions d ON d.id=wd.definition_id WHERE wd.word_id=? ORDER BY wd.id LIMIT 1", [item.id],
      );
      found.push({ phrase: item.word, meaning: meanings[0]?.definition || "Xem nghĩa và cách dùng" });
    }
    setPhrases(found);
  }, [queryRows]);

  const remember = (word: string) => {
    const next = [word, ...history.filter(x => x.toLowerCase() !== word.toLowerCase())].slice(0, 60);
    setHistory(next); localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  };

  const chooseWord = useCallback(async (word: string) => {
    setSearching(true);
    setTab("search");
    const found = await lookup(word);
    const entry = found.find(x => x.word.toLowerCase() === word.toLowerCase()) || found[0] || null;
    setQuery(entry?.word || word);
    setResults(found);
    setSelected(entry);
    if (entry) {
      remember(entry.word);
      void loadPhrases(entry.word);
      const url = new URL(window.location.href);
      url.searchParams.set("q", entry.word);
      window.history.replaceState({}, "", url);
    }
    setSearching(false);
  }, [lookup, loadPhrases, history]);

  const runSearch = useCallback(async (term = query) => {
    if (!term.trim() || !workerRef.current) return;
    setSearching(true);
    const found = await lookup(term);
    setResults(found);
    const exact = found.find(x => x.word.toLowerCase() === term.trim().toLowerCase());
    setSelected(exact || null);
    if (exact) {
      remember(exact.word);
      void loadPhrases(exact.word);
      const url = new URL(window.location.href);
      url.searchParams.set("q", exact.word);
      window.history.replaceState({}, "", url);
    } else setPhrases([]);
    setSearching(false);
  }, [query, lookup, loadPhrases, history]);

  useEffect(() => {
    if (!ready || !query.trim() || selected || tab !== "search") return;
    const timer = window.setTimeout(() => { void lookup(query).then(setResults); }, 180);
    return () => window.clearTimeout(timer);
  }, [query, ready, lookup, selected, tab]);

  useEffect(() => {
    if (ready && query.trim() && !selected) void runSearch(query);
    // Initial URL query only; subsequent searches are user-driven.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const isSaved = selected ? saved.includes(selected.word.toLowerCase()) : false;
  const toggleSaved = () => {
    if (!selected) return;
    const key = selected.word.toLowerCase();
    const next = saved.includes(key) ? saved.filter(x => x !== key) : [key, ...saved];
    setSaved(next); localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  };
  const visibleList = useMemo(() => tab === "saved" ? saved : history, [tab, saved, history]);
  const pronunciationFor = (kind: "US" | "UK") => {
    if (!selected) return "";
    const accepted = kind === "US" ? ["US", "NAmE", "General-American"] : ["UK", "uk", "BrE", "Received-Pronunciation"];
    const index = selected.region.findIndex(r => accepted.includes(r));
    return index >= 0 ? selected.ipa[index] : selected.ipa[0] || "";
  };
  const displayIPA = (ipa: string) => ipa ? ipa.replace(/^\/|\/$/g, "") : "Chưa có phiên âm";

  return <main className="ati-dictionary">
    <div className="ati-dict-topbar">
      <button className="ati-dict-backtop" onClick={() => { setSelected(null); setTab("search"); }}><ArrowLeft size={17}/> <span>Từ điển</span></button>
      <div className="ati-dict-brand"><BookOpen size={27}/><strong>Từ điển.</strong></div>
      <div className="ati-dict-search">
        <Search size={21}/>
        <input value={query} onChange={e => { setQuery(e.target.value); setSelected(null); setTab("search"); }} onKeyDown={e => { if (e.key === "Enter") void runSearch(); if (e.key === "Escape") { setQuery(""); setSelected(null); setResults([]); } }} placeholder="Nhập từ tiếng Anh hoặc nghĩa tiếng Việt..." autoComplete="off" />
        {query && <button className="ati-dict-icon-btn" onClick={() => { setQuery(""); setSelected(null); setResults([]); setPhrases([]); const url = new URL(window.location.href); url.searchParams.delete("q"); window.history.replaceState({}, "", url); }} aria-label="Xóa"><X size={18}/></button>}
      </div>
      <button className="ati-dict-submit" onClick={() => void runSearch()} disabled={!ready || !query.trim()}>Tra từ <ChevronRight size={17}/></button>
    </div>

    <div className="ati-dict-workspace">
      <section className="ati-dict-mainpanel">
        <div className="ati-dict-toolbar">
          <div className="ati-dict-tabs">
            <button className={tab === "search" ? "active" : ""} onClick={() => setTab("search")}><Search size={15}/> Tra cứu</button>
            <button className={tab === "history" ? "active" : ""} onClick={() => { setTab("history"); setSelected(null); }}><Clock3 size={15}/> Lịch sử <small>{history.length}</small></button>
            <button className={tab === "saved" ? "active" : ""} onClick={() => { setTab("saved"); setSelected(null); }}><Bookmark size={15}/> Sổ từ <small>{saved.length}</small></button>
          </div>
          {!ready && !error && <span className="ati-dict-loading"><LoaderCircle size={15}/> Đang kết nối từ điển...</span>}
          {searching && <span className="ati-dict-loading"><LoaderCircle size={15}/> Đang tra cứu...</span>}
        </div>
        {error && <div className="ati-dict-error">{error} Hãy kiểm tra database có hỗ trợ HTTP Range Request và đang được triển khai cùng website.</div>}
        {selected ? <div className="ati-dict-detail">
          <div className="ati-dict-wordline">
            <div className="ati-dict-wordtitle"><h1>{selected.word}</h1><div className="ati-dict-tags">{[...new Set(selected.definitions.map(d => d.pos).filter(Boolean))].slice(0, 3).map(pos => <span key={pos}>{posLabel(pos)}</span>)}</div></div>
            <button className={`ati-dict-save ${isSaved ? "saved" : ""}`} onClick={toggleSaved} aria-label="Lưu từ">{isSaved ? <BookmarkCheck size={20}/> : <Bookmark size={20}/>}</button>
          </div>
          <div className="ati-dict-pronunciation-grid">
            {(["US", "UK"] as const).map(kind => <div className="ati-dict-pronunciation" key={kind}><span className="ati-dict-region">{kind}</span><span className="ati-dict-ipa">{displayIPA(pronunciationFor(kind))}</span><button onClick={() => speakText(selected.word, { lang: kind === "US" ? "en-US" : "en-GB" })} aria-label={`Phát âm ${kind}`}><Volume2 size={17}/></button></div>)}
          </div>
          <div className="ati-dict-summary">
            <h2>{selected.definitions[0]?.text || "Chưa có nghĩa tiếng Việt"}</h2>
            <p>{selected.definitions[0]?.examples[0] ? `Ví dụ: ${selected.definitions[0].examples[0]}` : "Tra cứu các nghĩa và cách dùng của từ bên dưới."}</p>
          </div>
          <div className="ati-dict-definitions">
            <div className="ati-dict-sectionhead"><div><Languages size={18}/><strong>Các nghĩa của từ</strong></div><span>{selected.definitions.length} nghĩa</span></div>
            {selected.definitions.map((d, i) => <article className="ati-dict-definition" key={`${d.text}-${i}`}>
              <div className="ati-dict-definition-title"><span className="ati-dict-number">{i + 1}</span><div><strong>{d.text}</strong>{d.pos && <em>{posLabel(d.pos)}</em>}</div></div>
              {d.examples.slice(0, 3).map((ex, j) => <div className="ati-dict-example" key={j}><p>{ex}</p><button onClick={() => speakText(ex, { lang: "en-US" })} aria-label="Nghe ví dụ"><Volume2 size={15}/></button></div>)}
            </article>)}
          </div>
          <div className="ati-dict-source">Nguồn dữ liệu: English–Vietnamese Dictionary · CC BY-SA 4.0.</div>
        </div> : <div className="ati-dict-results">
          {tab !== "search" ? <><h2>{tab === "saved" ? "Sổ từ đã lưu" : "Lịch sử tra cứu"}</h2>{visibleList.length ? visibleList.map(w => <button className="ati-dict-result" key={w} onClick={() => void chooseWord(w)}><span><strong>{w}</strong><small>Tra cứu từ này</small></span><ChevronRight size={17}/></button>) : <div className="ati-dict-empty">Chưa có từ nào. Hãy tra cứu và lưu những từ bạn muốn học.</div>}</>
          : results.length ? <><div className="ati-dict-result-count">{results.length >= 25 ? "Các kết quả gợi ý" : `Tìm thấy ${results.length} kết quả`}</div>{results.map(item => <button className="ati-dict-result" key={item.id} onClick={() => void chooseWord(item.word)}><span><strong>{item.word}</strong><small>{item.ipa[0] ? `/${item.ipa[0].replace(/^\/|\/$/g, "")}/ · ` : ""}{item.definitions[0]?.text || "Xem chi tiết"}</small></span><ChevronRight size={17}/></button>)}</>
          : query.trim() ? <div className="ati-dict-empty">{ready ? "Không tìm thấy từ phù hợp. Thử từ khóa khác nhé." : "Đang khởi tạo dữ liệu..."}</div>
          : <div className="ati-dict-welcome"><div className="ati-dict-welcome-icon"><Languages size={28}/></div><h2>Bắt đầu tra cứu từ điển</h2><p>Nhập một từ để xem phiên âm, nghĩa tiếng Việt, từ loại và ví dụ.</p><div className="ati-dict-suggestions">{["hello", "beautiful", "bank", "development"].map(w => <button key={w} onClick={() => { setQuery(w); void runSearch(w); }}>{w}</button>)}</div></div>}
        </div>}
      </section>

      <aside className="ati-dict-sidepanel">
        <div className="ati-dict-sidehead"><div className="ati-dict-sideicon"><BookOpen size={19}/></div><div><h2>Cụm từ liên quan</h2><p>Phrasal verbs & expressions</p></div></div>
        {selected ? phrases.length ? <div className="ati-dict-phrases">{phrases.map(item => <button className="ati-dict-phrase" key={item.phrase} onClick={() => void chooseWord(item.phrase)}><span><strong>{item.phrase}</strong><small>{item.meaning}</small></span><ChevronRight size={17}/></button>)}</div> : <div className="ati-dict-sideempty">Chưa có cụm từ bắt đầu bằng “{selected.word}” trong dữ liệu.</div>
        : <div className="ati-dict-sideempty">Chọn một từ để xem cụm động từ, thành ngữ và các mục từ liên quan.</div>}
        <div className="ati-dict-sidefoot">Các cụm từ được truy vấn trực tiếp từ cơ sở dữ liệu SQLite.</div>
      </aside>
    </div>
    <footer className="ati-dict-footer">Dữ liệu từ điển được cung cấp theo giấy phép CC BY-SA 4.0. Xem phần ghi công và giấy phép trong tài liệu dự án.</footer>
  </main>;
}
