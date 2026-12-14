# ATI Learning – Word Analysis Data

The 1,500-sentence dataset remains `public/data/units.json`.

Each sentence now optionally contains `wordAnalysis`, an ordered array aligned to the English sentence:
- `text`: original token, including attached punctuation
- `ipa`: precomputed phonetic transcription; empty only when no reliable entry was available
- `partOfSpeech`: Vietnamese grammatical label

The practice screen reads this field directly from the already-loaded sentence data. It does not query SQLite or a remote dictionary when the learner presses Check/Enter.

The field is precomputed into the sentence dataset so the successful-answer analysis view can render immediately. Existing sentence fields (`english`, `vietnamese`, `ipa`, `vocabulary`) are retained for backward compatibility.
