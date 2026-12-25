import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import type { TutorInquiryResponse, MessageItem, CurriculumDocumentSummary } from '../types';
import {
  sendTutorQuery,
  transcribeAudio,
  fetchCurriculumDocuments,
  uploadCurriculumDocument,
  deleteCurriculumDocument,
  fetchConversationDetail,
} from '../services/api';
import { ExplanationStream } from '../components/ExplanationStream';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { VoicePoweredOrb } from '../components/ui/voice-powered-orb';

const GLOBAL_FIELDS: string[] = [
  // Engineering & Technology
  'Computer Science & Engineering',
  'Software Engineering',
  'Artificial Intelligence & Machine Learning',
  'Data Science & Analytics',
  'Cybersecurity & Information Security',
  'Cloud Computing & DevOps',
  'Information Technology',
  'Electrical Engineering',
  'Electronics & Communication Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Aerospace & Aeronautical Engineering',
  'Automobile & Automotive Engineering',
  'Biomedical Engineering',
  'Biotechnology & Genetic Engineering',
  'Robotics & Mechatronics',
  'Industrial & Manufacturing Engineering',
  'Metallurgical & Materials Engineering',
  'Petroleum & Mining Engineering',
  'Environmental Engineering',
  'Nuclear Engineering',
  'Marine & Naval Engineering',
  'Textile Engineering',
  'Agricultural Engineering',
  // Medicine & Healthcare
  'Medicine & Surgery (MBBS / MD)',
  'Dentistry (BDS / DDS)',
  'Nursing & Midwifery',
  'Pharmacy & Pharmacology',
  'Physiotherapy & Rehabilitation',
  'Public Health & Epidemiology',
  'Cardiology',
  'Neurology & Neurosurgery',
  'Orthopedics',
  'Pediatrics',
  'Psychiatry & Mental Health',
  'Radiology & Medical Imaging',
  'Anesthesiology',
  'Dermatology',
  'Ophthalmology',
  'Oncology',
  'Pathology & Laboratory Medicine',
  'Emergency & Critical Care Medicine',
  'Veterinary Medicine',
  'Nutrition & Dietetics',
  'Ayurveda / Homeopathy / Alternative Medicine',
  'Optometry & Audiology',
  // Natural Sciences & Mathematics
  'Physics',
  'Chemistry',
  'Biology & Life Sciences',
  'Mathematics & Applied Mathematics',
  'Statistics & Actuarial Science',
  'Astronomy & Astrophysics',
  'Geology & Earth Sciences',
  'Environmental Science & Ecology',
  'Microbiology & Immunology',
  'Biochemistry & Molecular Biology',
  'Genetics & Genomics',
  'Forensic Science',
  'Oceanography & Atmospheric Science',
  // Business, Finance & Economics
  'Business Administration & Management (MBA)',
  'Finance & Investment Banking',
  'Accounting & Auditing',
  'Economics',
  'Marketing & Advertising',
  'Human Resource Management',
  'Supply Chain & Logistics',
  'Entrepreneurship & Innovation',
  'International Business & Trade',
  // Law, Governance & Social Sciences
  'Law & Legal Studies (LLB / LLM)',
  'Political Science & International Relations',
  'Public Policy & Administration',
  'Psychology & Behavioral Sciences',
  'Sociology & Anthropology',
  'History & Archaeology',
  'Geography & Urban Studies',
  'Criminology & Criminal Justice',
  'Social Work',
  // Arts, Design, Architecture & Media
  'Architecture & Landscape Design',
  'Urban & Regional Planning',
  'Interior & Product Design',
  'Graphic Design & Visual Communication',
  'Fashion & Apparel Design',
  'Fine Arts & Performing Arts',
  'Film, Television & Digital Media',
  'Journalism & Mass Communication',
  'Literature & Linguistics',
  'Philosophy & Ethics',
  // Education, Agriculture & Applied Fields
  'Education & Pedagogy',
  'Agriculture & Agronomy',
  'Horticulture & Forestry',
  'Hospitality, Tourism & Culinary Arts',
  'Sports Science & Kinesiology',
  'Aviation & Pilot Training',
  'Library & Information Science',
];

export const TutorScreen: React.FC = () => {
  const { user } = useUser();
  const location = useLocation();
  const audioRecorder = useAudioRecorder();

  const [queryInput, setQueryInput] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [latestResponse, setLatestResponse] = useState<TutorInquiryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Curriculum RAG state
  const [useCurriculumRag, setUseCurriculumRag] = useState(true);
  const [showCurriculumModal, setShowCurriculumModal] = useState(false);
  const [curriculumDocs, setCurriculumDocs] = useState<CurriculumDocumentSummary[]>([]);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docUploadSuccess, setDocUploadSuccess] = useState<string | null>(null);
  const [docUploadError, setDocUploadError] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('Computer Science & Engineering');
  const [subjectQuery, setSubjectQuery] = useState('');
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);

  const filteredFields = GLOBAL_FIELDS.filter((field) =>
    field.toLowerCase().includes(subjectQuery.trim().toLowerCase())
  );

  // Real microphone recording & speech-to-text preview
  const [isRecording, setIsRecording] = useState(false);
  const [orbState, setOrbState] = useState<'idle' | 'asking' | 'thinking' | 'responding'>('idle');
  const orbTimersRef = useRef<number[]>([]);
  const [transcriptionPreview, setTranscriptionPreview] = useState<string | null>(null);

  const runOrbPreview = () => {
    orbTimersRef.current.forEach((id) => window.clearTimeout(id));
    orbTimersRef.current = [];
    setOrbState('asking');
    orbTimersRef.current.push(
      window.setTimeout(() => setOrbState('thinking'), 900),
      window.setTimeout(() => setOrbState('responding'), 1900),
      window.setTimeout(() => setOrbState('idle'), 2800)
    );
  };

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('kugaya:voice-state', {
        detail: { active: isRecording || isLoading || orbState !== 'idle' },
      })
    );
  }, [isRecording, isLoading, orbState]);

  useEffect(() => {
    const onVoiceTrigger = () => {
      orbTimersRef.current.forEach((id) => window.clearTimeout(id));
      orbTimersRef.current = [];
      setOrbState((prev) => (prev === 'idle' ? 'asking' : 'idle'));
    };
    window.addEventListener('kugaya:voice-trigger', onVoiceTrigger);
    return () => window.removeEventListener('kugaya:voice-trigger', onVoiceTrigger);
  });

  useEffect(() => {
    return () => {
      orbTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);
  const recognitionRef = useRef<any>(null);
  const initialQueryExecutedRef = useRef<string | null>(null);

  const loadCurriculumDocs = async () => {
    try {
      const docs = await fetchCurriculumDocuments();
      setCurriculumDocs(docs);
    } catch (e) {
      console.error('Failed to load curriculum documents:', e);
    }
  };

  const executeExplanation = async (queryString: string, convId: string | null = conversationId) => {
    if (!queryString.trim() || isLoading) return;

    try {
      setIsLoading(true);
      setErrorMessage(null);

      // Append user inquiry message immediately
      const userMsg: MessageItem = {
        id: `local_${Date.now()}`,
        role: 'user',
        query: queryString.trim(),
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      // Call FastAPI Baseten reasoning engine with RAG parameter
      const res = await sendTutorQuery(
        queryString.trim(),
        user.base_language,
        user.dialect,
        convId || undefined,
        selectedSubject,
        useCurriculumRag
      );

      setConversationId(res.conversation_id);
      setLatestResponse(res);

      // Append assistant explanation message (deduplicated by id)
      const asstMsg: MessageItem = {
        id: res.message_id,
        role: 'assistant',
        query: queryString.trim(),
        explanation: res.explanation,
        created_at: res.created_at,
      };
      setMessages((prev) => {
        if (prev.some((m) => m.id === asstMsg.id)) return prev;
        return [...prev, asstMsg];
      });
      setTranscriptionPreview(null);
      setQueryInput('');
    } catch (err: unknown) {
      console.error(err);
      setErrorMessage('Could not complete inquiry with Baseten Meta Muse Spark Open. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCurriculumDocs();
  }, []);

  useEffect(() => {
    if (location.state) {
      const stateObj = location.state as { initialQuery?: string; continueConversationId?: string };
      if (stateObj.initialQuery) {
        if (initialQueryExecutedRef.current !== stateObj.initialQuery) {
          initialQueryExecutedRef.current = stateObj.initialQuery;
          setQueryInput(stateObj.initialQuery);
          executeExplanation(stateObj.initialQuery, null);
          window.history.replaceState({}, document.title);
        }
      } else if (stateObj.continueConversationId) {
        setConversationId(stateObj.continueConversationId);
        fetchConversationDetail(stateObj.continueConversationId)
          .then((detail) => {
            if (detail && detail.messages) {
              setMessages(detail.messages);
            }
          })
          .catch(console.error);
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingDoc(true);
      setDocUploadError(null);
      setDocUploadSuccess(null);

      const resp = await uploadCurriculumDocument(file, customTitle || undefined, selectedSubject);
      setDocUploadSuccess(resp.message);
      setCustomTitle('');
      await loadCurriculumDocs();
    } catch (err: unknown) {
      setDocUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploadingDoc(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      await deleteCurriculumDocument(docId);
      await loadCurriculumDocs();
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeExplanation(queryInput);
  };

  const handleStartNewConversation = () => {
    setConversationId(null);
    setMessages([]);
    setLatestResponse(null);
    setQueryInput('');
    setErrorMessage(null);
  };

  const handleMicrophoneInput = async () => {
    // If currently recording, STOP recording and finalize speech
    if (isRecording || audioRecorder.isRecording) {
      setIsRecording(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      setTranscriptionPreview('Finalizing audio transcription...');
      const blob = await audioRecorder.stopRecording();
      if (blob && blob.size > 64) {
        try {
          const langCode = user.base_language.toLowerCase().slice(0, 2);
          const stt = await transcribeAudio(blob, langCode);
          if (stt.transcription && stt.transcription.trim()) {
            setTranscriptionPreview(stt.transcription);
            setQueryInput(stt.transcription);
            return;
          }
        } catch (err) {
          console.warn('Gnani Prisma STT upload note:', err);
        }
      }
      return;
    }

    // START recording
    try {
      setIsRecording(true);
      setTranscriptionPreview(`Listening (${user.base_language}). Speak now and tap mic again when done.`);
      audioRecorder.resetRecording();
      await audioRecorder.startRecording();

      // Attach native browser SpeechRecognition for live responsive transcription
      const SpeechRecognitionClass =
        (window as unknown as { SpeechRecognition: any }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition: any }).webkitSpeechRecognition;

      if (SpeechRecognitionClass) {
        const recognition = new SpeechRecognitionClass();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;

        const langLower = user.base_language.toLowerCase();
        recognition.lang = langLower.includes('telugu')
          ? 'te-IN'
          : langLower.includes('hindi')
          ? 'hi-IN'
          : langLower.includes('tamil')
          ? 'ta-IN'
          : langLower.includes('kannada')
          ? 'kn-IN'
          : langLower.includes('bengali')
          ? 'bn-IN'
          : langLower.includes('malayalam')
          ? 'ml-IN'
          : 'en-IN';

        recognition.onresult = (event: any) => {
          let text = '';
          for (let i = 0; i < event.results.length; i++) {
            text += event.results[i][0].transcript + ' ';
          }
          if (text.trim()) {
            setTranscriptionPreview(text.trim());
            setQueryInput(text.trim());
          }
        };

        recognition.onerror = (e: any) => {
          console.warn('SpeechRecognition interim event:', e);
        };

        try {
          recognition.start();
        } catch (err) {
          console.warn('SpeechRecognition start skipped:', err);
        }
      }
    } catch (err) {
      console.error(err);
      setIsRecording(false);
      setTranscriptionPreview('Could not access microphone. Please enable mic permissions in your browser.');
    }
  };

  const handleFollowUp = (followUpText: string) => {
    executeExplanation(followUpText, conversationId);
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Active Workspace Header */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {/* Top-Left: Live Muse Spark */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high border border-primary-container/20 text-xs text-primary font-semibold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container animate-pulse"></span>
            <span>Live Muse Spark</span>
          </div>

          {/* Top-Center: Ai Tutor (Vegan Style) */}
          <h2
            className="text-3xl text-center tracking-wide"
            style={{
              fontFamily: "'Vegan Style', 'Pacifico', cursive",
              fontWeight: 400,
              color: 'var(--neu-accent)',
            }}
          >
            Ai Tutor
          </h2>

          {/* Top-Right: RAG Grounding Toggle */}
          <button
            onClick={() => setUseCurriculumRag(!useCurriculumRag)}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all shrink-0 ${
              useCurriculumRag
                ? 'bg-primary/20 text-primary border-primary/40 shadow-neon'
                : 'bg-surface-container-high text-on-surface-variant border-outline-variant/40'
            }`}
            title="Toggle Curriculum Grounding"
          >
            <span className="material-symbols-outlined text-sm">
              {useCurriculumRag ? 'verified' : 'menu_book'}
            </span>
            <span>RAG Grounding: {useCurriculumRag ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Curriculum Documents Manager Button */}
          <button
            onClick={() => setShowCurriculumModal(true)}
            className="px-3 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest border border-surface-container-highest text-xs text-on-surface hover:text-primary transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">library_books</span>
            <span>Curriculum ({curriculumDocs.length})</span>
          </button>

          {conversationId && (
            <button
              onClick={handleStartNewConversation}
              className="px-2.5 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest border border-surface-container-highest text-[11px] text-on-surface-variant hover:text-primary transition-all flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              <span>New Thread</span>
            </button>
          )}
        </div>
      </div>

      {/* Query Input Box */}
      <div className="p-4 rounded-3xl bg-surface-container-low border border-surface-container-highest shadow-md space-y-3">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <textarea
              rows={3}
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ask a question about your syllabus from your uploaded PDFs or files..."
              className="w-full p-3.5 pr-12 rounded-2xl bg-surface-container-high border border-surface-container-highest text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container resize-none"
            />
            {/* Inline Mic Trigger */}
            <button
              type="button"
              onClick={handleMicrophoneInput}
              className={`absolute right-3 top-3 p-2 rounded-xl border transition-all ${
                isRecording || audioRecorder.isRecording
                  ? 'bg-primary-container text-on-primary-container border-primary-container animate-pulse'
                  : 'bg-surface-container-lowest text-primary border-outline-variant/30 hover:border-primary-container'
              }`}
              title={isRecording || audioRecorder.isRecording ? 'Stop Recording' : 'Voice Input'}
            >
              <span className="material-symbols-outlined text-base">
                {isRecording || audioRecorder.isRecording ? 'stop' : 'mic'}
              </span>
            </button>
          </div>

          {/* Speech Transcription Live Preview */}
          {transcriptionPreview && (
            <div className="p-2.5 rounded-xl bg-surface-container-high/80 border border-primary-container/30 flex items-center justify-between text-xs text-on-surface">
              <span className="truncate italic">STT: "{transcriptionPreview}"</span>
              <span className="text-[10px] text-primary shrink-0 ml-2 font-semibold">
                Preview / Editable
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="text-[11px] text-on-surface-variant flex items-center gap-2">
              {useCurriculumRag && (
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-[10px] text-primary font-medium">
                  Curriculum Grounded
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoading || !queryInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-surface-tint to-primary-container text-on-primary text-xs font-bold shadow-neon disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 active:scale-95 transition-all"
            >
              {isLoading ? (
                <>
                  <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                  <span>Reasoning (Muse Spark)...</span>
                </>
              ) : (
                <span>Explain Concept</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Error Notice */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-error-container/20 border border-error/40 text-error text-xs flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => executeExplanation(queryInput)} className="underline font-bold">
            Retry
          </button>
        </div>
      )}

      {/* Conversation Thread / Message Stream */}
      {messages.length > 0 ? (
        <div className="space-y-6">
          {messages
            .filter((m, idx, arr) => {
              if (m.role !== 'assistant' || !m.explanation) return false;
              // Guard against duplicate assistant explanations for the same query within this thread
              const firstIdx = arr.findIndex(
                (other) =>
                  other.role === 'assistant' &&
                  (other.id === m.id ||
                    (other.query.trim().toLowerCase() === m.query.trim().toLowerCase() &&
                      other.explanation?.simple_explanation === m.explanation?.simple_explanation))
              );
              return firstIdx === idx;
            })
            .map((m) => {
              return (
                <div key={m.id} className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-on-surface-variant px-1">
                    <span className="font-semibold text-primary">Kugaya Explanation</span>
                    <span>{new Date(m.created_at).toLocaleTimeString()}</span>
                  </div>
                  <ExplanationStream
                    query={m.query}
                    explanation={m.explanation!}
                    language={user.base_language}
                    provider={latestResponse?.provider || 'baseten/muse-spark-open'}
                    latencyMs={latestResponse?.latency_ms}
                    onAskFollowUp={handleFollowUp}
                  />
                </div>
              );
            })}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center py-8">
          <button
            type="button"
            onClick={() => {
              if (orbState !== 'idle') {
                orbTimersRef.current.forEach((id) => window.clearTimeout(id));
                orbTimersRef.current = [];
                setOrbState('idle');
              } else {
                runOrbPreview();
              }
            }}
            aria-label={`Kugaya Orb (${isLoading ? 'thinking' : isRecording ? 'asking' : orbState})`}
            title={orbState === 'idle' ? 'Click to preview orb states' : 'Click to stop'}
            className={`neu-surface relative w-52 h-52 rounded-full flex items-center justify-center overflow-hidden border-none cursor-pointer transition-all duration-300 ${
              isLoading
                ? 'orb-3d-thinking'
                : isRecording
                ? 'orb-3d-asking'
                : orbState === 'asking'
                ? 'orb-3d-asking'
                : orbState === 'thinking'
                ? 'orb-3d-thinking'
                : orbState === 'responding'
                ? 'orb-3d-responding'
                : 'orb-3d-idle'
            }`}
          >
            <VoicePoweredOrb
              enableVoiceControl={isRecording || orbState === 'asking' || orbState === 'responding'}
              hue={0}
              voiceSensitivity={1.5}
              className="w-full h-full rounded-full pointer-events-none"
            />
          </button>
        </div>
      )}

      {/* Curriculum Documents Modal */}
      {showCurriculumModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-surface-container-low border border-primary/40 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-surface-container-highest pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl">auto_stories</span>
                <div>
                  <h3 className="text-base font-bold text-on-surface">Curriculum Knowledge Base</h3>
                  <p className="text-xs text-on-surface-variant">
                    Accredited textbooks and lecture notes indexed for Hybrid RAG grounding
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCurriculumModal(false)}
                className="p-1 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Ingestion Area */}
            <div className="neu-surface-sm p-4 rounded-2xl space-y-3">
              <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">upload_file</span>
                <span>Upload Textbook or Notes (.pdf, .txt, .md)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Document Title (Optional)"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="neu-inset px-3 py-2 rounded-xl text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none"
                />
                {/* Searchable Global Field Dropdown */}
                <div className="relative">
                  <input
                    id="curriculum-field-search"
                    name="subject"
                    type="text"
                    value={showSubjectDropdown ? subjectQuery : selectedSubject}
                    onFocus={() => {
                      setSubjectQuery('');
                      setShowSubjectDropdown(true);
                    }}
                    onChange={(e) => {
                      setSubjectQuery(e.target.value);
                      setShowSubjectDropdown(true);
                    }}
                    onBlur={() => {
                      // Delay so click on option registers first
                      window.setTimeout(() => setShowSubjectDropdown(false), 150);
                    }}
                    placeholder="Search any field worldwide..."
                    autoComplete="off"
                    className="neu-inset w-full px-3 py-2 pr-8 rounded-xl text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none"
                  />
                  <span className="material-symbols-outlined text-base text-on-surface-variant absolute right-2.5 top-2 pointer-events-none">
                    search
                  </span>
                  {showSubjectDropdown && (
                    <div className="absolute left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl bg-surface-container-low border border-outline-variant/40 shadow-xl z-50">
                      {filteredFields.length > 0 ? (
                        filteredFields.map((field) => (
                          <button
                            key={field}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setSelectedSubject(field);
                              setSubjectQuery('');
                              setShowSubjectDropdown(false);
                            }}
                            className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                              selectedSubject === field
                                ? 'text-primary font-bold bg-surface-container-high'
                                : 'text-on-surface hover:bg-surface-container-high'
                            }`}
                          >
                            {field}
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-xs text-on-surface-variant">
                          No matching field found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold cursor-pointer hover:bg-primary/90 transition-all">
                  <span className="material-symbols-outlined text-sm">attach_file</span>
                  <span>{isUploadingDoc ? 'Indexing...' : 'Choose File to Index'}</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={handleFileUpload}
                    disabled={isUploadingDoc}
                    className="hidden"
                  />
                </label>
              </div>

              {docUploadSuccess && (
                <div className="text-xs text-emerald-400 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">check_circle</span>
                  <span>{docUploadSuccess}</span>
                </div>
              )}
              {docUploadError && (
                <div className="text-xs text-error flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">error</span>
                  <span>{docUploadError}</span>
                </div>
              )}
            </div>

            {/* Active Documents List */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                Indexed Textbooks & Notes ({curriculumDocs.length})
              </div>
              {curriculumDocs.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-outline-variant/30 text-center text-xs text-on-surface-variant">
                  No custom textbooks uploaded yet. Standard AICTE Engineering Syllabus grounding is active as accredited fallback.
                </div>
              ) : (
                <div className="space-y-2">
                  {curriculumDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="neu-surface-sm p-3 rounded-xl flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-on-surface flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-primary text-sm">description</span>
                          <span>{doc.title}</span>
                          <span className="px-1.5 py-0.2 rounded bg-surface-container-highest text-[10px] text-on-surface-variant font-mono uppercase">
                            {doc.file_type}
                          </span>
                        </div>
                        <div className="text-[10px] text-on-surface-variant flex items-center gap-2">
                          <span>{doc.subject}</span>
                          <span>•</span>
                          <span>{doc.chunk_count} vector chunks</span>
                          <span>•</span>
                          <span>{Math.round(doc.file_size_bytes / 1024)} KB</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1.5 rounded-lg text-error hover:bg-error-container/20 transition-colors"
                        title="Delete Document"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-surface-container-highest flex justify-end">
              <button
                onClick={() => setShowCurriculumModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-highest hover:bg-surface-container-high text-xs font-bold text-on-surface transition-colors"
              >
                Close Library
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
