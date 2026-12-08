import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, Clock, ArrowRight, Settings, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sendChatMessage, getLlmStatus, saveLlmKey } from '../api/client';
import LlmSettingsModal from '../components/chat/LlmSettingsModal';

const QUICK_PROMPTS = [
  'Why is PM2.5 elevated today?',
  'Is it safe to run outdoors?',
  'How do HEPA purifiers work?',
  'Explain temperature inversion',
  'Compare Delhi vs Mumbai air',
];

export default function AirSenseChatPage() {
  const { selectedCity } = useApp();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I am **AirSense AI**, your conversational environmental analyst for **${selectedCity}**.\n\nYou can ask me **ANY question** — from live PM2.5 readings, atmospheric physics (like temperature inversions), and multi-day ML forecasts, to health guidance for sensitive groups, mask filtration efficacy, or air purifier recommendations. How may I help you today?`,
      sources: [`CPCB Reference Network (${selectedCity})`, 'Open-Meteo Synoptic Grid'],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      followups: ['What is the current AQI?', 'Why has PM2.5 increased?', 'Is it safe for children to play outdoors?', 'How do HEPA air purifiers work?'],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [llmStatus, setLlmStatus] = useState({ active_provider: 'Autonomous RAG Neural Engine', has_external_key: false, providers: { gemini: false, openai: false, groq: false } });
  const [providerChoice, setProviderChoice] = useState(() => sessionStorage.getItem('urbanair_llm_provider') || 'gemini');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [sessionApiKey, setSessionApiKey] = useState(() => sessionStorage.getItem('urbanair_llm_key') || '');
  const [savingKey, setSavingKey] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const checkStatus = () => {
    getLlmStatus().then((res) => { if (res.data) setLlmStatus(res.data); }).catch(() => {});
  };

  useEffect(() => {
    checkStatus();
  }, []);

  useEffect(() => {
    if (!showSettingsModal) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') setShowSettingsModal(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSettingsModal]);

  const handleSaveKey = async (e) => {
    if (e) e.preventDefault();
    const cleanedKey = apiKeyInput.trim();
    if (!cleanedKey) return;
    setSavingKey(true);
    setKeyFeedback(null);
    try {
      sessionStorage.setItem('urbanair_llm_key', cleanedKey);
      sessionStorage.setItem('urbanair_llm_provider', providerChoice);
      setSessionApiKey(cleanedKey);
      if (localStorage.getItem('urbanair_token')) {
        await saveLlmKey({ provider: providerChoice, api_key: cleanedKey }).catch(() => {});
      }
      setKeyFeedback({ type: 'success', message: `${providerChoice.toUpperCase()} API key activated for this session!` });
      setApiKeyInput('');
      checkStatus();
      setTimeout(() => { setShowSettingsModal(false); setKeyFeedback(null); }, 2200);
    } catch (err) {
      console.error('Error activating key:', err);
      setKeyFeedback({ type: 'error', message: 'Failed to activate key. Please verify input.' });
    } finally {
      setSavingKey(false);
    }
  };

  const handleSend = async (queryText) => {
    const q = (queryText || input).trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: 'user', content: q, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setInput('');
    setLoading(true);
    try {
      const res = await sendChatMessage({
        query: q,
        city_name: selectedCity,
        conversation_history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        api_key: sessionApiKey || undefined,
        provider: sessionApiKey ? providerChoice : 'auto',
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.response,
          sources: res.data.data_sources || ['UrbanAir AI Intelligence Core'],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          followups: res.data.suggested_followups || [],
        },
      ]);
    } catch (err) {
      console.error('Chat error:', err);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'I encountered an error querying the intelligence layer. Please verify connectivity and try again.', timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] space-y-3 max-w-[1600px] mx-auto text-white">
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-500 to-mint-400 p-0.5 shadow-md shadow-brand-500/20">
            <div className="w-full h-full bg-dark-surface rounded-[10px] flex items-center justify-center"><Sparkles className="w-5 h-5 text-brand-400 animate-pulse" aria-hidden="true" /></div>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-white">AirSense AI — Conversational Atmospheric Analyst</h1>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                llmStatus.has_external_key || sessionApiKey ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-brand-500/20 text-[#9DC4B5] border-brand-500/30'
              }`}>
                {llmStatus.has_external_key || sessionApiKey ? '🟢 LLM ONLINE' : '🌿 RAG NEURAL ENGINE'}
              </span>
            </div>
            <p className="text-xs text-[#e5f3ed]">Active Domain: <strong className="text-white">{selectedCity}</strong> • Grounded in live sensors, synoptic meteorology &amp; ML models</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSettingsModal(true)}
          className="px-3 py-1.5 rounded-xl bg-dark-bg hover:bg-brand-500/20 border border-dark-border text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm self-end sm:self-auto"
          title="Configure Gemini or OpenAI Key"
        >
          <Settings className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" />
          <span>LLM Settings</span>
        </button>
      </div>

      <div role="log" aria-label="Conversation history" aria-live="polite" className="flex-1 bg-dark-surface border border-dark-border rounded-2xl p-4 sm:p-5 overflow-y-auto space-y-4 shadow-xl">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${
              m.role === 'user' ? 'bg-brand-500 text-white border-brand-400/40' : 'bg-dark-bg text-brand-400 border-dark-border'
            }`}>
              {m.role === 'user' ? <User className="w-4 h-4" aria-hidden="true" /> : <Bot className="w-4 h-4" aria-hidden="true" />}
            </div>
            <div className={`max-w-3xl rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 shadow-md ${
              m.role === 'user' ? 'bg-brand-600 text-white rounded-tr-sm' : 'bg-dark-bg/95 border border-dark-border text-white rounded-tl-sm'
            }`}>
              <div className="whitespace-pre-line text-xs sm:text-sm font-normal text-[#ffffff] space-y-2 leading-relaxed">{m.content}</div>
              {m.sources?.length > 0 && (
                <div className="pt-2 border-t border-dark-border/60 text-[10px] text-[#e5f3ed] flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-[#9DC4B5]">Verified Sources:</span>
                  {m.sources.map((s, i) => <span key={i} className="px-2 py-0.5 rounded bg-dark-surface text-white border border-dark-border font-mono text-[10px]">{s}</span>)}
                </div>
              )}
              {m.followups?.length > 0 && (
                <div className="pt-2 border-t border-dark-border/40 flex flex-wrap gap-1.5">
                  {m.followups.map((f, i) => (
                    <button key={i} type="button" onClick={() => handleSend(f)} className="px-2.5 py-1 rounded-lg bg-dark-surface hover:bg-brand-500/20 border border-dark-border text-white hover:text-[#9DC4B5] transition-colors text-[11px] font-medium flex items-center gap-1 cursor-pointer">
                      <span>{f}</span>
                      <ArrowRight className="w-3 h-3 text-brand-400" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
              <div className="text-[10px] text-[#9DC4B5] flex items-center justify-end gap-1 pt-1">
                <Clock className="w-2.5 h-2.5" aria-hidden="true" /> <span>{m.timestamp}</span>
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-dark-bg border border-dark-border flex items-center justify-center text-brand-400 shadow-sm"><Bot className="w-4 h-4 animate-spin" aria-hidden="true" /></div>
            <div className="bg-dark-bg border border-dark-border rounded-2xl p-3 text-xs text-white flex items-center gap-2 shadow-md">
              <span className="w-2 h-2 rounded-full bg-brand-400 animate-ping" />
              <span>AirSense AI is analyzing sensor telemetry and synthesizing response...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-1 shrink-0">
        <span className="text-[10px] font-bold text-[#9DC4B5] uppercase tracking-wider mr-1 flex items-center gap-1"><Zap className="w-3 h-3 text-brand-400" aria-hidden="true" /> Quick Inquiries:</span>
        {QUICK_PROMPTS.map((p, i) => (
          <button key={i} type="button" onClick={() => handleSend(p)} className="px-2.5 py-1 rounded-lg bg-dark-surface hover:bg-brand-500/20 border border-dark-border text-white text-[11px] font-medium transition-colors cursor-pointer">{p}</button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-2 bg-dark-surface border border-dark-border rounded-2xl p-2 shadow-xl shrink-0">
        <input
          type="text"
          aria-label={`Ask AirSense AI about ${selectedCity}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask AirSense AI anything about ${selectedCity}'s air quality, health advice, forecasts, or pollutants...`}
          className="flex-1 bg-transparent px-3 py-2 text-xs sm:text-sm text-white focus:outline-none placeholder:text-[#e5f3ed]/60"
        />
        <button type="submit" aria-label="Send message to AirSense AI" disabled={!input.trim() || loading} className="p-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-bold transition-all flex items-center justify-center shadow-lg shadow-brand-500/20 cursor-pointer" title="Send query">
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      {showSettingsModal && (
        <LlmSettingsModal
          providerChoice={providerChoice} setProviderChoice={setProviderChoice}
          apiKeyInput={apiKeyInput} setApiKeyInput={setApiKeyInput}
          keyFeedback={keyFeedback} savingKey={savingKey} llmStatus={llmStatus}
          onClose={() => setShowSettingsModal(false)} onSave={handleSaveKey}
        />
      )}
    </div>
  );
}
