import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Bookmark, Check, Headphones,
  RotateCcw, Volume2, Eye, EyeOff, BookOpen, Mic2, Repeat2,
} from "lucide-react";
import "./Learning1000.css";

type StepId = "listen" | "mark" | "phrases" | "story";

const sentences = [
  ["The light by the door does not work.", "Cái đèn ở cửa không sáng."],
  ["The light in the room does not work.", "Cái đèn trong phòng không sáng."],
  ["Does the light by the door work?", "Đèn ở cửa có sáng không?"],
  ["The light by the door works now.", "Giờ đèn ở cửa sáng rồi."],
  ["It takes me about ten minutes.", "Tôi mất khoảng mười phút."],
  ["It takes me about ten minutes to get there.", "Tôi mất khoảng mười phút để đến đó."],
  ["It takes him about ten minutes.", "Anh ấy mất khoảng mười phút."],
  ["Does it take you about ten minutes?", "Có mất khoảng mười phút không?"],
  ["He does not tell anybody about it.", "Anh ấy không kể với ai chuyện đó."],
  ["I do not tell anybody about it.", "Tôi không kể với ai chuyện đó."],
  ["Do not tell anybody about it.", "Đừng kể với ai chuyện đó."],
  ["Why does he not tell anybody about it?", "Sao anh ấy không kể với ai chuyện đó?"],
  ["Thank you for the light.", "Cảm ơn anh vì cái đèn."],
  ["Thank you for the help.", "Cảm ơn anh đã giúp."],
  ["Thank you for coming.", "Cảm ơn anh đã đến."],
  ["Thank you for your time.", "Cảm ơn anh vì thời gian."],
  ["I cannot see the step.", "Tôi không thấy bậc thềm."],
  ["I cannot see anything in here.", "Tôi không thấy bất cứ thứ gì ở đây."],
  ["I cannot see the road at night.", "Buổi tối tôi không thấy đường."],
  ["Can you see the step?", "Anh có thấy cái bậc không?"],
] as const;

const phrases = [
  { en: "does not work", vi: "không chạy, không sáng" },
  { en: "Does ... work?", vi: "có chạy không? · đảo trợ động từ để hỏi" },
  { en: "It takes ... about ...", vi: "mất khoảng ..." },
  { en: "tell ... about ...", vi: "kể cho ai đó về chuyện gì" },
  { en: "Thank you for ...", vi: "cảm ơn vì ..." },
  { en: "Can you ...?", vi: "bạn ... được không?" },
  { en: "I cannot ...", vi: "tôi không thể ..." },
] as const;

const storyParagraphs = [
  "The light by the front door of the building does not work.",
  "Everybody talks about it. The man on the first floor says somebody should call. The woman above him says the same thing. Nobody calls.",
  "Tom lives on the top floor. He keeps a box of small things under his bed, because old things break and he can fix them.",
  "One evening he goes down with the box and an old chair from his room. It takes him ten minutes. One small thing inside, and the light comes on.",
  "He does not tell anybody. He goes back up and makes his dinner.",
  "Two days later an old woman stops him by the door. He sees her every week, and he never says more than good morning to her.",
  "“Thank you for the light,” she says.",
  "Tom says it is nothing.",
  "She says, “I do not go out after dark. I cannot see the step.”",
  "Then she says, “Now I can.”",
  "Tom stands there for a long time. He did not know a small light could mean so much to somebody.",
  "That night he takes his box and goes through the whole building. He checks every light, so nobody in his building has to be afraid of the dark.",
];

const storageKey = "ati-learning-1000-day-1-v1";

function loadProgress() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return {
      marked: Array.isArray(parsed.marked) ? parsed.marked.filter((n: unknown) => Number.isInteger(n)) as number[] : [],
      done: Array.isArray(parsed.done) ? parsed.done.filter((n: unknown) => typeof n === "string") as string[] : [],
      storyDone: parsed.storyDone === true,
    };
  } catch {
    return { marked: [] as number[], done: [] as string[], storyDone: false };
  }
}

export default function Learning1000() {
  const initial = useMemo(loadProgress, []);
  const [step, setStep] = useState<StepId>("listen");
  const [marked, setMarked] = useState<number[]>(initial.marked);
  const [done, setDone] = useState<string[]>(initial.done);
  const [storyDone, setStoryDone] = useState(initial.storyDone);
  const [speed, setSpeed] = useState(1);
  const [showStoryMeaning, setShowStoryMeaning] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioSrc = "/audio/1000-words/day-01-story-01.mp3";

  const formatAudioTime = (value: number) => {
    if (!Number.isFinite(value)) return "0:00";
    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  const syncAudioPosition = (audio: HTMLAudioElement) => {
    setAudioTime(audio.currentTime);
    if (Number.isFinite(audio.duration)) setAudioDuration(audio.duration);
  };

  const restoreAudioPosition = (audio: HTMLAudioElement) => {
    audio.playbackRate = speed;
    if (audioDuration > 0 && audioTime > 0 && Math.abs(audio.currentTime - audioTime) > 1) {
      audio.currentTime = Math.min(audioTime, audio.duration || audioTime);
    }
  };

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({ marked, done, storyDone }));
  }, [marked, done, storyDone]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  const toggleMark = (index: number) => {
    setMarked(current => current.includes(index) ? current.filter(x => x !== index) : [...current, index]);
  };
  const toggleDone = (phrase: string) => {
    setDone(current => current.includes(phrase) ? current.filter(x => x !== phrase) : [...current, phrase]);
  };
  const reset = () => {
    setMarked([]);
    setDone([]);
    setStoryDone(false);
    setStep("listen");
  };

  const steps: { id: StepId; title: string; time: string }[] = [
    { id: "listen", title: "Nghe 20 câu", time: "3 phút" },
    { id: "mark", title: "Đánh dấu", time: "1 phút" },
    { id: "phrases", title: "Luyện cụm từ", time: "3 phút" },
    { id: "story", title: "Nghe Story 1", time: "3 phút" },
  ];
  const activeIndex = steps.findIndex(item => item.id === step);

  return (
    <main className="learn1000-page">
      <header className="learn1000-header">
        <div>
          <span className="learn1000-eyebrow">ATI LEARN ENGLISH · 50-DAY PROGRAM</span>
          <h1>Học 1.000 từ</h1>
          <p>Day 1 · The light by the door</p>
        </div>
        <div className="learn1000-day-badge"><strong>01</strong><span>DAY</span></div>
      </header>

      <section className="learn1000-overview">
        <div><strong>20</strong><span>Câu luyện nghe</span></div>
        <div><strong>7</strong><span>Cụm trọng tâm</span></div>
        <div><strong>1</strong><span>Story</span></div>
        <div><strong>10′</strong><span>Thời lượng mục tiêu</span></div>
      </section>

      <nav className="learn1000-stepper" aria-label="Các bước học Day 1">
        {steps.map((item, index) => (
          <button key={item.id} type="button" className={step === item.id ? "active" : index < activeIndex ? "complete" : ""}
            onClick={() => setStep(item.id)}>
            <span className="learn1000-step-number">{index < activeIndex ? <Check size={15} /> : index + 1}</span>
            <span className="learn1000-step-copy"><strong>{item.title}</strong><small>{item.time}</small></span>
          </button>
        ))}
      </nav>

      {step === "listen" && (
        <section className="learn1000-panel">
          <div className="learn1000-panel-heading"><span className="learn1000-icon"><Headphones /></span><div><h2>Bước 1 · Nghe trước, không nhìn chữ</h2><p>Nghe 20 câu và cố gắng hiểu nghĩa trước khi xem lời thoại.</p></div></div>
          <div className="learn1000-story-player">
            <div className="learn1000-story-art"><Headphones size={30}/><span>DAY 01</span></div>
            <div className="learn1000-story-meta"><strong>Day 1 · 20 câu + Story 1</strong><small>Một file audio gốc: 20 câu được đọc trước, sau đó là toàn bộ câu chuyện.</small></div>
            <audio ref={audioRef} controls preload="metadata" src={audioSrc}
              onTimeUpdate={event => syncAudioPosition(event.currentTarget)}
              onLoadedMetadata={event => { setAudioDuration(event.currentTarget.duration || 0); restoreAudioPosition(event.currentTarget); }}>
              Trình duyệt không hỗ trợ audio.
            </audio>
            <div className="learn1000-audio-tools">
              <label>Tốc độ phát<select value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={0.5}>0.5x</option><option value={0.8}>0.8x</option><option value={1}>1x</option><option value={1.2}>1.2x</option><option value={1.5}>1.5x</option></select></label>
              <button type="button" onClick={() => { if (audioRef.current) { audioRef.current.currentTime = 0; setAudioTime(0); void audioRef.current.play(); } }}><RotateCcw size={15}/> Nghe từ đầu</button>
            </div>
          </div>
          <p className="learn1000-audio-guidance">Hãy nghe từ đầu file. Phần đầu là 20 câu luyện nghe; sau khi 20 câu kết thúc, audio tự chuyển sang Story 1. Ở bước này, bạn chưa cần mở lời thoại.</p>
          <button className="learn1000-primary" onClick={() => setStep("mark")}>Tiếp tục đánh dấu <ArrowRight size={17}/></button>
        </section>
      )}

      {step === "mark" && (
        <section className="learn1000-panel">
          <div className="learn1000-panel-heading"><span className="learn1000-icon"><Bookmark /></span><div><h2>Bước 2 · Tô vàng phần chưa nghe ra</h2><p>Chạm vào câu nào bạn nghe chưa rõ để đánh dấu. Có thể bỏ đánh dấu bất cứ lúc nào.</p></div></div>
          <div className="learn1000-mark-legend"><span/> Câu cần luyện lại <strong>{marked.length}/20</strong></div>
          <div className="learn1000-sentence-list">
            {sentences.map(([english, vietnamese], index) => (
              <button type="button" key={index} className={`learn1000-sentence ${marked.includes(index) ? "marked" : ""}`} onClick={() => toggleMark(index)}>
                <span className="learn1000-sentence-number">{index + 1}</span>
                <span className="learn1000-sentence-content"><strong>{english}</strong><small>{vietnamese}</small></span>
                <span className="learn1000-mark-action">{marked.includes(index) ? <Check size={17}/> : <Bookmark size={17}/>}</span>
              </button>
            ))}
          </div>
          <button className="learn1000-primary" onClick={() => setStep("phrases")}>Lưu phần cần luyện <ArrowRight size={17}/></button>
        </section>
      )}

      {step === "phrases" && (
        <section className="learn1000-panel">
          <div className="learn1000-panel-heading"><span className="learn1000-icon"><BookOpen /></span><div><h2>Bước 3 · Luyện cụm từ trọng tâm</h2><p>Nghe chậm, đọc nghĩa, shadowing rồi echoing. Ưu tiên các cấu trúc xuất hiện trong câu bạn đã đánh dấu.</p></div></div>
          <div className="learn1000-phrase-list">
            {phrases.map((phrase, index) => {
              const inMarked = marked.some(sentenceIndex => {
                const sentence = sentences[sentenceIndex][0].toLowerCase();
                return sentence.includes(phrase.en.toLowerCase().replaceAll("...", "").trim().split(" ")[0]);
              });
              return <article className={`learn1000-phrase ${inMarked ? "priority" : ""}`} key={phrase.en}>
                <div className="learn1000-phrase-top"><span className="learn1000-phrase-index">{String(index + 1).padStart(2, "0")}</span><strong>{phrase.en}</strong>{inMarked && <em>Ưu tiên</em>}</div>
                <p>{phrase.vi}</p>
                <div className="learn1000-practice-tags"><span><Volume2 size={13}/> Nghe chậm</span><span><Mic2 size={13}/> Shadowing</span><span><Repeat2 size={13}/> Echoing</span></div>
                <label className="learn1000-done"><input type="checkbox" checked={done.includes(phrase.en)} onChange={() => toggleDone(phrase.en)}/> Tôi đã luyện cụm này</label>
              </article>;
            })}
          </div>
          <button className="learn1000-primary" onClick={() => setStep("story")}>Chuyển sang Story 1 <ArrowRight size={17}/></button>
        </section>
      )}

      {step === "story" && (
        <section className="learn1000-panel">
          <div className="learn1000-panel-heading"><span className="learn1000-icon"><BookOpen /></span><div><h2>Bước 4 · Nghe trong câu chuyện</h2><p>Dùng chính file audio Day 1: tua qua phần 20 câu ở đầu để nghe Story 1 ở phía sau.</p></div></div>
          <div className="learn1000-story-player">
            <div className="learn1000-story-art"><BookOpen size={30}/><span>STORY 01</span></div>
            <div className="learn1000-story-meta"><strong>The light by the door</strong><small>Day 1 · Audio gốc gồm 20 câu trước, Story 1 sau</small></div>
            <audio ref={audioRef} controls preload="metadata" src={audioSrc}
              onTimeUpdate={event => syncAudioPosition(event.currentTarget)}
              onLoadedMetadata={event => { setAudioDuration(event.currentTarget.duration || 0); restoreAudioPosition(event.currentTarget); }}>
              Trình duyệt không hỗ trợ audio.
            </audio>
            <div className="learn1000-audio-tools"><label>Tốc độ phát<select value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={0.5}>0.5x</option><option value={0.8}>0.8x</option><option value={1}>1x</option><option value={1.2}>1.2x</option><option value={1.5}>1.5x</option></select></label><button type="button" onClick={() => { if (audioRef.current) { audioRef.current.currentTime = 0; setAudioTime(0); void audioRef.current.play(); } }}><RotateCcw size={15}/> Nghe từ đầu</button></div>
            <div className="learn1000-story-seek"><label htmlFor="learn1000-story-position">Vị trí audio · tua đến đoạn Story sau 20 câu</label><input id="learn1000-story-position" type="range" min="0" max={Math.max(audioDuration, 1)} step="0.1" value={Math.min(audioTime, audioDuration || 0)} onChange={event => { const next = Number(event.target.value); setAudioTime(next); if (audioRef.current) audioRef.current.currentTime = next; }}/><div><span>{formatAudioTime(audioTime)}</span><span>{formatAudioTime(audioDuration)}</span></div><small>Thanh tua giúp bạn chuyển đến phần truyện trong cùng file audio. Thời điểm bắt đầu Story có thể được xác định trực tiếp khi nghe.</small></div>
          </div>
          <div className="learn1000-story-transcript-head"><div><strong>Lời thoại Story 1</strong><small>Thử nghe trước, sau đó mới mở lời thoại.</small></div><button type="button" onClick={() => setShowStoryMeaning(value => !value)}>{showStoryMeaning ? <EyeOff size={16}/> : <Eye size={16}/>} {showStoryMeaning ? "Ẩn lời thoại" : "Mở lời thoại"}</button></div>
          {showStoryMeaning && <div className="learn1000-story-transcript">{storyParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
          <label className="learn1000-story-complete"><input type="checkbox" checked={storyDone} onChange={event => setStoryDone(event.target.checked)}/> Tôi đã nghe xong Story 1</label>
          <div className="learn1000-finish-summary"><strong>Phần cần ôn lại của bạn</strong><span>{marked.length} câu được đánh dấu · {done.length}/7 cụm đã luyện</span></div>
          <button className="learn1000-primary" onClick={() => setStep("listen")}>Hoàn thành Day 1 <Check size={17}/></button>
        </section>
      )}

      <footer className="learn1000-footer"><span>Tiến độ được lưu trên thiết bị này.</span><button type="button" onClick={reset}><RotateCcw size={14}/> Đặt lại Day 1</button></footer>
    </main>
  );
}
