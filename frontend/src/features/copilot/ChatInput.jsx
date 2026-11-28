import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Mic, Square, Loader2, Volume2 } from "lucide-react";

export function ChatInput({
  input,
  setInput,
  loading,
  onSend,
  suggestions,
  onSelectSuggestion,
  textareaRef,
  apiUrl
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [autoSubmitVoice, setAutoSubmitVoice] = useState(true);
  const [duration, setDuration] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  // Timer while recording
  useEffect(() => {
    if (isRecording) {
      setDuration(0);
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        alert("Audio recording is not supported in this browser.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : undefined
      });

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const tracks = stream.getTracks();
        tracks.forEach((track) => track.stop());

        if (audioChunksRef.current.length === 0) return;

        const mimeType = recorder.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

        // Convert blob to base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Data = reader.result.split(",")[1];
          await sendAudioForTranscription(base64Data, mimeType);
        };
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250); // collect chunks every 250ms
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access error:", err);
      alert("Microphone access was denied or is unavailable. Please check browser permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendAudioForTranscription = async (base64Audio, mimeType) => {
    setIsTranscribing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transcribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: base64Audio, mimeType })
      });

      const data = await res.json();
      if (data.success && data.text) {
        setInput(data.text);
        if (autoSubmitVoice) {
          onSend(data.text);
        } else if (textareaRef.current) {
          textareaRef.current.focus();
        }
      } else if (!data.success) {
        alert(data.message || "Failed to transcribe audio.");
      }
    } catch (err) {
      console.error("Transcription request failed:", err);
      alert("Could not connect to transcription service.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6">
        {/* Quick Suggestion Chips */}
        {suggestions?.length > 0 && (
          <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            <span className="flex items-center gap-1 shrink-0 font-medium text-slate-400">
              <Sparkles className="h-3 w-3 text-indigo-500" /> Quick queries:
            </span>
            {suggestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onSelectSuggestion(item)}
                disabled={loading}
                className="shrink-0 cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-600 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {/* Recording / Transcribing Banner */}
        {isRecording && (
          <div className="mb-2 flex items-center justify-between rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-1.5 text-xs text-red-700 animate-pulse">
            <div className="flex items-center gap-2 font-medium">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-ping" />
              <span>Bolo Hindi ya English me ({formatTimer(duration)})... Click stop jab bolna khatam ho</span>
            </div>
            <button
              onClick={stopRecording}
              type="button"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs hover:bg-red-700"
            >
              <Square className="h-2.5 w-2.5 fill-white" />
              Stop Recording
            </button>
          </div>
        )}

        {isTranscribing && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-1.5 text-xs font-medium text-indigo-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
            <span>Transcribing with Groq Whisper-large-v3-turbo (Hindi / English)...</span>
          </div>
        )}

        {/* Voice Auto-Execute Toggle */}
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 px-1">
          <span className="flex items-center gap-1">
            <Volume2 className="h-3 w-3 text-indigo-600" /> Groq Whisper Speech Recognition
          </span>
          <button
            type="button"
            onClick={() => setAutoSubmitVoice(!autoSubmitVoice)}
            className="cursor-pointer inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-indigo-600"
          >
            <span>Auto-send voice:</span>
            <span
              className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                autoSubmitVoice ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
              }`}
            >
              {autoSubmitVoice ? "ON (Instant)" : "OFF (Review)"}
            </span>
          </button>
        </div>

        {/* Input Bar */}
        <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-xs transition-all focus-within:border-indigo-500 focus-within:ring-3 focus-within:ring-indigo-100">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={loading || isRecording || isTranscribing}
            maxLength={2000}
            placeholder={
              isRecording
                ? "Listening... (Bolo: 'Vendor ABC ke open purchase orders dikhao')"
                : isTranscribing
                  ? "Transcribing voice to text..."
                  : "Bolo ya likho: 'Vendor ABC ke open purchase orders dikhao'..."
            }
            className="max-h-36 flex-1 resize-none bg-transparent px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
          />

          {/* Voice Microphone Button */}
          {isRecording ? (
            <button
              type="button"
              onClick={stopRecording}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-red-600 text-white shadow-xs hover:bg-red-700 transition animate-pulse"
              title="Stop voice recording"
            >
              <Square className="h-4 w-4 fill-white" />
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              disabled={loading || isTranscribing}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 shadow-2xs hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 transition disabled:opacity-50"
              title="Voice Query with Groq Whisper"
            >
              <Mic className="h-4 w-4" />
            </button>
          )}

          {/* Send Button */}
          <button
            type="button"
            onClick={() => onSend()}
            disabled={loading || !input.trim() || isRecording || isTranscribing}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            title="Send query (Enter)"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-center text-[11px] text-slate-400">
          TaxSoln AI Copilot • Groq Llama + Whisper • Press <kbd className="rounded bg-slate-100 px-1 py-0.5 text-[10px] text-slate-600 border border-slate-200">Enter</kbd> to send
        </p>
      </div>
    </footer>
  );
}

