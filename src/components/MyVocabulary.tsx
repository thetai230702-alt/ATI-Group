
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import "./MyVocabulary.css";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  BookPlus,
  Volume2,
  Plus,
  Trash2,
  Pencil,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Layers,
  Keyboard,
  ListChecks,
  BookOpen,
  ArrowLeft,
  Search,
  Settings,
  Headphones,
  Play,
  Pause,
} from "lucide-react";

import { auth, db } from "../firebase";
import { recordLearningActivity } from "../services/learningActivity";

type StudyMode = "flashcard" | "typing" | "quiz";

interface VocabularyTopic {
  id: string;
  name: string;
  description: string;
  createdAt?: unknown;
}

interface VocabularyWord {
  id: string;
  english: string;
  ipa: string;
  meaning: string;
  remembered: boolean;
}

const COLORS = {
  primary: "#4AAE21",
  primaryLight: "#EDF5FF",
  text: "#283A20",
  muted: "#7F9177",
  border: "#E8E9F1",
  background: "#F8F9FD",
  green: "#16A36A",
  red: "#E05260",
};

const buttonStyle = (
  background: string,
  color = "#FFFFFF"
): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  padding: "10px 15px",
  border: "none",
  borderRadius: 11,
  background,
  color,
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
});

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 11,
  outline: "none",
  fontSize: 14,
  boxSizing: "border-box",
  background: "#FFFFFF",
  color: COLORS.text,
};

const cardStyle: React.CSSProperties = {
  background: "#FFFFFF",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 16,
  padding: 20,
};

function MyVocabulary({ language = "vi" }: { language?: "vi" | "en" }) {
  const user = auth.currentUser;

  const [topics, setTopics] = useState<VocabularyTopic[]>([]);
  const [selectedTopic, setSelectedTopic] =
    useState<VocabularyTopic | null>(null);

  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [topicName, setTopicName] = useState("");
  const [topicDescription, setTopicDescription] = useState("");
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);

  const [english, setEnglish] = useState("");
  const [ipa, setIpa] = useState("");
  const [meaning, setMeaning] = useState("");
  const [editingWordId, setEditingWordId] = useState<string | null>(null);

  const [bulkText, setBulkText] = useState("");
  const [showBulkForm, setShowBulkForm] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "learning" | "remembered">("all");
  const [voiceType, setVoiceType] = useState<"US" | "UK">("US");
  const [speechSpeed, setSpeechSpeed] = useState(0.9);
  const [listeningRepeat, setListeningRepeat] = useState(3);
  const [listeningLoop, setListeningLoop] = useState(false);
  const [listeningContent, setListeningContent] = useState<"english" | "both">("both");
  const [listeningScope, setListeningScope] = useState<"single" | "unit">("unit");
  const [listeningIndex, setListeningIndex] = useState(0);
  const [listeningVoiceType, setListeningVoiceType] = useState<"US" | "UK">("US");
  const [listeningSpeed, setListeningSpeed] = useState(0.9);
  const [listeningPaused, setListeningPaused] = useState(false);
  const [listeningActive, setListeningActive] = useState(false);
  const [listeningNotice, setListeningNotice] = useState("");
  const [listenRunKey, setListenRunKey] = useState(0);
  const [showListening, setShowListening] = useState(false);
  const [showListeningSettings, setShowListeningSettings] = useState(false);
  const [studyMode, setStudyMode] = useState<StudyMode>("flashcard");
  const [studyIndex, setStudyIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showStudy, setShowStudy] = useState(false);
  const [showStudySettings, setShowStudySettings] = useState(false);
  const [studySettings, setStudySettings] = useState(() => {
    try {
      const saved = localStorage.getItem("english-master-vocabulary-study-settings");
      return { speakOnFlip: false, speakOnCorrect: true, ...(saved ? JSON.parse(saved) : {}) };
    } catch {
      return { speakOnFlip: false, speakOnCorrect: true };
    }
  });

  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState("");
  const [quizResult, setQuizResult] = useState<boolean | null>(null);

  const userId = user?.uid;

  const topicCollection = useMemo(() => {
    if (!userId) return null;
    return collection(db, "users", userId, "vocabularyTopics");
  }, [userId]);

  // Theo dõi danh sách chủ đề của tài khoản hiện tại
  useEffect(() => {
    if (!topicCollection) {
      setTopics([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const topicQuery = query(topicCollection, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      topicQuery,
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          name: item.data().name ?? "",
          description: item.data().description ?? "",
          createdAt: item.data().createdAt,
        }));

        setTopics(data);
        setLoading(false);
      },
      (err) => {
        console.error("Lỗi tải chủ đề:", err);
        setError("Không thể tải chủ đề. Vui lòng kiểm tra Firestore Rules.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [topicCollection]);

  // Theo dõi từ vựng trong chủ đề đang chọn
  useEffect(() => {
    if (!userId || !selectedTopic) {
      setWords([]);
      return;
    }

    const wordsRef = collection(
      db,
      "users",
      userId,
      "vocabularyTopics",
      selectedTopic.id,
      "words"
    );

    const unsubscribe = onSnapshot(
      query(wordsRef, orderBy("english", "asc")),
      (snapshot) => {
        const data: VocabularyWord[] = snapshot.docs.map((item) => ({
          id: item.id,
          english: item.data().english ?? "",
          ipa: item.data().ipa ?? "",
          meaning: item.data().meaning ?? "",
          remembered: item.data().remembered ?? false,
        }));

        setWords(data);
      },
      (err) => {
        console.error("Lỗi tải từ vựng:", err);
        setError("Không thể tải từ vựng của chủ đề này.");
      }
    );

    return unsubscribe;
  }, [userId, selectedTopic]);

  const wordsRef = useMemo(() => {
    if (!userId || !selectedTopic) return null;

    return collection(
      db,
      "users",
      userId,
      "vocabularyTopics",
      selectedTopic.id,
      "words"
    );
  }, [userId, selectedTopic]);

  const resetWordForm = () => {
    setEnglish("");
    setIpa("");
    setMeaning("");
    setEditingWordId(null);
  };

  const resetTopicForm = () => {
    setTopicName("");
    setTopicDescription("");
    setEditingTopicId(null);
    setShowTopicForm(false);
  };

  // Tạo hoặc cập nhật chủ đề
  const saveTopic = async () => {
    if (!topicCollection || !topicName.trim()) {
      setError("Vui lòng nhập tên chủ đề.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingTopicId) {
        await updateDoc(doc(topicCollection, editingTopicId), {
          name: topicName.trim(),
          description: topicDescription.trim(),
          updatedAt: serverTimestamp(),
        });

        setSelectedTopic((current) =>
          current?.id === editingTopicId
            ? {
                ...current,
                name: topicName.trim(),
                description: topicDescription.trim(),
              }
            : current
        );
      } else {
        await addDoc(topicCollection, {
          name: topicName.trim(),
          description: topicDescription.trim(),
          createdAt: serverTimestamp(),
        });
      }

      resetTopicForm();
    } catch (err) {
      console.error(err);
      setError("Không thể lưu chủ đề. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  const editTopic = (topic: VocabularyTopic) => {
    setTopicName(topic.name);
    setTopicDescription(topic.description);
    setEditingTopicId(topic.id);
    setShowTopicForm(true);
  };

  // Xóa chủ đề và toàn bộ từ bên trong
  const removeTopic = async (topic: VocabularyTopic) => {
    if (!userId) return;

    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa chủ đề "${topic.name}" không? Toàn bộ từ vựng trong chủ đề cũng sẽ bị xóa.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      const topicWordsRef = collection(
        db,
        "users",
        userId,
        "vocabularyTopics",
        topic.id,
        "words"
      );

      const snapshot = await getDocs(topicWordsRef);

      // Firestore không tự xóa collection con khi xóa tài liệu cha.
      // Vì vậy cần xóa từng từ trước.
      for (const wordDoc of snapshot.docs) {
        await deleteDoc(wordDoc.ref);
      }

      await deleteDoc(
        doc(db, "users", userId, "vocabularyTopics", topic.id)
      );

      if (selectedTopic?.id === topic.id) {
        setSelectedTopic(null);
      }
    } catch (err) {
      console.error(err);
      setError("Không thể xóa chủ đề. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  // Thêm hoặc cập nhật một từ
  const saveWord = async () => {
    if (!wordsRef) return;

    if (!english.trim() || !meaning.trim()) {
      setError("Vui lòng nhập từ tiếng Anh và nghĩa tiếng Việt.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const data = {
        english: english.trim(),
        ipa: ipa.trim(),
        meaning: meaning.trim(),
      };

      if (editingWordId) {
        await updateDoc(doc(wordsRef, editingWordId), data);
      } else {
        await addDoc(wordsRef, {
          ...data,
          remembered: false,
          createdAt: serverTimestamp(),
        });
      }

      recordLearningActivity("my-vocabulary", editingWordId ? "word-reviewed" : "word-added", {
        itemId: editingWordId ?? data.english.toLocaleLowerCase(),
        itemLabel: data.english,
      });
      resetWordForm();
    } catch (err) {
      console.error(err);
      setError("Không thể lưu từ vựng. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  const editWord = (word: VocabularyWord) => {
    setEnglish(word.english);
    setIpa(word.ipa);
    setMeaning(word.meaning);
    setEditingWordId(word.id);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removeWord = async (word: VocabularyWord) => {
    if (!wordsRef) return;

    if (!window.confirm(`Xóa từ "${word.english}"?`)) return;

    try {
      await deleteDoc(doc(wordsRef, word.id));
    } catch (err) {
      console.error(err);
      setError("Không thể xóa từ vựng.");
    }
  };

  // Nhập hàng loạt: English | IPA | Nghĩa tiếng Việt
  const importBulkWords = async () => {
    if (!wordsRef || !bulkText.trim()) return;

    const lines = bulkText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const parsed = lines
      .map((line) => {
        const parts = line.split("|").map((part) => part.trim());

        return {
          english: parts[0] ?? "",
          ipa: parts[1] ?? "",
          meaning: parts.slice(2).join(" | "),
        };
      })
      .filter((item) => item.english && item.meaning);

    if (parsed.length === 0) {
      setError("Không tìm thấy dòng hợp lệ. Hãy kiểm tra định dạng nhập.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      // Chia lô nhỏ để tránh giới hạn số thao tác trong một batch.
      for (let i = 0; i < parsed.length; i += 400) {
        const batchItems = parsed.slice(i, i + 400);

        await Promise.all(
          batchItems.map((item) =>
            addDoc(wordsRef, {
              ...item,
              remembered: false,
              createdAt: serverTimestamp(),
            })
          )
        );
      }

      setBulkText("");
      setShowBulkForm(false);
    } catch (err) {
      console.error(err);
      setError("Có lỗi khi nhập từ. Vui lòng kiểm tra lại dữ liệu.");
    } finally {
      setSaving(false);
    }
  };

  const toggleRemembered = async (word: VocabularyWord) => {
    if (!wordsRef) return;

    try {
      await updateDoc(doc(wordsRef, word.id), {
        remembered: !word.remembered,
      });
      recordLearningActivity("my-vocabulary", word.remembered ? "needs-practice" : "remembered", {
        itemId: word.id,
        itemLabel: word.english,
      });
    } catch (err) {
      console.error(err);
      setError("Không thể cập nhật tiến độ học.");
    }
  };

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) {
      setError("Trình duyệt của bạn không hỗ trợ phát âm.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceType === "UK" ? "en-GB" : "en-US";
    utterance.rate = speechSpeed;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find((voice) =>
      voice.lang.toLowerCase() === (voiceType === "UK" ? "en-gb" : "en-us")
    );

    if (preferredVoice) utterance.voice = preferredVoice;

    window.speechSynthesis.speak(utterance);
  }, [voiceType, speechSpeed]);

  const filteredWords = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return words;

    return words.filter((word) => {
      const matchesSearch =
        !keyword ||
        word.english.toLowerCase().includes(keyword) ||
        word.ipa.toLowerCase().includes(keyword) ||
        word.meaning.toLowerCase().includes(keyword);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "remembered" ? word.remembered : !word.remembered);
      return matchesSearch && matchesStatus;
    });
  }, [words, search, statusFilter]);

  // Chế độ học sử dụng đúng danh sách đang lọc để người học có thể ôn riêng từ chưa nhớ.
  const studyWords = filteredWords;
  const currentWord = studyWords[studyIndex];
  // Luyện nghe luôn chạy toàn bộ từ trong Unit hiện tại, không bị giới hạn bởi bộ lọc tìm kiếm.
  const listeningWords = words;
  const listeningWord = listeningWords[listeningIndex];

  // Luyện nghe là một màn hình độc lập, không thuộc chế độ Flashcard/Nhập từ/Trắc nghiệm.
  // Có thể nghe một từ hoặc tự động nghe toàn bộ Unit.
  useEffect(() => {
    if (!showListening || !listeningActive || !listeningWord || !("speechSynthesis" in window)) return;

    const synth = window.speechSynthesis;
    let cancelled = false;
    let cycle = 0;
    let gapTimer: ReturnType<typeof setTimeout> | undefined;
    setListeningNotice("");
    synth.cancel();

    const voices = synth.getVoices();
    const englishLocale = listeningVoiceType === "UK" ? "en-GB" : "en-US";
    const englishVoices = voices.filter(v => v.lang.toLowerCase() === englishLocale.toLowerCase());
    const englishVoice = englishVoices.find(v => /female|aria|jenny|ava|sara|zira|samantha/i.test(v.name)) || englishVoices[0];
    const vietnameseVoices = voices.filter(v => v.lang.toLowerCase().startsWith("vi"));
    const vietnameseVoice = vietnameseVoices.find(v => /female|hoai.?my|an|linh|google.*vi/i.test(v.name)) || vietnameseVoices[0];

    if (listeningContent === "both" && !vietnameseVoice) {
      setListeningNotice("Thiết bị chưa có giọng tiếng Việt (vi-VN). Hãy cài giọng Vietnamese trên hệ điều hành hoặc dùng trình duyệt có hỗ trợ giọng Việt.");
    }

    const schedule = (callback: () => void, delay = 500) => {
      gapTimer = setTimeout(() => { if (!cancelled) callback(); }, delay);
    };

    const finishCurrentWord = () => {
      if (cancelled) return;
      if (cycle < listeningRepeat) {
        schedule(runCycle, 650);
        return;
      }
      if (listeningScope === "single") {
        if (listeningLoop) {
          cycle = 0;
          schedule(runCycle, 800);
        } else {
          setListeningActive(false);
          setListeningPaused(false);
        }
        return;
      }
      const nextIndex = listeningIndex + 1;
      if (nextIndex < listeningWords.length) {
        schedule(() => setListeningIndex(nextIndex), 750);
      } else if (listeningLoop) {
        // Đã nghe hết Unit: quay lại từ đầu và tiếp tục vô hạn.
        schedule(() => setListeningIndex(0), 900);
      } else {
        setListeningActive(false);
        setListeningPaused(false);
      }
    };

    const speakMeaning = () => {
      if (cancelled || listeningContent !== "both") { finishCurrentWord(); return; }
      const meaningUtterance = new SpeechSynthesisUtterance(listeningWord.meaning);
      meaningUtterance.lang = "vi-VN";
      meaningUtterance.rate = Math.min(1, Math.max(0.82, listeningSpeed));
      meaningUtterance.pitch = 1;
      if (vietnameseVoice) meaningUtterance.voice = vietnameseVoice;
      meaningUtterance.onend = finishCurrentWord;
      meaningUtterance.onerror = () => {
        if (!cancelled) {
          setListeningNotice("Không phát được nghĩa tiếng Việt bằng giọng vi-VN. Hãy kiểm tra giọng tiếng Việt đã cài trên thiết bị.");
          finishCurrentWord();
        }
      };
      synth.speak(meaningUtterance);
    };

    const runCycle = () => {
      if (cancelled || cycle >= listeningRepeat) return;
      const englishUtterance = new SpeechSynthesisUtterance(listeningWord.english);
      englishUtterance.lang = englishLocale;
      englishUtterance.rate = listeningSpeed;
      englishUtterance.pitch = 1;
      if (englishVoice) englishUtterance.voice = englishVoice;
      englishUtterance.onend = () => schedule(speakMeaning, 500);
      englishUtterance.onerror = () => {
        if (!cancelled) {
          setListeningNotice("Không phát được từ tiếng Anh. Bạn thử đổi giọng US/UK hoặc tải lại trang.");
          schedule(speakMeaning, 500);
        }
      };
      if (listeningContent === "english") englishUtterance.onend = finishCurrentWord;
      synth.speak(englishUtterance);
      cycle += 1;
    };

    runCycle();
    return () => {
      cancelled = true;
      if (gapTimer) clearTimeout(gapTimer);
      synth.cancel();
    };
  }, [showListening, listeningActive, listeningIndex, listeningWord?.id, listeningWord?.english, listeningWord?.meaning,
      listeningRepeat, listeningContent, listeningScope, listeningLoop, listeningVoiceType, listeningSpeed, listenRunKey, listeningWords.length]);

  useEffect(() => {
    setStudyIndex((index) =>
      studyWords.length ? Math.min(index, studyWords.length - 1) : 0
    );
    setFlipped(false);
    setAnswer("");
    setChecked(false);
    setSelectedChoice("");
    setQuizResult(null);
  }, [studyWords.length, search, statusFilter]);

  const nextWord = () => {
    setStudyIndex((index) =>
      studyWords.length ? (index + 1) % studyWords.length : 0
    );
    setFlipped(false);
    setAnswer("");
    setChecked(false);
    setSelectedChoice("");
    setQuizResult(null);
  };

  const previousWord = () => {
    setStudyIndex((index) =>
      studyWords.length
        ? (index - 1 + studyWords.length) % studyWords.length
        : 0
    );
    setFlipped(false);
    setAnswer("");
    setChecked(false);
    setSelectedChoice("");
    setQuizResult(null);
  };

  const shuffleStudy = () => {
    setStudyIndex(Math.floor(Math.random() * studyWords.length));
    setFlipped(false);
    setAnswer("");
    setChecked(false);
    setSelectedChoice("");
    setQuizResult(null);
  };

  const checkTypingAnswer = () => {
    setChecked(true);
    const correct = !!currentWord && answer.trim().toLowerCase() === currentWord.english.trim().toLowerCase();
    if (correct && studySettings.speakOnCorrect && currentWord) speak(currentWord.english);
  };

  const isTypingCorrect =
    currentWord &&
    answer.trim().toLowerCase() ===
      currentWord.english.trim().toLowerCase();

  const quizChoices = useMemo(() => {
    if (!currentWord) return [];

    const others = studyWords.filter(
      (word) => word.id !== currentWord.id
    );

    const shuffled = [...others].sort(() => Math.random() - 0.5);
    const options = [currentWord, ...shuffled.slice(0, 3)];

    return options.sort(() => Math.random() - 0.5);
  }, [currentWord, studyWords]);

  const selectQuizChoice = (choice: string) => {
    if (quizResult !== null || !currentWord) return;

    setSelectedChoice(choice);
    const correct = choice.trim().toLowerCase() === currentWord.english.trim().toLowerCase();
    setQuizResult(correct);
    if (correct && studySettings.speakOnCorrect) speak(currentWord.english);
  };

  const rememberedCount = words.filter((word) => word.remembered).length;

  if (!user) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", margin: 20 }}>
        <BookPlus size={36} color={COLORS.primary} />
        <h2>{language === "en" ? 'Please sign in' : 'Vui lòng đăng nhập'}</h2>
        <p style={{ color: COLORS.muted }}>
          {language === "en" ? 'Sign in to use your personal vocabulary space.' : 'Bạn cần đăng nhập để sử dụng không gian từ vựng cá nhân.'}
        </p>
      </div>
    );
  }

  return (
    <div
      className="my-vocabulary"
      style={{
        maxWidth: 1150,
        margin: "0 auto",
        padding: "24px 20px 50px",
        color: COLORS.text,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 25,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 15,
            background: COLORS.primaryLight,
            color: COLORS.primary,
            display: "grid",
            placeItems: "center",
          }}
        >
          <BookPlus size={27} />
        </div>

        <div>
          <h1 style={{ margin: 0, fontSize: 25 }}>
            {language === "en" ? 'My Vocabulary' : 'Từ vựng của tôi'}
          </h1>
          <p style={{ margin: "5px 0 0", color: COLORS.muted }}>
            {language === "en" ? 'Create your own vocabulary sets and study your way.' : 'Tạo bộ từ vựng riêng và học theo cách của bạn.'}
          </p>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: 13,
            marginBottom: 16,
            borderRadius: 10,
            background: "#FFF0F0",
            color: COLORS.red,
            fontSize: 13,
          }}
        >
          {error}
          <button
            onClick={() => setError("")}
            style={{
              float: "right",
              border: 0,
              background: "transparent",
              cursor: "pointer",
              color: COLORS.red,
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {!selectedTopic ? (
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 19 }}>
                {language === "en" ? 'Your topics' : 'Chủ đề của bạn'}
              </h2>
              <p style={{ color: COLORS.muted, fontSize: 13 }}>
                {topics.length} chủ đề từ vựng
              </p>
            </div>

            <button
              style={buttonStyle(COLORS.primary)}
              onClick={() => {
                resetTopicForm();
                setShowTopicForm(true);
              }}
            >
              <Plus size={17} />
              {language === "en" ? 'Create a topic' : 'Tạo chủ đề mới'}
            </button>
          </div>

          {showTopicForm && (
            <div style={{ ...cardStyle, marginBottom: 20 }}>
              <h3 style={{ marginTop: 0 }}>
                {editingTopicId ? "Sửa chủ đề" : "Tạo chủ đề mới"}
              </h3>

              <div style={{ display: "grid", gap: 12 }}>
                <input
                  style={inputStyle}
                  placeholder="Tên chủ đề, ví dụ: English for Banking"
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                />

                <textarea
                  style={{ ...inputStyle, minHeight: 85, resize: "vertical" }}
                  placeholder={language === "en" ? 'Topic description (optional)' : 'Mô tả chủ đề (không bắt buộc)'}
                  value={topicDescription}
                  onChange={(e) => setTopicDescription(e.target.value)}
                />

                <div style={{ display: "flex", gap: 9 }}>
                  <button
                    style={buttonStyle(COLORS.primary)}
                    onClick={saveTopic}
                    disabled={saving}
                  >
                    <Check size={16} />
                    {saving ? "Đang lưu..." : "Lưu chủ đề"}
                  </button>

                  <button
                    style={buttonStyle("#EEF0F5", COLORS.text)}
                    onClick={resetTopicForm}
                  >
                    {language === "en" ? 'Cancel' : 'Hủy'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div style={{ ...cardStyle, textAlign: "center", color: COLORS.muted }}>
              {language === "en" ? 'Loading topics...' : 'Đang tải chủ đề...'}
            </div>
          ) : topics.length === 0 ? (
            <div
              style={{
                ...cardStyle,
                textAlign: "center",
                padding: "55px 20px",
              }}
            >
              <BookOpen size={42} color={COLORS.primary} />
              <h3>{language === "en" ? 'No topics yet' : 'Chưa có chủ đề nào'}</h3>
              <p style={{ color: COLORS.muted }}>
                Hãy tạo chủ đề đầu tiên, ví dụ: English for Banking.
              </p>
              <button
                style={buttonStyle(COLORS.primary)}
                onClick={() => setShowTopicForm(true)}
              >
                <Plus size={17} />
                {language === "en" ? 'Create your first topic' : 'Tạo chủ đề đầu tiên'}
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(245px, 1fr))",
                gap: 16,
              }}
            >
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  style={{
                    ...cardStyle,
                    cursor: "pointer",
                    transition: "transform .2s",
                  }}
                  onClick={() => setSelectedTopic(topic)}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      style={{
                        width: 43,
                        height: 43,
                        borderRadius: 12,
                        background: COLORS.primaryLight,
                        color: COLORS.primary,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <BookOpen size={22} />
                    </div>

                    <div style={{ display: "flex", gap: 5 }}>
                      <button
                        title={language === "en" ? 'Edit topic' : 'Sửa chủ đề'}
                        onClick={(e) => {
                          e.stopPropagation();
                          editTopic(topic);
                        }}
                        style={{
                          border: 0,
                          background: "#F3F4F8",
                          borderRadius: 8,
                          padding: 8,
                          cursor: "pointer",
                        }}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        title="Xóa chủ đề"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTopic(topic);
                        }}
                        style={{
                          border: 0,
                          background: "#FFF0F0",
                          color: COLORS.red,
                          borderRadius: 8,
                          padding: 8,
                          cursor: "pointer",
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <h3 style={{ margin: "17px 0 7px", fontSize: 17 }}>
                    {topic.name}
                  </h3>

                  <p
                    style={{
                      color: COLORS.muted,
                      fontSize: 13,
                      minHeight: 38,
                      marginBottom: 15,
                    }}
                  >
                    {topic.description || "Chưa có mô tả"}
                  </p>

                  <div
                    style={{
                      color: COLORS.primary,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    Mở chủ đề <ChevronRight size={15} style={{ verticalAlign: "middle" }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <button
            onClick={() => {
              setSelectedTopic(null);
              setShowStudy(false);
              resetWordForm();
              setSearch("");
              setError("");
            }}
            style={{
              ...buttonStyle("#EEF0F5", COLORS.text),
              marginBottom: 18,
            }}
          >
            <ArrowLeft size={16} />
            Danh sách chủ đề
          </button>

          <div style={{ ...cardStyle, marginBottom: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 15,
              }}
            >
              <div>
                <h2 style={{ margin: "0 0 7px", fontSize: 22 }}>
                  {selectedTopic.name}
                </h2>
                <p style={{ margin: 0, color: COLORS.muted, fontSize: 13 }}>
                  {selectedTopic.description || "Bộ từ vựng cá nhân"}
                </p>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ textAlign: "center" }}>
                  <strong style={{ fontSize: 21 }}>{words.length}</strong>
                  <div style={{ fontSize: 11, color: COLORS.muted }}>Tổng số từ</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <strong style={{ fontSize: 21, color: COLORS.green }}>
                    {rememberedCount}
                  </strong>
                  <div style={{ fontSize: 11, color: COLORS.muted }}>{language === "en" ? 'Memorized' : 'Đã nhớ'}</div>
                </div>
              </div>
            </div>
            <div className="mv-topic-progress">
              <div className="mv-topic-progress-track">
                <span style={{ width: `${words.length ? (rememberedCount / words.length) * 100 : 0}%` }} />
              </div>
              <small>{words.length ? Math.round((rememberedCount / words.length) * 100) : 0}% từ vựng đã ghi nhớ</small>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 9,
              flexWrap: "wrap",
              marginBottom: 18,
            }}
          >
            <button
              style={buttonStyle(COLORS.primary)}
              onClick={() => setShowStudy(!showStudy)}
              disabled={filteredWords.length === 0}
            >
              <BookOpen size={16} />
              {showStudy ? "Đóng chế độ học" : "Bắt đầu học"}
            </button>

            <button
              style={buttonStyle("#E8F4FF", COLORS.primary)}
              onClick={() => {
                window.speechSynthesis?.cancel();
                setListeningScope("unit");
                setListeningIndex(0);
                setListeningActive(true);
                setListeningPaused(false);
                setShowListening(true);
                setShowListeningSettings(false);
                setListenRunKey(value => value + 1);
              }}
              disabled={filteredWords.length === 0}
            >
              <Headphones size={16} />
              Luyện nghe
            </button>

            <button
              style={buttonStyle("#EEEAFF", COLORS.primary)}
              onClick={() => setShowBulkForm(!showBulkForm)}
            >
              <Layers size={16} />
              Nhập nhiều từ
            </button>
          </div>

          {showStudy && studyWords.length > 0 && createPortal(
            <div className="mv-study-fullscreen" role="dialog" aria-modal="true" aria-label="Chế độ học tập">
              <div className="mv-study-fullscreen-inner">
                <div className="mv-study-stage" style={{ ...cardStyle, marginBottom: 20, width: "100%", maxWidth: 1480, margin: "0 auto" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                  marginBottom: 18,
                }}
              >
                <h3 style={{ margin: 0 }}>Chế độ học tập</h3>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  onClick={() => setShowStudySettings(value => !value)}
                  style={buttonStyle(showStudySettings ? COLORS.primary : "#F0F1F6", showStudySettings ? "#FFFFFF" : COLORS.text)}
                  aria-expanded={showStudySettings}
                >
                  <Settings size={17} /> Cài đặt
                </button>
                <button
                  onClick={() => setShowStudy(false)}
                  style={{
                    border: 0,
                    background: "transparent",
                    cursor: "pointer",
                  }}
                >
                  <X size={19} />
                </button>
                </div>
              </div>

              {showStudySettings && (
                <section className="mv-study-settings-panel">
                  <h4 style={{ margin: "0 0 12px" }}>Cài đặt học tập</h4>
                  <label><input type="checkbox" checked={!!studySettings.speakOnFlip} onChange={e => { const next = { ...studySettings, speakOnFlip: e.target.checked }; setStudySettings(next); localStorage.setItem("english-master-vocabulary-study-settings", JSON.stringify(next)); }} /> Tự đọc từ tiếng Anh khi lật thẻ</label>
                  <label><input type="checkbox" checked={!!studySettings.speakOnCorrect} onChange={e => { const next = { ...studySettings, speakOnCorrect: e.target.checked }; setStudySettings(next); localStorage.setItem("english-master-vocabulary-study-settings", JSON.stringify(next)); }} /> Tự đọc từ tiếng Anh khi trả lời đúng</label>
                  <div className="mv-study-settings-row">
                    <span>Giọng đọc</span>
                    <select value={voiceType} onChange={e => setVoiceType(e.target.value as "US" | "UK")}><option value="US">English (US)</option><option value="UK">English (UK)</option></select>
                  </div>
                  <div className="mv-study-settings-row">
                    <span>Tốc độ đọc</span>
                    <select value={speechSpeed} onChange={e => setSpeechSpeed(Number(e.target.value))}>{[0.6,0.8,0.9,1,1.1,1.25,1.5].map(v => <option key={v} value={v}>{v}x</option>)}</select>
                  </div>
                </section>
              )}

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  marginBottom: 20,
                }}
              >
                <button
                  style={buttonStyle(
                    studyMode === "flashcard" ? COLORS.primary : "#F0F1F6",
                    studyMode === "flashcard" ? "#FFFFFF" : COLORS.text
                  )}
                  onClick={() => {
                    setStudyMode("flashcard");
                    setStudyIndex(0);
                    setFlipped(false);
                  }}
                >
                  <Layers size={16} />
                  Flashcard
                </button>

                <button
                  style={buttonStyle(
                    studyMode === "typing" ? COLORS.primary : "#F0F1F6",
                    studyMode === "typing" ? "#FFFFFF" : COLORS.text
                  )}
                  onClick={() => {
                    setStudyMode("typing");
                    setStudyIndex(0);
                    setAnswer("");
                    setChecked(false);
                  }}
                >
                  <Keyboard size={16} />
                  Nhập từ
                </button>

                <button
                  style={buttonStyle(
                    studyMode === "quiz" ? COLORS.primary : "#F0F1F6",
                    studyMode === "quiz" ? "#FFFFFF" : COLORS.text
                  )}
                  onClick={() => {
                    setStudyMode("quiz");
                    setStudyIndex(0);
                    setSelectedChoice("");
                    setQuizResult(null);
                  }}
                >
                  <ListChecks size={16} />
                  Trắc nghiệm
                </button>


              </div>

              {currentWord && (
                <>
                  <div
                    className="mv-study-card-face"
                    style={{
                      background: "linear-gradient(135deg, #F5F2FF, #EEF5FF)",
                      border: "1px solid #E7E2FF",
                      borderRadius: 18,
                      padding: "35px 20px",
                      textAlign: "center",
                      minHeight: 190,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      position: studyMode === "flashcard" ? "relative" : "static",
                      cursor: studyMode === "flashcard" ? "pointer" : "default",
                    }}
                    onClick={studyMode === "flashcard" ? () => {
                      const next = !flipped;
                      setFlipped(next);
                      if (next && studySettings.speakOnFlip) speak(currentWord.english);
                    } : undefined}
                    onKeyDown={studyMode === "flashcard" ? (event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        const next = !flipped;
                        setFlipped(next);
                        if (next && studySettings.speakOnFlip) speak(currentWord.english);
                      }
                    } : undefined}
                    tabIndex={studyMode === "flashcard" ? 0 : undefined}
                    role={studyMode === "flashcard" ? "button" : undefined}
                    aria-label={studyMode === "flashcard" ? "Nhấn để lật thẻ từ vựng" : undefined}
                  >
                    {studyMode === "flashcard" && (
                      <>
                        <button
                          type="button"
                          className="mv-study-card-speaker"
                          aria-label="Phát âm từ tiếng Anh"
                          title="Phát âm"
                          onClick={(event) => {
                            event.stopPropagation();
                            speak(currentWord.english);
                          }}
                        >
                          <Volume2 size={22} />
                        </button>
                        {!flipped ? (
                          <>
                            <h2 style={{ fontSize: 31, margin: "0 0 10px" }}>
                              {currentWord.english}
                            </h2>
                            <p style={{ color: COLORS.primary, fontSize: 18 }}>
                              {currentWord.ipa || "Chưa có IPA"}
                            </p>
                          </>
                        ) : (
                          <>
                            <p style={{ color: COLORS.muted, margin: 0 }}>
                              Nghĩa tiếng Việt
                            </p>
                            <h2 style={{ fontSize: 25 }}>
                              {currentWord.meaning}
                            </h2>
                          </>
                        )}
                        <span className="mv-study-card-hint">
                          Nhấn vào thẻ để {flipped ? "xem từ tiếng Anh" : "xem nghĩa tiếng Việt"}
                        </span>
                      </>
                    )}

                    {studyMode === "typing" && (
                      <>
                        <p style={{ color: COLORS.muted, margin: 0 }}>
                          Hãy nhập từ tiếng Anh tương ứng:
                        </p>
                        <h2 style={{ fontSize: 24 }}>
                          {currentWord.meaning}
                        </h2>

                        <input
                          style={{ ...inputStyle, maxWidth: 390, textAlign: "center" }}
                          placeholder="Nhập từ tiếng Anh..."
                          value={answer}
                          onChange={(e) => {
                            const value = e.target.value;
                            setAnswer(value);

                            // Tự động xác nhận ngay khi câu trả lời chính xác.
                            const normalizedAnswer = value.trim().toLowerCase();
                            const normalizedCorrectAnswer =
                              currentWord.english.trim().toLowerCase();

                            setChecked(
                              normalizedAnswer.length > 0 &&
                                normalizedAnswer === normalizedCorrectAnswer
                            );
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") checkTypingAnswer();
                          }}
                        />

                        <button
                          onClick={checkTypingAnswer}
                          style={{ ...buttonStyle(COLORS.primary), marginTop: 12 }}
                          disabled={!answer.trim()}
                        >
                          Kiểm tra
                        </button>

                        {checked && (
                          <div style={{ marginTop: 15 }}>
                            {isTypingCorrect ? (
                              <strong style={{ color: COLORS.green }}>
                                Chính xác! Bạn đã trả lời đúng.
                              </strong>
                            ) : (
                              <div style={{ color: COLORS.red }}>
                                Chưa chính xác. Đáp án:{" "}
                                <strong>{currentWord.english}</strong>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}



                    {studyMode === "quiz" && (
                      <>
                        <p style={{ color: COLORS.muted, margin: 0 }}>
                          Chọn từ tiếng Anh đúng:
                        </p>
                        <h2 style={{ fontSize: 24 }}>
                          {currentWord.meaning}
                        </h2>

                        <div
                          style={{
                            width: "100%",
                            maxWidth: 450,
                            display: "grid",
                            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                            gap: 10,
                            marginTop: 15,
                          }}
                        >
                          {quizChoices.map((choice) => {
                            const isCorrect =
                              choice.english === currentWord.english;

                            let background = "#FFFFFF";
                            let color = COLORS.text;

                            if (quizResult !== null && isCorrect) {
                              background = "#E5F8EE";
                              color = COLORS.green;
                            } else if (
                              selectedChoice === choice.english &&
                              quizResult === false
                            ) {
                              background = "#FFF0F0";
                              color = COLORS.red;
                            }

                            return (
                              <button
                                key={choice.id}
                                onClick={() => selectQuizChoice(choice.english)}
                                style={{
                                  padding: 13,
                                  borderRadius: 10,
                                  border: `1px solid ${COLORS.border}`,
                                  background,
                                  color,
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                {choice.english}
                              </button>
                            );
                          })}
                        </div>

                        {quizResult !== null && (
                          <strong
                            style={{
                              marginTop: 15,
                              color: quizResult ? COLORS.green : COLORS.red,
                            }}
                          >
                            {quizResult ? "Chính xác!" : `Đáp án: ${currentWord.english}`}
                          </strong>
                        )}
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                      marginTop: 18,
                    }}
                  >
                    <span style={{ color: COLORS.muted, fontSize: 13 }}>
                      Từ {studyIndex + 1} / {studyWords.length}
                    </span>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        style={buttonStyle("#F0F1F6", COLORS.text)}
                        onClick={previousWord}
                      >
                        <ChevronLeft size={17} />
                        Trước
                      </button>

                      <button
                        style={buttonStyle("#EEEAFF", COLORS.primary)}
                        onClick={shuffleStudy}
                      >
                        <RotateCcw size={16} />
                        Ngẫu nhiên
                      </button>

                      <button
                        style={buttonStyle(COLORS.primary)}
                        onClick={nextWord}
                      >
                        Tiếp
                        <ChevronRight size={17} />
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      marginTop: 15,
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      style={buttonStyle(
                        currentWord.remembered ? "#E5F8EE" : "#F0F1F6",
                        currentWord.remembered ? COLORS.green : COLORS.text
                      )}
                      onClick={() => toggleRemembered(currentWord)}
                    >
                      <Check size={16} />
                      {currentWord.remembered ? "Đã ghi nhớ" : "Đánh dấu đã nhớ"}
                    </button>
                  </div>
                </>
              )}
                </div>
              </div>
            </div>,
            document.body
          )}


          {showListening && selectedTopic && listeningWords.length > 0 && createPortal(
            <div className="mv-study-fullscreen mv-listening-fullscreen" role="dialog" aria-modal="true" aria-label="Luyện nghe từ vựng">
              <div className="mv-study-fullscreen-inner">
                <section className="mv-listening-stage">
                  <header className="mv-listening-header">
                    <div>
                      <span className="mv-listening-eyebrow">ATI ENGLISH MASTER · LISTENING</span>
                      <h2>Luyện nghe từ vựng</h2>
                      <p>{selectedTopic.name} · {listeningWords.length} từ</p>
                    </div>
                    <div className="mv-listening-header-actions">
                      <button type="button" style={buttonStyle(showListeningSettings ? COLORS.primary : "#F0F1F6", showListeningSettings ? "#FFFFFF" : COLORS.text)} onClick={() => setShowListeningSettings(v => !v)}>
                        <Settings size={17} /> Cài đặt
                      </button>
                      <button type="button" aria-label="Đóng luyện nghe" onClick={() => { window.speechSynthesis?.cancel(); setListeningActive(false); setListeningPaused(false); setShowListening(false); setShowListeningSettings(false); }} className="mv-listening-close"><X size={20}/></button>
                    </div>
                  </header>

                  {showListeningSettings && (
                    <section className="mv-listening-settings">
                      <h3>Cài đặt luyện nghe</h3>
                      <div className="mv-listening-settings-grid">
                        <label><span>Giọng tiếng Anh</span><select value={listeningVoiceType} onChange={e => setListeningVoiceType(e.target.value as "US" | "UK")}><option value="US">English (US)</option><option value="UK">English (UK)</option></select></label>
                        <label><span>Tốc độ đọc</span><select value={listeningSpeed} onChange={e => setListeningSpeed(Number(e.target.value))}>{[0.6,0.8,0.9,1,1.1,1.25,1.5].map(v => <option key={v} value={v}>{v}x</option>)}</select></label>
                        <label><span>Số lần lặp mỗi từ</span><select value={listeningRepeat} onChange={e => setListeningRepeat(Number(e.target.value))}>{[1,2,3,5,10].map(v => <option key={v} value={v}>{v} lần</option>)}</select></label>
                        <label><span>Nội dung nghe</span><select value={listeningContent} onChange={e => setListeningContent(e.target.value as "english" | "both")}><option value="english">Chỉ tiếng Anh</option><option value="both">Tiếng Anh → nghĩa tiếng Việt</option></select></label>
                      </div>
                      <label className="mv-listening-loop-option">
                        <input type="checkbox" checked={listeningLoop} onChange={e => setListeningLoop(e.target.checked)} />
                        <span><strong>Lặp tuần hoàn vô hạn</strong><small>{listeningLoop ? "Khi nghe hết Unit sẽ tự quay lại từ đầu và tiếp tục cho đến khi bạn nhấn Dừng." : "Tắt: nghe hết Unit hoặc từ đang chọn thì tự kết thúc."}</small></span>
                      </label>
                    </section>
                  )}

                  <div className="mv-listening-body">
                    <div className="mv-listening-scope-toggle">
                      <button type="button" className={listeningScope === "single" ? "active" : ""} onClick={() => { window.speechSynthesis?.cancel(); setListeningScope("single"); setListeningIndex(0); setListeningActive(false); setListeningPaused(false); }}>Nghe một từ</button>
                      <button type="button" className={listeningScope === "unit" ? "active" : ""} onClick={() => { window.speechSynthesis?.cancel(); setListeningScope("unit"); setListeningIndex(0); setListeningActive(false); setListeningPaused(false); }}>Nghe toàn bộ Unit</button>
                    </div>
                    {listeningScope === "single" && (
                      <label className="mv-listening-word-picker"><span>Chọn từ muốn nghe</span><select value={listeningIndex} onChange={e => { window.speechSynthesis?.cancel(); setListeningIndex(Number(e.target.value)); setListeningActive(false); setListeningPaused(false); }}>
                        {listeningWords.map((word, index) => <option key={word.id} value={index}>{word.english} — {word.meaning}</option>)}
                      </select></label>
                    )}
                    <div className="mv-listening-word-card">
                      <span className="mv-listening-eyebrow">{listeningScope === "unit" ? "UNIT LISTENING" : "WORD LISTENING"}</span>
                      <h2>{listeningWord?.english ?? ""}</h2>
                      {listeningWord?.ipa && <p className="mv-listening-ipa">{listeningWord.ipa}</p>}
                      {listeningContent === "both" && <p className="mv-listening-meaning">{listeningWord?.meaning}</p>}
                      <p className="mv-listening-status">Từ {Math.min(listeningIndex + 1, listeningWords.length)} / {listeningScope === "single" ? 1 : listeningWords.length} · Lặp {listeningRepeat} lần{listeningLoop ? " · Lặp vô hạn" : ""}</p>
                    </div>
                    {listeningNotice && <p className="mv-listening-notice" role="status">{listeningNotice}</p>}
                    <p className="mv-listening-unit-progress">{listeningScope === "unit" ? `Đang chọn nghe toàn bộ ${listeningWords.length} từ trong Unit` : "Đang chọn nghe một từ"}</p>
                    <div className="mv-listening-controls">
                      <button type="button" style={buttonStyle(COLORS.primary)} onClick={() => {
                        if (!("speechSynthesis" in window)) return;
                        if (listeningPaused) { window.speechSynthesis.resume(); setListeningPaused(false); setListeningActive(true); }
                        else if (listeningActive) { window.speechSynthesis.pause(); setListeningPaused(true); }
                        else { if (listeningScope === "unit" && listeningIndex >= listeningWords.length - 1) setListeningIndex(0); setListeningActive(true); setListeningPaused(false); setListenRunKey(v => v + 1); }
                      }}>
                        {listeningPaused ? <Play size={17}/> : listeningActive ? <Pause size={17}/> : <Play size={17}/>}
                        {listeningPaused ? "Tiếp tục" : listeningActive ? "Tạm dừng" : "Bắt đầu nghe"}
                      </button>
                      <button type="button" style={buttonStyle("#E8F4FF", COLORS.primary)} onClick={() => { window.speechSynthesis?.cancel(); setListeningIndex(0); setListeningPaused(false); setListeningActive(true); setListenRunKey(v => v + 1); }}><RotateCcw size={16}/> Nghe lại từ đầu</button>
                      <button type="button" style={buttonStyle("#F0F1F6", COLORS.text)} onClick={() => { window.speechSynthesis?.cancel(); setListeningActive(false); setListeningPaused(false); }}>Dừng</button>
                    </div>
                  </div>
                </section>
              </div>
            </div>,
            document.body
          )}

          {showBulkForm && (
            <div style={{ ...cardStyle, marginBottom: 20 }}>
              <h3 style={{ marginTop: 0 }}>Nhập nhiều từ vựng</h3>
              <p style={{ color: COLORS.muted, fontSize: 13 }}>
                Mỗi dòng một từ theo định dạng: English | IPA | Nghĩa tiếng Việt
              </p>

              <textarea
                style={{
                  ...inputStyle,
                  minHeight: 170,
                  resize: "vertical",
                  fontFamily: "monospace",
                }}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`deposit | /dɪˈpɒzɪt/ | tiền gửi\nwithdraw | /wɪðˈdrɔː/ | rút tiền\ninterest | /ˈɪntrəst/ | tiền lãi`}
              />

              <div style={{ display: "flex", gap: 9, marginTop: 12 }}>
                <button
                  style={buttonStyle(COLORS.primary)}
                  onClick={importBulkWords}
                  disabled={saving || !bulkText.trim()}
                >
                  <Plus size={16} />
                  {saving ? "Đang nhập..." : "Thêm từ vựng"}
                </button>

                <button
                  style={buttonStyle("#EEF0F5", COLORS.text)}
                  onClick={() => setShowBulkForm(false)}
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          <div style={cardStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 17,
              }}
            >
              <h3 style={{ margin: 0 }}>
                Danh sách từ vựng ({filteredWords.length}/{words.length})
              </h3>

              <div style={{ position: "relative", width: "min(100%, 260px)" }}>
                <Search
                  size={17}
                  color={COLORS.muted}
                  style={{
                    position: "absolute",
                    left: 11,
                    top: 12,
                  }}
                />
                <input
                  style={{ ...inputStyle, paddingLeft: 36 }}
                  placeholder="Tìm từ, IPA hoặc nghĩa..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setStudyIndex(0);
                  }}
                />
              </div>

              <select
                aria-label="Lọc trạng thái ghi nhớ"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | "learning" | "remembered");
                  setStudyIndex(0);
                }}
                style={{ ...inputStyle, width: "auto", minWidth: 145 }}
              >
                <option value="all">{language === "en" ? 'All words' : 'Tất cả từ'}</option>
                <option value="learning">{language === "en" ? 'Not memorized' : 'Chưa nhớ'}</option>
                <option value="remembered">{language === "en" ? 'Memorized' : 'Đã nhớ'}</option>
              </select>

              <select
                aria-label="Chọn giọng phát âm"
                value={voiceType}
                onChange={(e) => setVoiceType(e.target.value as "US" | "UK")}
                style={{ ...inputStyle, width: "auto", minWidth: 145 }}
              >
                <option value="US">Giọng Anh - Mỹ</option>
                <option value="UK">Giọng Anh - Anh</option>
              </select>

              <select
                aria-label="Chọn tốc độ phát âm"
                value={speechSpeed}
                onChange={(e) => setSpeechSpeed(Number(e.target.value))}
                style={{ ...inputStyle, width: "auto", minWidth: 105 }}
              >
                <option value={0.6}>0.6x</option>
                <option value={0.8}>0.8x</option>
                <option value={0.9}>0.9x</option>
                <option value={1}>1.0x</option>
                <option value={1.2}>1.2x</option>
                <option value={1.5}>1.5x</option>
              </select>
            </div>

            <div
              style={{
                display: "flex",
                gap: 9,
                flexWrap: "wrap",
                marginBottom: 17,
              }}
            >
              <input
                style={{ ...inputStyle, flex: "1 1 150px" }}
                placeholder="Từ tiếng Anh *"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
              />

              <input
                style={{ ...inputStyle, flex: "1 1 130px" }}
                placeholder="IPA"
                value={ipa}
                onChange={(e) => setIpa(e.target.value)}
              />

              <input
                style={{ ...inputStyle, flex: "1 1 170px" }}
                placeholder="Nghĩa tiếng Việt *"
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveWord();
                }}
              />

              <button
                style={buttonStyle(COLORS.primary)}
                onClick={saveWord}
                disabled={saving}
              >
                {editingWordId ? <Check size={16} /> : <Plus size={16} />}
                {editingWordId ? "Cập nhật" : "Thêm từ"}
              </button>

              {editingWordId && (
                <button
                  style={buttonStyle("#EEF0F5", COLORS.text)}
                  onClick={resetWordForm}
                >
                  <X size={16} />
                  Hủy sửa
                </button>
              )}
            </div>

            {filteredWords.length === 0 ? (
              <div
                style={{
                  padding: 35,
                  textAlign: "center",
                  color: COLORS.muted,
                }}
              >
                {words.length === 0
                  ? "Chủ đề chưa có từ vựng. Hãy thêm từ đầu tiên nhé!"
                  : "Không tìm thấy từ phù hợp."}
                {words.length > 0 && (
                  <button
                    onClick={() => { setSearch(""); setStatusFilter("all"); }}
                    style={{ ...buttonStyle("#EDF5FF", COLORS.primary), marginTop: 12 }}
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {filteredWords.map((word) => (
                  <div
                    key={word.id}
                    style={{
                      border: `1px solid ${COLORS.border}`,
                      borderRadius: 12,
                      padding: 13,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: "1 1 200px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          flexWrap: "wrap",
                        }}
                      >
                        <strong style={{ fontSize: 16 }}>
                          {word.english}
                        </strong>

                        {word.ipa && (
                          <span style={{ color: COLORS.primary, fontSize: 13 }}>
                            {word.ipa}
                          </span>
                        )}

                        {word.remembered && (
                          <span
                            style={{
                              fontSize: 10,
                              background: "#E5F8EE",
                              color: COLORS.green,
                              padding: "3px 7px",
                              borderRadius: 20,
                            }}
                          >
                            {language === "en" ? 'Memorized' : 'Đã nhớ'}
                          </span>
                        )}
                      </div>

                      <p style={{ margin: "5px 0 0", color: COLORS.muted, fontSize: 13 }}>
                        {word.meaning}
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        title="Nghe phát âm"
                        onClick={() => speak(word.english)}
                        style={{
                          border: 0,
                          background: "#EEEAFF",
                          color: COLORS.primary,
                          padding: 9,
                          borderRadius: 8,
                          cursor: "pointer",
                        }}
                      >
                        <Volume2 size={16} />
                      </button>

                      <button
                        title="Sửa từ"
                        onClick={() => editWord(word)}
                        style={{
                          border: 0,
                          background: "#F0F1F6",
                          padding: 9,
                          borderRadius: 8,
                          cursor: "pointer",
                        }}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        title="Xóa từ"
                        onClick={() => removeWord(word)}
                        style={{
                          border: 0,
                          background: "#FFF0F0",
                          color: COLORS.red,
                          padding: 9,
                          borderRadius: 8,
                          cursor: "pointer",
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default MyVocabulary;
