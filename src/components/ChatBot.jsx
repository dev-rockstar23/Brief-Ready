import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const WELCOME = "Hi! I'm Brief, your BriefReady assistant. Ask me anything about analyzing briefs, interpreting risk scores, or using the app!";
const ORANGE = '#ff780a';

/* ── Gradient text helper ─────────────────────────────────────────────────── */
function GradientText({ children, style = {} }) {
  return (
    <span style={{
      background: 'linear-gradient(90deg, #ff780a 0%, #ffffff 50%, #ff780a 100%)',
      backgroundSize: '200% auto',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
      animation: 'chat-sweep 2.5s linear infinite',
      ...style,
    }}>
      {children}
    </span>
  );
}

/* ── Message bubble ───────────────────────────────────────────────────────── */
function Bubble({ role, content }) {
  const isUser = role === 'user';
  if (isUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        {/* User: Specular-style orange button look */}
        <div style={{
          background: 'linear-gradient(135deg, #ff780a 0%, #d94d1a 100%)',
          color: '#fff',
          borderRadius: '20px',
          padding: '9px 16px',
          maxWidth: '80%',
          fontSize: '13px',
          lineHeight: '1.6',
          wordBreak: 'break-word',
          boxShadow: '0 4px 16px rgba(255,120,10,0.35)',
          border: '1px solid rgba(255,255,255,0.15)',
        }}>
          {content}
        </div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
      {/* AI: glass card with B&W + orange gradient text */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(30,30,35,0.95) 0%, rgba(20,20,25,0.95) 100%)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '14px',
        padding: '10px 14px',
        maxWidth: '84%',
        fontSize: '12.5px',
        lineHeight: '1.7',
        wordBreak: 'break-word',
        whiteSpace: 'pre-wrap',
        boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Subtle B&W gradient shimmer on AI message background */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 'inherit',
          background: 'linear-gradient(105deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0) 50%, rgba(255,255,255,0.03) 100%)',
          pointerEvents: 'none',
        }} />
        {/* Orange + white gradient text for AI responses */}
        <span style={{
          background: 'linear-gradient(90deg, #f4f1ec 0%, #f4f1ec 30%, #ff780a 50%, #f4f1ec 70%, #f4f1ec 100%)',
          backgroundSize: '300% auto',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          animation: 'chat-sweep 4s linear infinite',
          position: 'relative',
        }}>
          {content}
        </span>
      </div>
    </div>
  );
}

export function ChatBot() {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 80);
  }, [open]);

  async function handleSend() {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue('');

    const userMsg = { role: 'user', content: text };
    const history = [...messages, userMsg];
    setMessages(history);
    setIsLoading(true);

    const assistantIdx = history.length;
    setMessages([...history, { role: 'assistant', content: '' }]);

    try {
      abortRef.current = new AbortController();

      const response = await fetch('/api/chatapi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: abortRef.current.signal,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || 'Request failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const lines = decoder.decode(value, { stream: true }).split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') break;
          try {
            const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
            if (delta) {
              accumulated += delta;
              setMessages((prev) => {
                const updated = [...prev];
                updated[assistantIdx] = { role: 'assistant', content: accumulated };
                return updated;
              });
            }
          } catch { /* skip malformed chunks */ }
        }
      }

      if (!accumulated) throw new Error('No response received');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIdx] = {
            role: 'assistant',
            content: err.message?.includes('OPENAI_API_KEY')
              ? err.message
              : 'Sorry, I could not reach the AI. Please check that OPENAI_API_KEY is configured.',
          };
          return updated;
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  return (
    <>
      <style>{`
        @keyframes chat-sweep {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        @keyframes brief-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
          40%            { transform: translateY(-6px); opacity: 1; }
        }
        @keyframes chat-panel-in {
          0%   { opacity: 0; transform: translateY(24px) scale(0.92) rotate(-1deg); }
          60%  { opacity: 1; transform: translateY(-4px) scale(1.01) rotate(0.3deg); }
          100% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
        }
        @keyframes chat-panel-out {
          0%   { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
          100% { opacity: 0; transform: translateY(20px) scale(0.93) rotate(1.5deg); }
        }
        @keyframes chat-btn-pulse {
          0%, 100% { box-shadow: 0 4px 20px rgba(255,120,10,0.4); }
          50%       { box-shadow: 0 4px 32px rgba(255,120,10,0.7); }
        }
        .chat-panel-open  { animation: chat-panel-in  0.38s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .chat-panel-close { animation: chat-panel-out 0.22s ease-in forwards; }
        .chat-send-btn:hover:not(:disabled) { opacity: 0.85 !important; transform: scale(1.06); }
        .chat-send-btn { transition: opacity 0.15s, transform 0.15s; }
      `}</style>

      {/* Chat panel */}
      <div
        className={open ? 'chat-panel-open' : 'chat-panel-close'}
        style={{
          position: 'fixed',
          bottom: '90px',
          right: '24px',
          width: '400px',
          height: '520px',
          background: 'rgba(8, 8, 12, 0.97)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.09)',
          boxShadow: '0 30px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,120,10,0.08)',
          borderRadius: '18px',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 9000,
          overflow: 'hidden',
          pointerEvents: open ? 'auto' : 'none',
        }}
        aria-hidden={!open}
      >
        {/* Header — B&W + orange gradient */}
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          background: 'linear-gradient(90deg, rgba(255,120,10,0.06) 0%, rgba(0,0,0,0) 100%)',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <GradientText style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '-0.01em' }}>
                Brief
              </GradientText>
              {messages.length > 0 && (
                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
                  {messages.length} msg{messages.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginTop: '2px', letterSpacing: '0.03em' }}>
              BriefReady Assistant
            </div>
          </div>
          {/* X button — rotates on close */}
          <button type="button" onClick={() => setOpen(false)}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.6)',
              padding: '5px',
              borderRadius: '8px',
              display: 'flex',
              transition: 'background 0.15s, color 0.15s, transform 0.3s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,80,80,0.15)'; e.currentTarget.style.color = '#ff6060'; e.currentTarget.style.transform = 'rotate(90deg)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(255,255,255,0.6)'; e.currentTarget.style.transform = 'rotate(0deg)'; }}
            aria-label="Close chat">
            <X size={15} />
          </button>
        </div>

        {/* Messages area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Welcome */}
          <Bubble role="assistant" content={WELCOME} />

          {messages.map((msg, i) => (
            <Bubble key={i} role={msg.role} content={msg.content} />
          ))}

          {isLoading && messages[messages.length - 1]?.content === '' && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: '12px', padding: '11px 16px', display: 'flex', gap: '5px', alignItems: 'center' }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} style={{
                    width: '7px', height: '7px', borderRadius: '50%',
                    background: `linear-gradient(135deg, ${ORANGE}, #fff)`,
                    display: 'inline-block',
                    animation: `brief-bounce 1.1s ease-in-out ${i * 0.2}s infinite`,
                  }} />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={{
          padding: '10px 12px',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-end',
          flexShrink: 0,
          background: 'rgba(255,255,255,0.02)',
        }}>
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Brief anything…"
            rows={1}
            style={{
              flex: 1,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '11px',
              color: '#f4f1ec',
              fontSize: '13px',
              padding: '9px 13px',
              outline: 'none',
              resize: 'none',
              fontFamily: 'inherit',
              lineHeight: '1.5',
              maxHeight: '80px',
              overflowY: 'auto',
            }}
            onFocus={(e) => { e.target.style.borderColor = 'rgba(255,120,10,0.5)'; }}
            onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; }}
          />
          {/* Send button — SpecularButton style */}
          <button
            type="button"
            className="chat-send-btn"
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            style={{
              background: 'linear-gradient(135deg, #ff780a 0%, #d94d1a 100%)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '11px',
              width: '38px',
              height: '38px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: !inputValue.trim() || isLoading ? 'not-allowed' : 'pointer',
              flexShrink: 0,
              opacity: !inputValue.trim() || isLoading ? 0.4 : 1,
              boxShadow: '0 2px 12px rgba(255,120,10,0.3)',
            }}
            aria-label="Send">
            <ArrowUp size={16} color="#fff" />
          </button>
        </div>
      </div>

      {/* Floating toggle — pulsing orange */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '54px',
          height: '54px',
          borderRadius: '50%',
          background: open
            ? 'linear-gradient(135deg, #333 0%, #111 100%)'
            : 'linear-gradient(135deg, #ff780a 0%, #d94d1a 100%)',
          border: '1px solid rgba(255,255,255,0.15)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9001,
          boxShadow: open
            ? '0 4px 16px rgba(0,0,0,0.4)'
            : '0 4px 20px rgba(255,120,10,0.45)',
          transition: 'background 0.3s ease, box-shadow 0.3s ease, transform 0.2s ease',
          animation: open ? 'none' : 'chat-btn-pulse 2.5s ease-in-out infinite',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.1)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
        aria-label={open ? 'Close Brief assistant' : 'Open Brief assistant'}
      >
        <div style={{ transition: 'transform 0.3s ease', transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }}>
          {open ? <X size={22} color="#fff" /> : <MessageCircle size={22} color="#fff" />}
        </div>
      </button>
    </>
  );
}
