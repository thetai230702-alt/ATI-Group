import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Volume2, Pause, Eye, EyeOff,
  CheckCircle2, RotateCcw, BookmarkPlus, X, List,
  Settings2, Maximize, Minimize, Star, TrendingUp, Flame,
} from "lucide-react";
import type { Unit } from "../types/unit";
import { auth, db } from "../firebase";
import { addDoc, collection, getDocs, serverTimestamp } from "firebase/firestore";
import { recordCheckedSentence as recordStudyAttempt } from "../services/studyGoals";
import "./UnitPractice.css";

interface UnitPracticeProps {
  unit: Unit;
  onBack: () => void;
  language?: "vi" | "en";
}

function normalizeText(value: string) {
  return value.trim().toLowerCase()
    // Treat straight/curly apostrophes as equivalent, but keep them meaningful:
    // "don't" must not be accepted as "dont".
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"“”]/g, "")
    .replace(/\s+/g, " ");
}

interface VocabularyChunk {
  phrase: string;
  meaning: string;
  kind: "vocabulary" | "fragment";
}

type PracticeDifficulty = "basic" | "intermediate" | "advanced";
const DIFFICULTY_STORAGE_KEY = "ati-unit-practice-difficulty-v1";

function readPracticeDifficulty(): PracticeDifficulty {
  try {
    const value = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
    return value === "intermediate" || value === "advanced" ? value : "basic";
  } catch {
    return "basic";
  }
}

function getInitialPracticeStage(
  difficulty: PracticeDifficulty,
  vocabulary: VocabularyChunk[],
  fragments: VocabularyChunk[],
): "vocabulary" | "fragment" | "sentence" {
  if (difficulty === "advanced") return "sentence";
  if (difficulty === "intermediate") return vocabulary.length || fragments.length ? "vocabulary" : "sentence";
  if (vocabulary.length) return "vocabulary";
  if (fragments.length) return "fragment";
  return "sentence";
}

/**
 * Đọc cột vocabulary của từng câu, giữ đúng thứ tự các cụm được khai báo.
 * Chỉ lấy cụm tiếng Anh thực sự xuất hiện trong câu đích.
 */
function parseVocabularyChunks(value: string, englishSentence: string): VocabularyChunk[] {
  if (!value?.trim() || !englishSentence?.trim()) return [];
  const normalizedSentence = normalizeText(englishSentence);
  const seen = new Set<string>();

  return value
    .split(/[;\n]+/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw): VocabularyChunk | null => {
      const separator = raw.indexOf(":");
      if (separator < 0) return null;
      const left = raw.slice(0, separator).trim();
      const meaning = raw.slice(separator + 1).trim();
      const typeMatch = left.match(/\(([^)]*)\)\s*$/u);
      const kind: VocabularyChunk["kind"] = /phrase|mảnh câu|chunk/i.test(typeMatch?.[1] ?? "") ? "fragment" : "vocabulary";
      // Bỏ nhãn từ loại như (v), (n), (phrase) khỏi nội dung cần luyện.
      const phrase = left.replace(/\s*\([^)]*\)\s*$/u, "").trim();
      if (!phrase || !meaning) return null;
      const normalizedPhrase = normalizeText(phrase);
      if (!normalizedPhrase || seen.has(normalizedPhrase)) return null;
      const escaped = normalizedPhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const phrasePattern = new RegExp(`(^|\\s)${escaped}(?=$|\\s)`, "i");
      if (!phrasePattern.test(normalizedSentence)) return null;
      seen.add(normalizedPhrase);
      return { phrase, meaning, kind };
    })
    .filter((item): item is VocabularyChunk => item !== null);
}



function buildFallbackFragments(englishSentence: string): VocabularyChunk[] {
  const words = englishSentence.trim().match(/\S+/g) ?? [];
  if (words.length < 2) return [];
  const groupSize = words.length <= 4 ? 2 : 3;
  const fragments: VocabularyChunk[] = [];
  for (let index = 0; index < words.length; index += groupSize) {
    const phrase = words.slice(index, index + groupSize).join(" ");
    fragments.push({
      phrase,
      meaning: "",
      kind: "fragment",
    });
  }
  return fragments;
}

const START_DELAY = 180;
const CHECKLIST_STORAGE_KEY = "english-master-checklist";
const PRACTICE_PROGRESS_KEY = "ntt-unit-practice-progress-v1";

function updateChecklistStatus(unitNumber: number, status: "Đang học" | "Đã học") {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const entries = Array.isArray(parsed) ? parsed : [];
    const next = Array.from({ length: 50 }, (_, index) => {
      const id = index + 1;
      const current = entries.find(
        (entry: unknown) =>
          typeof entry === "object" &&
          entry !== null &&
          "id" in entry &&
          (entry as { id?: unknown }).id === id
      ) as Record<string, unknown> | undefined;
      return {
        id,
        topic: typeof current?.topic === "string" ? current.topic : "",
        status: id === unitNumber ? status : current?.status ?? "Chưa học",
        date: typeof current?.date === "string" ? current.date : "",
        exercise: current?.exercise === true,
        review: current?.review === true,
        note: typeof current?.note === "string" ? current.note : "",
      };
    });
    localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new CustomEvent("ntt-learning-progress-local-updated"));
  } catch {
    // Keep the practice flow working even if browser storage is unavailable.
  }
}


function saveUnitPracticeProgress(unitNumber: number, results: Record<number, boolean>) {
  try {
    const raw = localStorage.getItem(PRACTICE_PROGRESS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    const all = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown> : {};
    all[String(unitNumber)] = results;
    localStorage.setItem(PRACTICE_PROGRESS_KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent("ntt-unit-progress-updated"));
    window.dispatchEvent(new CustomEvent("ntt-learning-progress-local-updated"));
  } catch { /* Keep practice available if storage is unavailable. */ }
}

function readUnitPracticeProgress(unitNumber: number): Record<number, boolean> {
  try {
    const raw = localStorage.getItem(PRACTICE_PROGRESS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const value = (parsed as Record<string, unknown>)[String(unitNumber)];
    return value && typeof value === "object" && !Array.isArray(value)
      ? value as Record<number, boolean> : {};
  } catch { return {}; }
}

function getWordAnalysisTone(partOfSpeech: string): string {
  if (/đại từ/i.test(partOfSpeech)) return "pronoun";
  if (/động từ/i.test(partOfSpeech)) return "verb";
  if (/mạo từ|từ hạn định/i.test(partOfSpeech)) return "article";
  if (/danh từ/i.test(partOfSpeech)) return "noun";
  if (/tính từ/i.test(partOfSpeech)) return "adjective";
  if (/trạng từ/i.test(partOfSpeech)) return "adverb";
  if (/giới từ/i.test(partOfSpeech)) return "preposition";
  if (/liên từ/i.test(partOfSpeech)) return "conjunction";
  return "other";
}

interface VocabularyTopicOption {
  id: string;
  name: string;
}

function UnitPractice({ unit, onBack }: UnitPracticeProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [showAnswer, setShowAnswer] = useState(false);
  const [checked, setChecked] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fontScale, setFontScale] = useState(100);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [showIpa, setShowIpa] = useState(true);
  const [hideVietnamese, setHideVietnamese] = useState(false);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [difficulty, setDifficulty] = useState<PracticeDifficulty>(readPracticeDifficulty);
  const [practiceStage, setPracticeStage] = useState<"vocabulary" | "fragment" | "sentence">("vocabulary");
  const [voiceType, setVoiceType] = useState<"US" | "UK">("US");
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [audioMessage, setAudioMessage] = useState("");
  const [checkedResults, setCheckedResults] = useState<Record<number, boolean>>(() => readUnitPracticeProgress(unit.unitNumber));
  const [showSummary, setShowSummary] = useState(false);
  const [showQuestionMap, setShowQuestionMap] = useState(false);
  const [selectedWord, setSelectedWord] = useState("");
  const [showVocabularyModal, setShowVocabularyModal] = useState(false);
  const [vocabularyTopics, setVocabularyTopics] = useState<VocabularyTopicOption[]>([]);
  const [targetTopicId, setTargetTopicId] = useState("");
  const [newWordIpa, setNewWordIpa] = useState("");
  const [newWordMeaning, setNewWordMeaning] = useState("");
  const [savingVocabularyWord, setSavingVocabularyWord] = useState(false);
  const [vocabularySaveMessage, setVocabularySaveMessage] = useState("");


  const runIdRef = useRef(0);
  const wordInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const delayTimerRef = useRef<number | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const sentence = unit.sentences[currentIndex];
  const total = unit.sentences.length;
  const targetAnswer = sentence?.english ?? "";
  const parsedChunks = parseVocabularyChunks(sentence?.vocabulary ?? "", targetAnswer);
  const vocabularyChunks = parsedChunks.filter(item => item.kind === "vocabulary");
  const taggedFragmentChunks = parsedChunks.filter(item => item.kind === "fragment");
  const fragmentChunks = taggedFragmentChunks.length
    ? taggedFragmentChunks
    : buildFallbackFragments(targetAnswer);
  // Trung cấp: học các mục từ vựng đã khai báo rồi chuyển thẳng sang câu hoàn chỉnh.
  const intermediateChunks: VocabularyChunk[] = vocabularyChunks;
  const activeStageChunks = difficulty === "basic"
    ? practiceStage === "vocabulary" ? vocabularyChunks : practiceStage === "fragment" ? fragmentChunks : []
    : difficulty === "intermediate" && practiceStage === "vocabulary" ? intermediateChunks : [];
  // Dictation mode and advanced mode always practise the complete sentence.
  const isChunkStage = !hideVietnamese && activeStageChunks.length > 0 && practiceStage !== "sentence";
  const activeTargetAnswer = isChunkStage
    ? activeStageChunks[chunkIndex]?.phrase ?? targetAnswer
    : targetAnswer;
  const activeChunk = isChunkStage ? activeStageChunks[chunkIndex] : null;
  const hasTypedAnswer = answer.trim().length > 0;
  const isCorrect = hasTypedAnswer && normalizeText(answer) === normalizeText(activeTargetAnswer);
  // Once the full sentence is correct, the analysis panel already shows its Vietnamese meaning.
  // Hide the original prompt to avoid displaying the same translation twice.
  const showTranslationPrompt = !hideVietnamese && !(checked && isCorrect && !isChunkStage);
  const typedWords = answer.split(" ");
  const targetWords: string[] = activeTargetAnswer.trim().split(/\s+/);

  function clearDelay() {
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
  }

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const loadVoices = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      runIdRef.current += 1;
      clearDelay();
      window.speechSynthesis.cancel();
      window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
    };
  }, []);

  useEffect(() => {
    setCheckedResults(readUnitPracticeProgress(unit.unitNumber));
    setAnswer("");
    setShowAnswer(false);
    setChecked(false);
    setChunkIndex(0);
    setPracticeStage(getInitialPracticeStage(difficulty, vocabularyChunks, fragmentChunks));
    setPlaying(false);
    setPaused(false);
    setAudioMessage("");
    runIdRef.current += 1;
    clearDelay();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();

    // Focus the first underline on every new question so typing can start immediately.
    const focusTimer = window.setTimeout(() => {
      wordInputRefs.current[0]?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(focusTimer);
  }, [currentIndex, unit.unitNumber, hideVietnamese, difficulty]);

  function stopAudio() {
    runIdRef.current += 1;
    clearDelay();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    setPaused(false);
  }

  function playAnswer() {
    if (!("speechSynthesis" in window)) {
      setAudioMessage("Trình duyệt không hỗ trợ phát âm thanh.");
      return;
    }
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      setPlaying(true);
      setAudioMessage("Đang tiếp tục phát...");
      return;
    }
    if (!activeTargetAnswer.trim()) {
      setAudioMessage("Nội dung luyện tập chưa có dữ liệu.");
      return;
    }

    runIdRef.current += 1;
    const runId = runIdRef.current;
    clearDelay();
    window.speechSynthesis.cancel();
    setPlaying(false);
    setPaused(false);
    setAudioMessage("Đang chuẩn bị phát...");

    delayTimerRef.current = window.setTimeout(() => {
      delayTimerRef.current = null;
      if (runId !== runIdRef.current) return;
      const spokenText = isChunkStage
        ? activeTargetAnswer.trim()
        : `Number ${currentIndex + 1}. ${activeTargetAnswer.trim()}`;
      const utterance = new SpeechSynthesisUtterance(spokenText);
      const language = voiceType === "US" ? "en-US" : "en-GB";
      const exactVoice = voicesRef.current.find(
        voice => voice.lang.toLowerCase() === language.toLowerCase()
      );
      const regionalVoice = voicesRef.current.find(
        voice => voice.lang.toLowerCase().startsWith(language.slice(0, 2))
      );
      utterance.voice = exactVoice || regionalVoice || null;
      utterance.lang = language;
      utterance.rate = speed;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onstart = () => {
        if (runId !== runIdRef.current) return;
        setPlaying(true);
        setPaused(false);
        setAudioMessage(`Đang phát · English (${voiceType})`);
      };
      utterance.onend = () => {
        if (runId !== runIdRef.current) return;
        setPlaying(false);
        setPaused(false);
        setAudioMessage("Đã phát xong.");
      };
      utterance.onerror = event => {
        if (runId !== runIdRef.current) return;
        if (event.error === "canceled" || event.error === "interrupted") return;
        setPlaying(false);
        setPaused(false);
        setAudioMessage("Không thể phát âm thanh. Bạn hãy thử lại.");
      };
      window.speechSynthesis.speak(utterance);
    }, START_DELAY);
  }

  function pauseAudio() {
    if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setPaused(true);
      setPlaying(false);
      setAudioMessage("Đã tạm dừng.");
    }
  }

  function goTo(index: number) {
    if (index < 0 || index >= total) return;
    stopAudio();
    setCurrentIndex(index);
  }

  function resetAnswer() {
    setAnswer("");
    setChecked(false);
    setShowAnswer(false);
    window.requestAnimationFrame(() => wordInputRefs.current[0]?.focus({ preventScroll: true }));
  }

  async function toggleFullscreen() {
    const root = document.querySelector(".practice-page.practice-focus-mode");
    try {
      if (!document.fullscreenElement && root instanceof HTMLElement) {
        await root.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (error) {
      console.warn("Không thể chuyển chế độ toàn màn hình:", error);
      setAudioMessage("Trình duyệt không hỗ trợ chế độ toàn màn hình.");
    }
  }

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  useEffect(() => {
    if (autoSpeak && currentIndex > 0) playAnswer();
    // Chỉ tự phát khi chuyển sang câu tiếp theo, không tự phát lúc mở bài.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  async function openVocabularyPicker(word: string) {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setVocabularySaveMessage("Vui lòng đăng nhập để lưu từ vựng.");
      return;
    }
    setSelectedWord(word);
    setNewWordIpa("");
    setNewWordMeaning("");
    setVocabularySaveMessage("");
    try {
      const topicsSnapshot = await getDocs(
        collection(db, "users", currentUser.uid, "vocabularyTopics")
      );
      const options = topicsSnapshot.docs.map(item => ({
        id: item.id,
        name: String(item.data().name ?? "Chủ đề chưa đặt tên"),
      }));
      setVocabularyTopics(options);
      setTargetTopicId(options[0]?.id ?? "");
      setShowVocabularyModal(true);
    } catch (error) {
      console.error("Không thể tải danh sách từ vựng:", error);
      setVocabularySaveMessage("Không thể tải danh sách từ vựng. Vui lòng thử lại.");
    }
  }

  async function saveSelectedWordToVocabulary() {
    const currentUser = auth.currentUser;
    if (!currentUser || !targetTopicId || !selectedWord.trim()) return;
    setSavingVocabularyWord(true);
    setVocabularySaveMessage("");
    try {
      const wordsRef = collection(
        db, "users", currentUser.uid, "vocabularyTopics", targetTopicId, "words"
      );
      const existing = await getDocs(wordsRef);
      const duplicate = existing.docs.some(item =>
        String(item.data().english ?? "").trim().toLocaleLowerCase() === selectedWord.trim().toLocaleLowerCase()
      );
      if (duplicate) {
        setVocabularySaveMessage("Từ này đã có trong danh sách được chọn.");
        return;
      }
      await addDoc(wordsRef, {
        english: selectedWord.trim(),
        ipa: newWordIpa.trim(),
        meaning: newWordMeaning.trim(),
        remembered: false,
        createdAt: serverTimestamp(),
        source: "unit-practice",
        sourceUnit: unit.unitNumber,
      });
      setVocabularySaveMessage("Đã thêm từ vào danh sách từ vựng!");
      window.setTimeout(() => setShowVocabularyModal(false), 900);
    } catch (error) {
      console.error("Không thể lưu từ vựng:", error);
      setVocabularySaveMessage("Lưu từ thất bại. Vui lòng kiểm tra kết nối và quyền Firestore.");
    } finally {
      setSavingVocabularyWord(false);
    }
  }

  // Phím tắt một phím: giữ/bấm Ctrl để phát âm, bấm Alt để hiện/ẩn đáp án.
  useEffect(() => {
    function handleGlobalShortcuts(event: KeyboardEvent) {
      if (showSummary || showSettings || showVocabularyModal || showQuestionMap) return;
      if (event.repeat || event.metaKey) return;

      const target = event.target;
      const isEditable = target instanceof HTMLElement &&
        (target.isContentEditable || target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" || target.tagName === "SELECT");

      if (event.key === "Control" && !event.altKey) {
        event.preventDefault();
        playAnswer();
        return;
      }

      if (event.key === "Alt" && !event.ctrlKey) {
        event.preventDefault();
        setShowAnswer(value => !value);
        return;
      }

      if (isEditable || event.altKey || event.ctrlKey) return;

      if (event.key === "Enter") {
        event.preventDefault();
        advancePractice();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(currentIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (currentIndex === total - 1) setShowSummary(true);
        else goTo(currentIndex + 1);
      }
    }

    window.addEventListener("keydown", handleGlobalShortcuts);
    return () => window.removeEventListener("keydown", handleGlobalShortcuts);
  }, [currentIndex, total, showSummary, showSettings, showVocabularyModal, showQuestionMap, checked, showAnswer, playing, chunkIndex, hideVietnamese, answer]);

  const progress = total > 0 ? ((currentIndex + 1) / total) * 100 : 0;
  const attemptedCount = Object.keys(checkedResults).length;
  const correctCount = Object.values(checkedResults).filter(Boolean).length;
  const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

  useEffect(() => {
    if (total > 0) updateChecklistStatus(unit.unitNumber, "Đang học");
  }, [unit.unitNumber, total]);

  useEffect(() => {
    if (showSummary && attemptedCount === total && total > 0) {
      updateChecklistStatus(unit.unitNumber, "Đã học");
    }
  }, [showSummary, attemptedCount, total, unit.unitNumber]);

  if (!sentence) return <div className="practice-message">Unit này chưa có câu hỏi.</div>;

  function handleCheck() {
    setChecked(true);
    // Các bước cụm từ chỉ là phần học trước; chỉ ghi kết quả khi làm cả câu.
    if (isChunkStage || !hasTypedAnswer) return;
    if (!Object.prototype.hasOwnProperty.call(checkedResults, currentIndex)) {
      recordStudyAttempt();
    }
    setCheckedResults((current) => {
      const next = { ...current, [currentIndex]: isCorrect };
      saveUnitPracticeProgress(unit.unitNumber, next);
      return next;
    });
  }

  function advancePractice() {
    if (!checked && !showAnswer) {
      handleCheck();
      return;
    }
    if (isChunkStage) {
      stopAudio();
      const isLastChunkInStage = chunkIndex >= activeStageChunks.length - 1;
      if (!isLastChunkInStage) {
        setChunkIndex(index => index + 1);
      } else if (difficulty === "basic" && practiceStage === "vocabulary" && fragmentChunks.length > 0) {
        setPracticeStage("fragment");
        setChunkIndex(0);
      } else {
        setPracticeStage("sentence");
        setChunkIndex(0);
      }
      setAnswer("");
      setChecked(false);
      setShowAnswer(false);
      window.requestAnimationFrame(() => wordInputRefs.current[0]?.focus({ preventScroll: true }));
      return;
    }
    if (currentIndex === total - 1) setShowSummary(true);
    else goTo(currentIndex + 1);
  }

  function restartUnit() {
    stopAudio();
    setCurrentIndex(0);
    setChunkIndex(0);
    setPracticeStage(getInitialPracticeStage(difficulty, vocabularyChunks, fragmentChunks));
    setAnswer("");
    setChecked(false);
    setShowAnswer(false);
    setCheckedResults({});
    saveUnitPracticeProgress(unit.unitNumber, {});
    setShowSummary(false);
  }



  return (
    <div className="practice-page practice-focus-mode">
      <header className="practice-focus-header">
        <button className="practice-back-button" type="button" onClick={() => {
          stopAudio();
          onBack();
        }}>
          <ArrowLeft size={18} /> <span>Danh sách Unit</span>
        </button>

        <div className="practice-focus-title">
          <div className="practice-breadcrumb">ATI ENGLISH <span>/</span> LUYỆN TẬP CÂU <span>/</span> UNIT {unit.unitNumber}</div>
          <h2>{unit.title}</h2>
        </div>

        <div className="practice-header-progress">
          <div><strong>Câu {currentIndex + 1}</strong><span> / {total}</span></div>
          <div className="practice-header-track" role="progressbar" aria-valuenow={currentIndex + 1} aria-valuemin={1} aria-valuemax={total}>
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="practice-header-done">Đã làm <strong>{attemptedCount}</strong> câu</div>
        <button className={`practice-map-toggle ${showQuestionMap ? "active" : ""}`} type="button" onClick={() => setShowQuestionMap(value => !value)} aria-label="Hiện danh sách câu hỏi" title="Danh sách câu hỏi">
          <List size={20} />
        </button>
        <button className="practice-map-toggle" type="button" onClick={() => setShowSettings(true)} aria-label="Cài đặt luyện tập" title="Cài đặt">
          <Settings2 size={20} />
        </button>
        <button className="practice-map-toggle" type="button" onClick={toggleFullscreen} aria-label={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"} title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}>
          {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
        </button>
      </header>

      {showQuestionMap && (
        <div className="practice-map-backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget) setShowQuestionMap(false);
        }}>
          <section className="practice-map-dialog" role="dialog" aria-modal="true" aria-labelledby="practice-map-title">
            <div className="practice-map-dialog-head">
              <div>
                <h2 id="practice-map-title">Mục lục bài học</h2>
                <p>{attemptedCount}/{total} câu đã làm</p>
              </div>
              <button type="button" className="practice-map-close" onClick={() => setShowQuestionMap(false)} aria-label="Đóng mục lục"><X size={20}/></button>
            </div>
            <div className="practice-map-dialog-list">
              {unit.sentences.map((item, index) => {
                const result = checkedResults[index];
                const current = index === currentIndex;
                return (
                  <div key={item.id ?? index} className={`practice-map-row ${current ? "current" : ""} ${result === true ? "correct" : result === false ? "incorrect" : ""}`}>
                    <button type="button" className="practice-map-row-main" onClick={() => { goTo(index); setShowQuestionMap(false); }} aria-current={current ? "step" : undefined}>
                      <span className="practice-map-row-status">
                        {result === true ? <CheckCircle2 size={17}/> : <b>{index + 1}</b>}
                      </span>
                      <span className="practice-map-row-copy">
                        <strong>{item.english}</strong>
                        <small>{item.vietnamese}</small>
                      </span>
                      {current && <span className="practice-map-row-current-label">Đang học</span>}
                    </button>
                    <button type="button" className="practice-map-row-audio" aria-label={`Phát âm câu ${index + 1}`} title="Phát âm" onClick={() => {
                      if (!("speechSynthesis" in window)) return;
                      window.speechSynthesis.cancel();
                      const utterance = new SpeechSynthesisUtterance(item.english);
                      const language = voiceType === "US" ? "en-US" : "en-GB";
                      const voice = voicesRef.current.find(candidate => candidate.lang.toLowerCase() === language.toLowerCase())
                        || voicesRef.current.find(candidate => candidate.lang.toLowerCase().startsWith(language.slice(0, 2)));
                      utterance.voice = voice || null;
                      utterance.lang = language;
                      utterance.rate = speed;
                      window.speechSynthesis.speak(utterance);
                    }}><Volume2 size={18}/></button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      <main className="practice-focus-stage">
        <div className="practice-focus-topline">
          <div className="practice-focus-heading-tools">
            <span className="practice-focus-level">LUYỆN DỊCH CÂU</span>
          </div>
          <div className="practice-focus-stats">
            <span><strong>{correctCount}</strong><small>CHÍNH XÁC</small></span>
            <span><strong>{attemptedCount > 0 ? accuracy : "—"}{attemptedCount > 0 ? "%" : ""}</strong><small>ĐỘ CHÍNH XÁC</small></span>
          </div>
        </div>

        <section className="practice-focus-card" style={{ "--practice-font-scale": fontScale / 100 } as import("react").CSSProperties}>
          {(hideVietnamese || showTranslationPrompt || isChunkStage) && (
            <div className="practice-focus-prompt-label">
              {hideVietnamese ? "NGHE CÂU TIẾNG ANH VÀ NHẬP LẠI" : isChunkStage ? `${practiceStage === "fragment" ? "HỌC MẢNH CÂU" : "HỌC TỪ VỰNG"} ${chunkIndex + 1}/${activeStageChunks.length}` : "DỊCH CÂU SAU SANG TIẾNG ANH"}
            </div>
          )}
          {showTranslationPrompt && (
            <div className="practice-focus-prompt">
              {isChunkStage ? activeChunk?.meaning : sentence.vietnamese}
            </div>
          )}
          {isChunkStage && activeChunk && (
            <div className="practice-chunk-context">
              <span>CỤM TỪ CẦN HỌC</span>
              <strong>{activeChunk.phrase}</strong>
            </div>
          )}
          <div className="practice-focus-divider" />

          {showTranslationPrompt && (vocabularyChunks.length > 0 || fragmentChunks.length > 0) && (
            <div className="practice-chunk-progress" aria-live="polite">
              {isChunkStage ? `${practiceStage === "fragment" ? "Mảnh câu" : "Từ vựng"} ${chunkIndex + 1}/${activeStageChunks.length} · ${difficulty === "basic" && practiceStage === "vocabulary" && fragmentChunks.length ? "Tiếp theo: mảnh câu" : "Sau đó luyện toàn bộ câu"}` : "Bước cuối · Nhập toàn bộ câu"}
            </div>
          )}
          {checked && isCorrect && !isChunkStage ? (
            <div className="practice-correct-analysis" aria-live="polite">
              <div className="practice-correct-analysis-words">
                {(sentence.wordAnalysis?.length
                  ? sentence.wordAnalysis
                  : targetAnswer.trim().split(/\s+/).map(text => ({ text, ipa: "", partOfSpeech: "Từ loại khác" }))
                ).map((word, index) => (
                  <div className={`practice-analysis-word ${getWordAnalysisTone(word.partOfSpeech)}`} key={`${index}-${word.text}`}>
                    <span className="practice-analysis-ipa">{word.ipa || " "}</span>
                    <span className="practice-analysis-token">{word.text}</span>
                    <span className="practice-analysis-underline" />
                    <span className="practice-analysis-pos">{word.partOfSpeech}</span>
                  </div>
                ))}
              </div>
              <div className="practice-analysis-translation">{sentence.vietnamese}</div>
              <div className="practice-analysis-success"><CheckCircle2 size={17} /> Chính xác</div>
            </div>
          ) : (
          <div className="practice-focus-input-wrap practice-letter-input-wrap practice-word-slots-wrap">
            <label id="practice-sentence-answer-label">
              {isChunkStage ? (practiceStage === "fragment" ? "NHẬP LẠI MẢNH CÂU" : "NHẬP LẠI TỪ VỰNG") : hideVietnamese ? "NHẬP LẠI CÂU BẠN NGHE ĐƯỢC" : "CÂU TRẢ LỜI TIẾNG ANH"}
            </label>
            <div className="practice-word-slots" role="group" aria-labelledby="practice-sentence-answer-label">
              {targetWords.map((targetWord: string, index: number) => {
                const leadingPunctuation = targetWord.match(/^[^a-z0-9]+/i)?.[0] ?? "";
                const trailingPunctuation = targetWord.match(/[^a-z0-9]+$/i)?.[0] ?? "";
                const cleanTarget = targetWord.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "") || targetWord;
                const typedWord = typedWords[index] ?? "";
                const clean = (value: string) => normalizeText(value.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, ""));
                const wordIsCorrect = clean(typedWord) === clean(targetWord) && Boolean(typedWord);
                const wordState = checked ? (wordIsCorrect ? "is-word-correct" : "is-word-incorrect") : "";
                return (
                  <span className="practice-word-slot-group" key={`${index}-${targetWord}`}>
                    {leadingPunctuation && <span className="practice-word-slot-punctuation">{leadingPunctuation}</span>}
                    <input
                      ref={element => { wordInputRefs.current[index] = element; }}
                      className={`practice-word-slot ${wordState}`}
                      style={{ width: `calc(${Math.max(2, cleanTarget.length)}ch + .55em)` }}
                      value={typedWord}
                      onChange={event => {
                        const entered = event.target.value;
                        const parts = entered.trim().split(/\s+/).filter(Boolean);
                        const nextWords = answer ? answer.split(" ") : [];
                        if (parts.length > 1) {
                          // Pasting a phrase/sentence replaces the remaining slots so
                          // stale words from an earlier attempt cannot survive the paste.
                          for (let clearIndex = index; clearIndex < targetWords.length; clearIndex += 1) {
                            nextWords[clearIndex] = "";
                          }
                          parts.forEach((part, partIndex) => {
                            if (index + partIndex < targetWords.length) nextWords[index + partIndex] = part;
                          });
                          setAnswer(nextWords.join(" ").trimEnd());
                          const nextIndex = Math.min(index + parts.length, targetWords.length - 1);
                          wordInputRefs.current[nextIndex]?.focus();
                        } else {
                          nextWords[index] = entered.replace(/\s/g, "");
                          setAnswer(nextWords.join(" ").trimEnd());
                        }
                        setChecked(false);
                        setShowAnswer(false);
                      }}
                      onKeyDown={event => {
                        if (event.nativeEvent.isComposing) return;
                        if (event.key === " " || event.key === "Spacebar") {
                          event.preventDefault();
                          wordInputRefs.current[Math.min(index + 1, targetWords.length - 1)]?.focus();
                        } else if (
                          event.key === "Backspace" &&
                          index > 0 &&
                          (event.currentTarget.selectionStart === 0 || !typedWord)
                        ) {
                          event.preventDefault();
                          const previousInput = wordInputRefs.current[index - 1];
                          previousInput?.focus();
                          const previousLength = previousInput?.value.length ?? 0;
                          previousInput?.setSelectionRange(previousLength, previousLength);
                        } else if (event.key === "Enter") {
                          event.preventDefault();
                          advancePractice();
                        } else if (event.key === "ArrowLeft" && event.currentTarget.selectionStart === 0 && index > 0) {
                          wordInputRefs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowRight" && event.currentTarget.selectionStart === typedWord.length && index < targetWords.length - 1) {
                          wordInputRefs.current[index + 1]?.focus();
                        }
                      }}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-label={`Từ thứ ${index + 1} trong câu trả lời`}
                    />
                    {trailingPunctuation && <span className="practice-word-slot-punctuation">{trailingPunctuation}</span>}
                  </span>
                );
              })}
            </div>
          </div>
          )}


          {showAnswer && (
            <div className="practice-answer-panel" role="dialog" aria-label="Đáp án câu tiếng Anh">
              <button type="button" className="practice-answer-panel-close" onClick={() => setShowAnswer(false)} aria-label="Đóng đáp án" title="Đóng">
                <X size={19} />
              </button>
              <div className="practice-answer-panel-label">
                {isChunkStage ? (practiceStage === "fragment" ? "ĐÁP ÁN MẢNH CÂU" : "ĐÁP ÁN TỪ VỰNG") : "ĐÁP ÁN THAM KHẢO"}
              </div>
              {!isChunkStage ? (
                <div className="practice-answer-analysis-words">
                  {(sentence.wordAnalysis?.length
                    ? sentence.wordAnalysis
                    : activeTargetAnswer.trim().split(/\s+/).map((text: string) => ({ text, ipa: "", partOfSpeech: "Từ loại khác" }))
                  ).map((word: { text: string; ipa: string; partOfSpeech: string }, index: number) => {
                    const cleanWord = word.text.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "");
                    return (
                      <div className={`practice-analysis-word ${getWordAnalysisTone(word.partOfSpeech)}`} key={`answer-${index}-${word.text}`}>
                        <span className="practice-analysis-ipa">{showIpa ? (word.ipa || " ") : " "}</span>
                        <button type="button" className="practice-analysis-token practice-answer-token-button" onClick={() => cleanWord && openVocabularyPicker(cleanWord)} title={cleanWord ? `Thêm "${cleanWord}" vào Từ vựng của tôi` : undefined}>
                          {word.text}
                        </button>
                        <span className="practice-analysis-underline" />
                        <span className="practice-analysis-pos">{word.partOfSpeech || "Từ loại khác"}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <h3 className="practice-selectable-answer">
                  {activeTargetAnswer.split(/(\s+)/).map((part: string, index: number) => {
                    if (!part.trim()) return <span key={index}>{part}</span>;
                    const cleanWord = part.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "");
                    if (!cleanWord) return <span key={index}>{part}</span>;
                    const punctuationStart = part.match(/^[^A-Za-z]+/)?.[0] ?? "";
                    const punctuationEnd = part.match(/[^A-Za-z]+$/)?.[0] ?? "";
                    return <span key={index}>{punctuationStart}<button type="button" className="practice-word-pick" onClick={() => openVocabularyPicker(cleanWord)} title={`Thêm "${cleanWord}" vào Từ vựng của tôi`}>{cleanWord}</button>{punctuationEnd}</span>;
                  })}
                </h3>
              )}
              <div className="practice-answer-panel-translation">{sentence.vietnamese}</div>
              {!isChunkStage && <p className="practice-word-pick-hint">Nhấn vào từ bạn chưa biết để thêm vào Từ vựng của tôi.</p>}
              {showIpa && !isChunkStage && sentence.ipa && <p className="practice-answer-panel-full-ipa"><strong>IPA cả câu:</strong> {sentence.ipa}</p>}
            </div>
          )}
        </section>

        <div className="practice-focus-controls">
          <button className="practice-round-nav" type="button" onClick={() => goTo(currentIndex - 1)} disabled={currentIndex === 0} aria-label="Câu trước"><ArrowLeft size={20} /></button>
          <button className="practice-focus-action listen" type="button" onClick={playing ? pauseAudio : playAnswer}>
            <kbd>Ctrl</kbd>{playing ? <Pause size={18} /> : <Volume2 size={18} />} <span>{playing ? "Tạm dừng" : paused ? "Nghe tiếp" : "Phát âm"}</span>
          </button>
          <button className="practice-focus-action" type="button" onClick={() => setShowAnswer(value => !value)}><kbd>Alt</kbd>{showAnswer ? <EyeOff size={18} /> : <Eye size={18} />} <span>{showAnswer ? "Ẩn đáp án" : "Hiện đáp án"}</span></button>
          <button className="practice-focus-action" type="button" onClick={resetAnswer}><RotateCcw size={18} /><span>Làm lại</span></button>
          <button className="practice-focus-action primary" type="button" onClick={advancePractice}>
            <kbd>Enter</kbd><span>{!checked && !showAnswer ? "Kiểm tra" : isChunkStage ? (chunkIndex < activeStageChunks.length - 1 ? "Tiếp tục" : difficulty === "basic" && practiceStage === "vocabulary" && fragmentChunks.length ? "Sang mảnh câu" : "Luyện cả câu") : currentIndex === total - 1 ? "Hoàn thành" : "Tiếp tục"}</span> <ArrowRight size={18} />
          </button>
          <button className="practice-round-nav" type="button" onClick={() => currentIndex === total - 1 ? setShowSummary(true) : goTo(currentIndex + 1)} aria-label="Câu tiếp theo"><ArrowRight size={20} /></button>
        </div>
        <span className="practice-focus-audio-status" aria-live="polite">{audioMessage}</span>
      </main>

      {showSettings && (
        <div className="practice-settings-backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget) setShowSettings(false);
        }}>
          <section className="practice-settings-modal" role="dialog" aria-modal="true" aria-labelledby="practice-settings-title">
            <div className="practice-settings-head">
              <h2 id="practice-settings-title">Cài đặt luyện tập</h2>
              <button type="button" onClick={() => setShowSettings(false)} aria-label="Đóng cài đặt"><X size={20}/></button>
            </div>
            <label className="practice-settings-section-label">Độ khó</label>
            <div className="practice-difficulty-options" role="group" aria-label="Chọn độ khó luyện tập">
              <button type="button" className={`practice-difficulty-card ${difficulty === "basic" ? "selected" : ""}`} onClick={() => {
                setDifficulty("basic");
                localStorage.setItem(DIFFICULTY_STORAGE_KEY, "basic");
                setPracticeStage(getInitialPracticeStage("basic", vocabularyChunks, fragmentChunks));
                setChunkIndex(0); setAnswer(""); setChecked(false); setShowAnswer(false); stopAudio();
              }} aria-pressed={difficulty === "basic"}>
                <span className="practice-difficulty-icon"><Star size={23}/></span>
                <span className="practice-difficulty-copy"><strong>Cơ bản</strong><small>Từ vựng → Mảnh câu → Câu hoàn chỉnh</small></span>
              </button>
              <button type="button" className={`practice-difficulty-card ${difficulty === "intermediate" ? "selected" : ""}`} onClick={() => {
                setDifficulty("intermediate");
                localStorage.setItem(DIFFICULTY_STORAGE_KEY, "intermediate");
                setPracticeStage(getInitialPracticeStage("intermediate", vocabularyChunks, fragmentChunks));
                setChunkIndex(0); setAnswer(""); setChecked(false); setShowAnswer(false); stopAudio();
              }} aria-pressed={difficulty === "intermediate"}>
                <span className="practice-difficulty-icon"><TrendingUp size={23}/></span>
                <span className="practice-difficulty-copy"><strong>Trung cấp</strong><small>Từ vựng → Câu hoàn chỉnh</small></span>
              </button>
              <button type="button" className={`practice-difficulty-card ${difficulty === "advanced" ? "selected" : ""}`} onClick={() => {
                setDifficulty("advanced");
                localStorage.setItem(DIFFICULTY_STORAGE_KEY, "advanced");
                setPracticeStage("sentence");
                setChunkIndex(0); setAnswer(""); setChecked(false); setShowAnswer(false); stopAudio();
              }} aria-pressed={difficulty === "advanced"}>
                <span className="practice-difficulty-icon"><Flame size={23}/></span>
                <span className="practice-difficulty-copy"><strong>Nâng cao</strong><small>Câu hoàn chỉnh</small></span>
              </button>
            </div>
            <label className="practice-settings-section-label">Tốc độ phát</label>
            <div className="practice-settings-speed" role="group" aria-label="Tốc độ phát">
              {[0.5, 0.8, 1, 2].map(value => (
                <button key={value} type="button" className={speed === value ? "active" : ""} onClick={() => { stopAudio(); setSpeed(value); }}>{value}×</button>
              ))}
            </div>
            <div className="practice-settings-options">
              <label className="practice-settings-option">
                <span><Volume2 size={18}/> Tự động phát âm khi chuyển câu</span>
                <input type="checkbox" checked={autoSpeak} onChange={event => setAutoSpeak(event.target.checked)} />
              </label>
              <label className="practice-settings-option">
                <span><Eye size={18}/> Hiển thị phiên âm IPA</span>
                <input type="checkbox" checked={showIpa} onChange={event => setShowIpa(event.target.checked)} />
              </label>
              <label className="practice-settings-option">
                <span><EyeOff size={18}/> Ẩn tiếng Việt (nghe và nhập lại)</span>
                <input type="checkbox" checked={hideVietnamese} onChange={event => {
                  setHideVietnamese(event.target.checked);
                  setChunkIndex(0);
                  setAnswer("");
                  setChecked(false);
                  setShowAnswer(false);
                  stopAudio();
                }} />
              </label>
            </div>
            <label className="practice-settings-section-label">Giọng đọc</label>
            <div className="practice-settings-voice">
              <button type="button" className={voiceType === "US" ? "active" : ""} onClick={() => { stopAudio(); setVoiceType("US"); }}>English (US)</button>
              <button type="button" className={voiceType === "UK" ? "active" : ""} onClick={() => { stopAudio(); setVoiceType("UK"); }}>English (UK)</button>
            </div>
            <div className="practice-settings-font">
              <strong>Cỡ chữ</strong>
              <div>
                <button type="button" onClick={() => setFontScale(value => Math.max(80, value - 10))} disabled={fontScale <= 80}>−A</button>
                <b>{fontScale}%</b>
                <button type="button" onClick={() => setFontScale(value => Math.min(140, value + 10))} disabled={fontScale >= 140}>+A</button>
              </div>
            </div>
            <div className="practice-settings-footer">
              <button type="button" onClick={() => {
                setSpeed(1); setVoiceType("US"); setFontScale(100); setAutoSpeak(false); setShowIpa(true); setHideVietnamese(false);
                setDifficulty("basic");
                try { localStorage.setItem(DIFFICULTY_STORAGE_KEY, "basic"); } catch { /* Keep current session setting. */ }
                setPracticeStage(getInitialPracticeStage("basic", vocabularyChunks, fragmentChunks));
                setChunkIndex(0); setAnswer(""); setChecked(false); setShowAnswer(false); stopAudio();
              }}>Đặt lại cài đặt gốc</button>
              <button type="button" className="primary" onClick={() => setShowSettings(false)}>Xong</button>
            </div>
          </section>
        </div>
      )}

      {showVocabularyModal && (
        <div className="practice-vocabulary-backdrop" role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setShowVocabularyModal(false);
          }}>
          <section className="practice-vocabulary-modal" role="dialog" aria-modal="true"
            aria-labelledby="practice-vocabulary-title">
            <div className="practice-vocabulary-modal-head">
              <div>
                <span className="practice-vocabulary-eyebrow">MY VOCABULARY</span>
                <h2 id="practice-vocabulary-title">Thêm vào Từ vựng của tôi</h2>
                <p>Chọn danh sách muốn lưu từ này.</p>
              </div>
              <button type="button" className="practice-vocabulary-close"
                onClick={() => setShowVocabularyModal(false)} aria-label="Đóng">
                <X size={19}/>
              </button>
            </div>
            <label className="practice-vocabulary-field">
              <span>Từ tiếng Anh</span>
              <input
                value={selectedWord}
                onChange={event => {
                  setSelectedWord(event.target.value);
                  setVocabularySaveMessage("");
                }}
                placeholder="Nhập từ tiếng Anh..."
                autoFocus
              />
            </label>
            <label className="practice-vocabulary-field">
              <span>Chọn danh sách từ vựng *</span>
              <select value={targetTopicId} onChange={event => setTargetTopicId(event.target.value)}>
                {vocabularyTopics.length === 0 && <option value="">Chưa có danh sách</option>}
                {vocabularyTopics.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
              </select>
            </label>
            <label className="practice-vocabulary-field">
              <span>Phiên âm IPA (có thể bổ sung sau)</span>
              <input value={newWordIpa} onChange={event => setNewWordIpa(event.target.value)}
                placeholder="/.../" />
            </label>
            <label className="practice-vocabulary-field">
              <span>Nghĩa tiếng Việt (có thể bổ sung sau)</span>
              <input value={newWordMeaning} onChange={event => setNewWordMeaning(event.target.value)}
                placeholder="Nhập nghĩa tiếng Việt..." />
            </label>
            {vocabularySaveMessage && (
              <p className={`practice-vocabulary-message ${vocabularySaveMessage.startsWith("Đã thêm") ? "success" : ""}`}>
                {vocabularySaveMessage}
              </p>
            )}
            {vocabularyTopics.length === 0 && (
              <p className="practice-vocabulary-empty">Bạn chưa tạo danh sách từ vựng nào. Hãy tạo một Unit trong mục Từ vựng của tôi trước nhé.</p>
            )}
            <div className="practice-vocabulary-actions">
              <button type="button" className="practice-vocabulary-cancel"
                onClick={() => setShowVocabularyModal(false)}>Hủy</button>
              <button type="button" className="practice-vocabulary-save"
                disabled={!targetTopicId || !selectedWord.trim() || savingVocabularyWord}
                onClick={saveSelectedWordToVocabulary}>
                <BookmarkPlus size={17}/>{savingVocabularyWord ? "Đang lưu..." : "Thêm vào danh sách"}
              </button>
            </div>
          </section>
        </div>
      )}

      {showSummary && (
        <div className="practice-summary-backdrop" role="presentation">
          <section className="practice-summary-modal" role="dialog" aria-modal="true" aria-labelledby="practice-summary-title">
            <div className="practice-summary-icon"><CheckCircle2 size={27}/></div>
            <span className="practice-summary-eyebrow">UNIT COMPLETION</span>
            <h2 id="practice-summary-title">Bạn đã đi hết Unit này!</h2>
            <p>Đây là kết quả luyện tập trong phiên hiện tại.</p>
            <div className="practice-summary-score">
              <strong>{accuracy}%</strong>
              <span>Tỷ lệ chính xác</span>
            </div>
            <div className="practice-summary-stats">
              <div><strong>{total}</strong><span>Tổng số câu</span></div>
              <div><strong>{attemptedCount}</strong><span>Đã làm</span></div>
              <div><strong>{correctCount}</strong><span>Chính xác</span></div>
            </div>
            <div className="practice-summary-actions">
              <button type="button" className="practice-summary-secondary" onClick={() => setShowSummary(false)}>Xem lại câu hỏi</button>
              <button type="button" className="practice-summary-primary" onClick={restartUnit}><RotateCcw size={15}/> Luyện lại Unit</button>
              <button type="button" className="practice-summary-primary" onClick={() => { stopAudio(); setShowSummary(false); onBack(); }}>Về danh sách Unit</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default UnitPractice;
