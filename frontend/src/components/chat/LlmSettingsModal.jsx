import React from 'react';
import { Settings, ExternalLink, CheckCircle2, AlertCircle, RefreshCw, Key } from 'lucide-react';

export default function LlmSettingsModal({
  providerChoice,
  setProviderChoice,
  apiKeyInput,
  setApiKeyInput,
  keyFeedback,
  savingKey,
  llmStatus,
  onClose,
  onSave,
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="llm-settings-title"
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-dark-surface border border-dark-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-dark-border pb-3">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-400" aria-hidden="true" />
            <h2 id="llm-settings-title" className="text-base font-bold text-white">LLM Provider &amp; API Key Configuration</h2>
          </div>
          <button
            type="button"
            aria-label="Close LLM settings modal"
            onClick={onClose}
            className="text-white hover:text-brand-300 text-sm p-1 rounded-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-[#e5f3ed] leading-relaxed">
          AirSense AI features an autonomous <strong>Environmental RAG Knowledge Engine</strong> by default.
          To unlock unbounded generative reasoning for open-domain inquiries, activate your session key:
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <span className="text-white block mb-1 font-semibold">Select LLM Provider</span>
            <div className="grid grid-cols-3 gap-2">
              {[['gemini', 'Google Gemini'], ['openai', 'OpenAI'], ['groq', 'Groq']].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setProviderChoice(id)}
                  className={`p-2 rounded-xl border text-center font-bold transition-all ${
                    providerChoice === id ? 'bg-brand-500/20 border-brand-500 text-[#9DC4B5]' : 'bg-dark-bg border-dark-border text-white hover:border-brand-500/40'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-white mb-1 font-semibold flex items-center justify-between">
              <label htmlFor="llm-api-key-input">Enter {providerChoice.toUpperCase()} API Key</label>
              {providerChoice === 'gemini' && (
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-brand-300 hover:text-white flex items-center gap-0.5 underline"
                >
                  Get Free Gemini Key <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <input
              id="llm-api-key-input"
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={providerChoice === 'gemini' ? 'AIzaSy...' : 'sk-...'}
              className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-mono text-xs focus:outline-none focus:border-brand-500"
            />
          </div>

          {keyFeedback && (
            <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              keyFeedback.type === 'success' ? 'bg-emerald-950/60 border border-emerald-500/50 text-emerald-200' : 'bg-rose-950/60 border border-rose-500/50 text-rose-200'
            }`}>
              {keyFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />}
              <span>{keyFeedback.message}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#9DC4B5]">Active: {llmStatus.active_provider}</span>
            <button
              type="button"
              onClick={onSave}
              disabled={savingKey || !apiKeyInput.trim()}
              className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 disabled:opacity-40 text-white font-bold text-xs transition-colors shadow-md cursor-pointer flex items-center gap-1.5"
            >
              {savingKey ? <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Key className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>Save &amp; Activate LLM</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
