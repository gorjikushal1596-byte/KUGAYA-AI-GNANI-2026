import React, { useEffect, useRef, useState } from 'react';
import { useUser } from '../contexts/UserContext';
import { VoicePoweredOrb } from '../components/ui/voice-powered-orb';
import { sendTutorQuery, synthesizeTTS, saveLesson } from '../services/api';
import { GLOBAL_FIELDS } from '../data/globalFields';

type OrbState = 'idle' | 'asking' | 'thinking' | 'responding';

interface HomeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  category?: string;
}

const detectLanguageCode = (lang: string): string => {
  const lower = (lang || '').toLowerCase();
  if (lower.includes('telugu')) return 'te';
  if (lower.includes('hindi')) return 'hi';
  if (lower.includes('tamil')) return 'ta';
  if (lower.includes('kannada')) return 'kn';
  if (lower.includes('bengali')) return 'bn';
  if (lower.includes('malayalam')) return 'ml';
  return 'en';
};

const detectSpeechLocale = (lang: string): string => {
  const code = detectLanguageCode(lang);
  return code === 'en' ? 'en-IN' : `${code}-IN`;
};

const KEYWORD_FIELD_MAP: Array<[RegExp, string]> = [
  [/\b(llm|llms|gpt|transformer|transformers|neural|deep learning|machine learning|ml|ai|artificial intelligence|nlp|rag|embedding|embeddings|diffusion|chatbot|prompt|token|fine-?tun|bert|gemini|claude|openai|muse spark)\b/i, 'Artificial Intelligence & Machine Learning'],
  [/\b(data science|pandas|numpy|statistics|probability|regression|clustering|analytics|visualization|dataset|big data|sql|bi)\b/i, 'Data Science & Analytics'],
  [/\b(algorithm|algorithms|binary search|pointer|pointers|array|linked list|tree|graph|heap|stack|queue|recursion|compiler|operating system|os|dbms|database|network|tcp|http|api|rest|fastapi|react|typescript|javascript|python|java|c\+\+|rust|docker|git|kubernetes)\b/i, 'Computer Science & Engineering'],
  [/\b(cyber|security|encryption|hacking|firewall|phishing|malware|cryptography|zero trust|xss|csrf|owasp)\b/i, 'Cybersecurity'],
  [/\b(circuit|voltage|current|resistor|transistor|diode|microcontroller|arduino|vlsi|semiconductor|signal|electronics|antenna|pcb)\b/i, 'Electrical & Electronics Engineering'],
  [/\b(thermodynamics|fluid|torque|gear|engine|robotics|cad|kinematics|stress|strain|mechanical|aerodynamics)\b/i, 'Mechanical Engineering'],
  [/\b(quantum|relativity|gravity|momentum|velocity|force|optics|wave|atom|photon|physics|newton|einstein)\b/i, 'Physics'],
  [/\b(molecule|reaction|acid|base|bond|periodic|organic|inorganic|oxidation|chemistry|polymer|catalyst)\b/i, 'Chemistry'],
  [/\b(dna|rna|cell|mitosis|genetics|protein|evolution|photosynthesis|biology|bacteria|virus|ecosystem|enzyme)\b/i, 'Biology & Life Sciences'],
  [/\b(calculus|derivative|integral|matrix|matrices|eigenvalue|algebra|geometry|trigonometry|theorem|equation|math|mathematics)\b/i, 'Mathematics'],
  [/\b(heart|brain|fever|vaccine|diabetes|symptom|medicine|anatomy|clinical|health|disease|nutrition|pharma)\b/i, 'Medicine & Healthcare'],
  [/\b(stock|stocks|inflation|gdp|interest rate|tax|budget|investment|finance|economics|market|crypto|banking|accounting)\b/i, 'Finance & Economics'],
  [/\b(constitution|contract|court|rights|law|legal|ipc|crime|policy|governance|parliament)\b/i, 'Law & Governance'],
  [/\b(war|empire|revolution|ancient|medieval|history|civilization|independence|treaty|dynasty)\b/i, 'History & Social Studies'],
  [/\b(climate|continent|river|mountain|ocean|monsoon|geography|latitude|earthquake|volcano)\b/i, 'Geography & Earth Sciences'],
  [/\b(grammar|poem|novel|essay|literature|shakespeare|metaphor|vocabulary|writing|language|translation|telugu|hindi|tamil)\b/i, 'Language & Literature'],
  [/\b(marketing|branding|startup|strategy|management|sales|product|leadership|business|hr)\b/i, 'Business & Management'],
];

const detectCategoryFromText = (text: string): string => {
  for (const [pattern, field] of KEYWORD_FIELD_MAP) {
    if (pattern.test(text)) return field;
  }
  const lower = text.toLowerCase();
  const matched = GLOBAL_FIELDS.find((field) =>
    field
      .toLowerCase()
      .split(/[\s/&()]+/)
      .some((word) => word.length >= 4 && lower.includes(word))
  );
  return matched || 'General Knowledge';
};

export const HomeScreen: React.FC = () => {
  const { user, updateUserPreferences } = useUser();
  const [searchInput, setSearchInput] = useState('');
  const [messages, setMessages] = useState<HomeChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const timersRef = useRef<number[]>([]);
  const promptRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = promptRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [searchInput]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('kugaya:voice-state', { detail: { active: orbState !== 'idle' } })
    );
  }, [orbState]);

  useEffect(() => {
    const onVoiceTrigger = () => handleVoiceClick();
    window.addEventListener('kugaya:voice-trigger', onVoiceTrigger);
    return () => window.removeEventListener('kugaya:voice-trigger', onVoiceTrigger);
  });

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      audioRef.current?.pause();
    };
  }, []);

  const stopSpeechRecognition = () => {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
  };

  const detectAndPersistLanguageFromTranscript = (transcript: string) => {
    let detected: string | null = null;
    if (/[\u0C00-\u0C7F]/.test(transcript)) detected = 'Telugu';
    else if (/[\u0900-\u097F]/.test(transcript)) detected = 'Hindi';
    else if (/[\u0B80-\u0BFF]/.test(transcript)) detected = 'Tamil';
    else if (/[\u0C80-\u0CFF]/.test(transcript)) detected = 'Kannada';
    else if (/[\u0D00-\u0D7F]/.test(transcript)) detected = 'Malayalam';
    else if (/[\u0980-\u09FF]/.test(transcript)) detected = 'Bengali';

    if (detected && detected !== user.base_language) {
      updateUserPreferences({ base_language: detected }).catch(() => {
        // ignore offline backend error
      });
    }
  };

  const startSpeechRecognition = () => {
    const SpeechRecognitionClass =
      (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setSearchInput('Speech recognition is not supported in this browser.');
      return;
    }

    stopSpeechRecognition();
    const recognition = new SpeechRecognitionClass();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = detectSpeechLocale(user.base_language);

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      const cleaned = transcript.trim();
      setSearchInput(cleaned);
      if (cleaned) detectAndPersistLanguageFromTranscript(cleaned);

      // Auto-stop after 2.2s of silence so the user doesn't get stuck recording
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = window.setTimeout(() => {
        stopSpeechRecognition();
        setOrbState('idle');
      }, 2200);
    };

    recognition.onend = () => {
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      recognitionRef.current = null;
      setOrbState((prev) => (prev === 'asking' ? 'idle' : prev));
    };

    recognition.onerror = (e: any) => {
      console.warn('SpeechRecognition event:', e?.error || e);
      if (e?.error === 'aborted') return;
      if (e?.error === 'no-speech') return;
      if (e?.error === 'network') {
        setSearchInput('Voice API blocked by browser (Brave disables Web Speech API). Try Chrome or Edge.');
      } else if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') {
        setSearchInput('Microphone permission denied. Please allow mic access in browser settings.');
      }
      stopSpeechRecognition();
      setOrbState('idle');
    };

    try {
      recognition.start();
    } catch (err) {
      console.warn('SpeechRecognition start skipped:', err);
    }
  };

  const handleVoiceClick = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (orbState === 'asking') {
      stopSpeechRecognition();
      setOrbState('idle');
    } else if (orbState === 'idle') {
      setOrbState('asking');
      startSpeechRecognition();
    } else {
      setOrbState('idle');
    }
  };

  const playTTS = async (text: string) => {
    try {
      audioRef.current?.pause();
      const res = await synthesizeTTS(
        text.slice(0, 600),
        detectLanguageCode(user.base_language),
        user.speech_playback_speed || 1.0
      );
      if (res.audio_base64) {
        const audio = new Audio(`data:audio/wav;base64,${res.audio_base64}`);
        audioRef.current = audio;
        setOrbState('responding');
        audio.onended = () => setOrbState('idle');
        audio.onerror = () => setOrbState('idle');
        await audio.play();
      }
    } catch {
      // Backend TTS unavailable — return cleanly to idle
      setOrbState('idle');
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchInput.trim();
    if (!query || isSending) return;

    stopSpeechRecognition();
    setSearchInput('');
    setIsSending(true);
    setOrbState('thinking');

    const category = detectCategoryFromText(query);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: query, category },
    ]);

    try {
      const resp = await sendTutorQuery(
        query,
        user.base_language || 'English',
        user.dialect || 'Standard',
        conversationId || undefined,
        category,
        false // Home chatbot answers directly via Muse Spark
      );
      setConversationId(resp.conversation_id);
      const replyText =
        resp.explanation?.simple_explanation ||
        resp.explanation?.exam_ready_answer ||
        'Here is your explanation.';

      setMessages((prev) => [
        ...prev,
        { id: resp.message_id || `a-${Date.now()}`, role: 'assistant', text: replyText, category },
      ]);

      // Auto-save to Saved Lessons & Concepts
      saveLesson({
        title: query.slice(0, 80),
        category,
        key_points: replyText,
        tags: `home-chat,${category}`,
        conversation_id: resp.conversation_id,
      }).catch(() => {
        // ignore if backend unavailable
      });

      // Invoke Gnani TTS automatically when answering
      setOrbState('responding');
      await playTTS(replyText);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Could not reach the Kugaya backend (Muse Spark / Gnani). Start the FastAPI server and try again.',
          category,
        },
      ]);
      setOrbState('idle');
    } finally {
      setIsSending(false);
    }
  };

  const orbStateClass: Record<OrbState, string> = {
    idle: 'orb-3d-idle',
    asking: 'orb-3d-asking',
    thinking: 'orb-3d-thinking',
    responding: 'orb-3d-responding',
  };

  return (
    <div className="flex-1 flex flex-col justify-between min-h-[calc(100dvh-12rem)] gap-4">
      {/* Center Area: ChatGPT-style inline chat OR Centered 3D WebGL Voice-Powered Orb */}
      {messages.length > 0 ? (
        <div className="flex-1 flex flex-col gap-3 overflow-y-auto py-2">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user' ? 'self-end neu-inset' : 'self-start neu-surface-sm'
              }`}
              style={{ color: 'var(--neu-text)' }}
            >
              <div>{m.text}</div>
              {m.role === 'assistant' && (
                <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-slate-500/20 text-[10px]">
                  <span style={{ color: 'var(--neu-muted)' }}>{m.category}</span>
                  <button
                    type="button"
                    onClick={() => playTTS(m.text)}
                    className="flex items-center gap-1 font-semibold cursor-pointer"
                    style={{ color: 'var(--neu-accent)' }}
                  >
                    <span className="material-symbols-outlined text-sm">volume_up</span>
                    <span>Listen</span>
                  </button>
                </div>
              )}
            </div>
          ))}
          {isSending && (
            <div
              className="self-start neu-surface-sm rounded-2xl px-4 py-2.5 text-xs flex items-center gap-2"
              style={{ color: 'var(--neu-accent)' }}
            >
              <span className="material-symbols-outlined text-sm animate-spin">sync</span>
              <span>Thinking with Muse Spark...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center py-6">
          <button
            type="button"
            onClick={handleVoiceClick}
            aria-label={`Kugaya Orb (${orbState})`}
            title={orbState === 'idle' ? 'Tap to listen' : 'Tap to stop'}
            className={`neu-surface relative w-44 h-44 sm:w-52 sm:h-52 md:w-60 md:h-60 rounded-full flex items-center justify-center overflow-hidden border-none cursor-pointer transition-all duration-300 ${orbStateClass[orbState]}`}
          >
            <VoicePoweredOrb
              enableVoiceControl={orbState === 'asking' || orbState === 'responding'}
              hue={0}
              voiceSensitivity={1.5}
              className="w-full h-full rounded-full pointer-events-none"
            />
          </button>
        </div>
      )}

      {/* Live Voice Transcript Banner + Stop Button */}
      {orbState === 'asking' && (
        <div className="neu-surface-sm px-4 py-3 rounded-2xl flex items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 animate-pulse shrink-0" />
            <span
              className="text-sm truncate"
              style={{
                fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
                color: searchInput ? 'var(--neu-text)' : 'var(--neu-muted)',
              }}
            >
              {searchInput || 'Listening… speak now'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSpeechRecognition();
              setOrbState('idle');
            }}
            className="neu-btn px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1"
            style={{ color: '#fb7185' }}
          >
            <span className="material-symbols-outlined text-sm fill-1">stop_circle</span>
            <span>Stop</span>
          </button>
        </div>
      )}

      {/* Bottom Prompt Bar Container (ChatGPT-style auto-growing/shrinking) */}
      <div className="neu-surface p-4 rounded-3xl w-full mb-2">
        <form onSubmit={handleSearchSubmit} className="flex items-end gap-2.5">
          <textarea
            ref={promptRef}
            id="kugaya-home-prompt"
            name="prompt"
            rows={1}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSearchSubmit(e);
              }
            }}
            placeholder="Ask anything..."
            className="neu-inset flex-1 px-4 py-3 rounded-2xl text-sm leading-relaxed resize-none overflow-y-auto focus:outline-none transition-[height] duration-150"
            style={{
              fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
              fontWeight: 400,
              color: 'var(--neu-text)',
              minHeight: '48px',
              maxHeight: '160px',
            }}
          />
          <button
            type="submit"
            disabled={isSending || !searchInput.trim()}
            className="neu-btn px-5 h-12 rounded-2xl text-xs font-bold shrink-0 cursor-pointer disabled:opacity-40"
            style={{ color: 'var(--neu-accent)' }}
          >
            Ask
          </button>
        </form>
      </div>
    </div>
  );
};
