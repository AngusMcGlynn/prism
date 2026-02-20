import { useState, useEffect, useRef } from 'react';
import { CHAT_PLACEHOLDERS, MOCK_RESPONSES } from '../data/mockData';
import type { ChatMessage, MockResponse } from '../types';

interface ChatBarProps {
  onHighlight: (ids: number[]) => void;
}

export function ChatBar({ onHighlight }: ChatBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [placeholderFade, setPlaceholderFade] = useState(true);
  const [agentStatus, setAgentStatus] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Cycle placeholders
  useEffect(() => {
    const iv = setInterval(() => {
      setPlaceholderFade(false);
      setTimeout(() => {
        setPlaceholderIdx(i => (i + 1) % CHAT_PLACEHOLDERS.length);
        setPlaceholderFade(true);
      }, 500);
    }, 4000);
    return () => clearInterval(iv);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && !expanded && (document.activeElement as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        setExpanded(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setExpanded(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape' && expanded) {
        setExpanded(false);
        onHighlight([]);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [expanded, onHighlight]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const findResponse = (text: string): MockResponse => {
    const lower = text.toLowerCase();
    for (const r of MOCK_RESPONSES) {
      if (r.keywords.some(k => lower.includes(k))) return r;
    }
    return {
      keywords: [],
      text: "I can help you analyze your project portfolio. Try asking about **project health**, **budget status**, **revenue breakdown**, **team utilization**, or **portfolio overview**.",
      highlights: [],
    };
  };

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setTyping(true);
    setAgentStatus('Analyzing portfolio data\u2026');
    const response = findResponse(userMsg);
    setTimeout(() => setAgentStatus('Cross-referencing project metrics\u2026'), 700);
    setTimeout(() => {
      setTyping(false);
      setAgentStatus(null);
      setMessages(prev => [...prev, { role: 'ai', text: response.text }]);
      onHighlight(response.highlights || []);
    }, 1800);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleFocus = () => { if (!expanded) setExpanded(true); };

  const formatMsg = (text: string) => text.split(/\*\*(.*?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? <span key={i} style={{ fontWeight: 600, color: '#2D2D2D' }}>{part}</span> : part
  );

  return (
    <div style={{
      position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)',
      zIndex: 15, width: 'min(680px, calc(100% - 48px))',
      display: 'flex', flexDirection: 'column', alignItems: 'stretch',
    }}>
      {agentStatus && (
        <div style={{
          alignSelf: 'center', marginBottom: 8, padding: '5px 14px',
          borderRadius: 20, fontSize: 11, color: '#7C6BD5', fontWeight: 500,
          background: 'rgba(124,107,213,0.08)', backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', gap: 8,
          animation: 'fadeUp 0.3s ease',
        }}>
          <div style={{ display: 'flex', gap: 3 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 4, height: 4, borderRadius: '50%', background: '#7C6BD5',
                animation: `typing-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
          {agentStatus}
        </div>
      )}
      <div className="glass" style={{
        borderRadius: expanded ? 20 : 28,
        overflow: 'hidden',
        transition: 'border-radius 0.35s ease, box-shadow 0.35s ease',
        boxShadow: expanded
          ? '0 8px 40px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)'
          : '0 4px 24px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)',
      }}>
        {expanded && messages.length > 0 && (
          <div style={{
            maxHeight: 360, overflowY: 'auto', padding: '16px 20px 8px',
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            {messages.map((m, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
                animation: 'fadeUp 0.3s ease',
              }}>
                <div style={{
                  maxWidth: '85%', padding: '10px 14px', borderRadius: 14,
                  fontSize: 13, lineHeight: 1.55,
                  ...(m.role === 'user' ? {
                    background: 'linear-gradient(135deg, #9b87f5, #7C6BD5)',
                    color: 'white', borderBottomRightRadius: 4,
                  } : {
                    background: 'rgba(255,255,255,0.9)',
                    color: '#555', borderBottomLeftRadius: 4,
                    border: '1px solid rgba(0,0,0,0.04)',
                  }),
                }}>
                  {m.role === 'ai' ? formatMsg(m.text) : m.text}
                </div>
              </div>
            ))}
            {typing && (
              <div style={{ display: 'flex', justifyContent: 'flex-start', animation: 'fadeUp 0.3s ease' }}>
                <div style={{
                  padding: '12px 18px', borderRadius: 14, borderBottomLeftRadius: 4,
                  background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.04)',
                  display: 'flex', gap: 4, alignItems: 'center',
                }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 6, height: 6, borderRadius: '50%', background: '#bbb',
                      animation: `typing-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
                    }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: expanded ? '12px 16px' : '10px 16px',
          borderTop: expanded && messages.length > 0 ? '1px solid rgba(0,0,0,0.04)' : 'none',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, opacity: 0.35 }}>
            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="#7C6BD5" />
          </svg>
          <div style={{ flex: 1, position: 'relative' }}>
            <input ref={inputRef} type="text" value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown} onFocus={handleFocus}
              style={{
                width: '100%', border: 'none', outline: 'none', background: 'transparent',
                fontSize: 14, color: '#2D2D2D', fontFamily: 'Inter, sans-serif', padding: '4px 0',
              }}
              placeholder=""
            />
            {!input && (
              <div style={{
                position: 'absolute', top: '50%', left: 0, transform: 'translateY(-50%)',
                fontSize: 14, color: '#bbb', pointerEvents: 'none',
                opacity: placeholderFade ? 0.7 : 0, transition: 'opacity 0.5s ease',
              }}>
                {CHAT_PLACEHOLDERS[placeholderIdx]}
              </div>
            )}
          </div>
          {!expanded && !input && (
            <kbd style={{
              padding: '2px 6px', borderRadius: 4, fontSize: 10, fontFamily: 'Inter, sans-serif',
              background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.06)', color: '#ccc',
            }}>/</kbd>
          )}
          {expanded && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button onClick={handleSend} style={{
                background: input.trim() ? 'linear-gradient(135deg, #9b87f5, #7C6BD5)' : 'rgba(0,0,0,0.04)',
                border: 'none', borderRadius: 10, width: 32, height: 32,
                cursor: input.trim() ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s ease',
              }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                     stroke={input.trim() ? 'white' : '#ccc'} strokeWidth="2" strokeLinecap="round">
                  <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
              <button onClick={() => { setExpanded(false); onHighlight([]); }} style={{
                background: 'rgba(0,0,0,0.04)', border: 'none', borderRadius: 8,
                width: 28, height: 28, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 0.2s',
              }} onMouseOver={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,0.08)'}
                 onMouseOut={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,0.04)'}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round">
                  <polyline points="4 10 12 18 20 10" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
