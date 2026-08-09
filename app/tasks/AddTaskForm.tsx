"use client";

import { useEffect, useRef, useState } from "react";
import { addTask } from "./actions";

// Minimal type for the Web Speech API -- TypeScript's DOM lib doesn't
// include this yet since it's non-standard, so we declare just what we use.
type SpeechRecognitionResultLike = {
  results: { [index: number]: { [index: number]: { transcript: string } } };
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultLike) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

// This form wraps the same `addTask` server action used everywhere else --
// voice input only fills the text field and (optionally) submits the same
// form a click on "Add" would. No new write path, no schema changes.
export default function AddTaskForm() {
  const [title, setTitle] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Mirrors `title` outside of React state so onend can read the latest
  // transcript without putting a side effect (requestSubmit) inside a
  // setState updater function -- React Strict Mode double-invokes those in
  // development specifically to catch this pattern, which was causing the
  // form to submit twice per utterance.
  const titleRef = useRef("");

  // Feature-detect once on mount. If unsupported (Firefox, Safari, etc.),
  // the mic button simply never renders -- everything else is unaffected.
  useEffect(() => {
    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (SpeechRecognitionCtor) {
      setVoiceSupported(true);
    }
  }, []);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  function handleMicClick() {
    if (isListening) return;
    setVoiceError(null);

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.continuous = false; // single utterance, not open-ended listening
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      // Grab the latest result available (interim or final) and show it
      // live in the input so the user sees what's being heard.
      const resultsLength = Object.keys(event.results).length;
      const lastResult = event.results[resultsLength - 1];
      const transcript = lastResult?.[0]?.transcript ?? "";
      setTitle(transcript);
    };

    recognition.onerror = () => {
      setVoiceError("Didn't catch that -- try again or type instead.");
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Read the ref (kept in sync via the effect above) rather than doing
      // this inside a setTitle updater -- see the comment on titleRef.
      if (titleRef.current.trim()) {
        setTimeout(() => formRef.current?.requestSubmit(), 0);
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }

  return (
    <div className="mb-6">
      <form
        ref={formRef}
        action={addTask}
        className="flex gap-2"
        onSubmit={() => {
          // Deferred (not immediate) so React/Next has already captured
          // the FormData for the server action before we clear the field --
          // clearing synchronously here risks racing that capture.
          setTimeout(() => setTitle(""), 0);
        }}
      >
        <input
          type="text"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isListening ? "Listening..." : "Add a new task..."}
          required
          className="flex-1 rounded border border-night-border bg-night-bg px-3 py-2 text-sm text-night-text focus:border-flow-400 focus:outline-none"
        />

        {voiceSupported && (
          <button
            type="button"
            onClick={handleMicClick}
            disabled={isListening}
            aria-label={isListening ? "Listening" : "Add task by voice"}
            title={isListening ? "Listening..." : "Add task by voice"}
            className={`rounded border px-3 py-2 text-sm ${
              isListening
                ? "border-red-400 bg-red-950/40 text-red-300"
                : "border-night-border text-night-muted hover:bg-night-border"
            }`}
          >
            {isListening ? "🔴" : "🎤"}
          </button>
        )}

        <button
          type="submit"
          className="rounded bg-flow-600 px-4 py-2 text-sm font-medium text-white hover:bg-flow-700"
        >
          Add
        </button>
      </form>

      {voiceError && (
        <p className="mt-1 text-xs text-red-400">{voiceError}</p>
      )}
    </div>
  );
}
