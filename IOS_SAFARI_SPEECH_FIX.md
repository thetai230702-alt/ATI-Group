# iOS Safari speech playback adjustment

This update centralizes speech voice selection in `src/services/speech.ts` and changes the learning components to:

- Avoid pinning a `SpeechSynthesisVoice` object on iPhone/iPad. iOS Safari selects the system voice from the utterance locale (`en-US`, `en-GB`, or `vi-VN`) instead.
- Refresh the available voice list and call `resume()` after clearing a previous utterance.
- Start the first utterance directly in the tap handler in Listening and Unit Practice on iOS, rather than waiting for a timer that may outlive Safari's user-activation window.
- Keep US English as the default where it was already the default, and preserve the UK option.

## Files changed

- `src/services/speech.ts` (new shared helper)
- `src/components/Flashcards.tsx`
- `src/components/CefrFlashcards.tsx`
- `src/components/IrregularVerbs.tsx`
- `src/components/Listening.tsx`
- `src/components/UnitPractice.tsx`
- `src/components/MyVocabulary.tsx`

## Build and test

Use the project's supported Node.js version (the package dependencies require Node.js 24.12 or newer):

```bash
npm ci
npm run build
```

Then test on iPhone Safari:
1. Open the site with no Bluetooth device connected and play an English word/sentence.
2. Connect Bluetooth and play again.
3. Disconnect Bluetooth while the site is open, then tap Play again.
4. Repeat in Listening, Unit Practice, Flashcards, CEFR Flashcards, Irregular Verbs, and My Vocabulary.

## Platform limitation

The Web Speech API does not expose an API for selecting the iPhone speaker or resetting iOS's underlying audio session. If iOS itself leaves the speech audio session muted after a Bluetooth route change, JavaScript cannot guarantee recovery; the iPhone/Safari audio session may need to be restarted by closing Safari completely or restarting the device. This change removes stale voice pinning and improves the app-side recovery path, but it cannot override an iOS-level audio-session failure.
