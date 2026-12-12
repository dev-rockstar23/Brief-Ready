import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { chatWithBrief } from '@/lib/chatbot-fn';

const WELCOME = "Hi! I'm Brief, your BriefReady assistant. Ask me anything about analyzing briefs, interpreting risk scores, or using the app!";
const ORANGE = '#ff780a';

const panelStyle = {
  position: 'fixed',
  bottom: '96px',
  right: '24px',
  width: '400px',
  height: '500px',
  background: 'rgba(10, 10, 15, 0.95)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.1)',
  boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
  borderRadius: '16px',
  display: 'flex',
  flexDirection: 'column',
  zIndex: 9000,
  overflow: 'hidden',
  transformOrigin: 'bottom right',
  transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s ease',
};

const inputStyle = {
  flex: 1,
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '10px',
  color: '#f4f1ec',
  fontSize: '13px',
  padding: '8px 12px',
  outline: 'none',
  resize: 'none',
  fontFamily: 'inherit',
  lineHeight: '1.5',
  maxHeight: '80px',
  overflowY: 'auto',
};

function Bubble({ role, content }) {
  const isUser = role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div style={{
        background: isUser ? ORANGE : 'rgba(255,255,255,0.08)',
        color: isUser ? '#fff' : '#f4f1ec',
        borderRadius: '10px',
        padding: '8px 12px',
        maxWidth: '82%',
        fontSize: isUser ? '13px' : '12.5px',
        fontFamily: isUser ? 'inherit' : 'monospace',
        lineHeight: '1.6',
        wordBreak: 'break-word',
        whiteSpace: 'pre-wrap',
      }}>
        {content}
      </div>
    </div>
  );
}

export function ChatBot() {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState([]); // { role, content }
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Focus on open
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  async function handleSend() {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue('');

    const userMsg = { role: 'user', content: text };
    const history = [...messages, userMsg];
    setMessages(history);
    setIsLoading(true);

    // Placeholder for streaming assistant reply
    const assistantIdx = history.length;
    setMessages([...history, { role: 'assistant', content: '' }]);

    try {
      abortRef.current = new AbortController();

      // Build the messages in the shape the server function expects
      const payload = history.map((m) => ({
        role: m.role,
        // Send as parts array so server can handle both formats
        parts: [{ type: 'text', content: m.content }],
        content: m.content,
      }));

      const response = await chatWithBrief({
        data: { messages: payload },
        signal: abortRef.current.signal,
      });

      // chatWithBrief returns a Response with an SSE stream
      if (!response || !response.body) {
        throw new Error('No response from server');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') break;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              accumulated += delta;
              setMessages((prev) => {
                const updated = [...prev];
                updated[assistantIdx] = { role: 'assistant', content: accumulated };
                return updated;
              });
            }
          } catch {
            // ignore parse errors on individual chunks
          }
        }
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIdx] = {
            role: 'assistant',
            content: 'Sorry, something went wrong. Please try again.',
          };
          return updated;
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <>
      {/* Chat panel */}
      <div
        style={{
          ...panelStyle,
          transform: open ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
        }}
        aria-hidden={!open}
      >
        {/* Header */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color: ORANGE, fontWeight: 700, fontSize: '15px' }}>Brief</span>
              {messages.length > 0 && (
                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace' }}>
                  {messages.length} msg{messages.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', marginTop: '1px' }}>BriefReady Assistant</div>
          </div>
          <button type="button" onClick={() => setOpen(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', padding: '4px', borderRadius: '6px', display: 'flex' }}
            aria-label="Close chat">
            <X size={16} />
          </button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Welcome */}
          <Bubble role="assistant" content={WELCOME} />

          {/* Chat history */}
          {messages.map((msg, i) => (
            <Bubble key={i} role={msg.role} content={msg.content} />
          ))}

          {/* Loading dots — only show when loading and last message is empty */}
          {isLoading && messages[messages.length - 1]?.content === '' && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '10px', padding: '10px 14px', display: 'flex', gap: '5px', alignItems: 'center' }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} style={{
                    width: '6px', height: '6px', borderRadius: '50%', background: ORANGE, display: 'inline-block',
                    animation: `brief-bounce 1.1s ease-in-out ${i * 0.18}s infinite`,
                  }} />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div style={{ padding: '10px 12px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: '8px', alignItems: 'flex-end', flexShrink: 0 }}>
          <textarea ref={inputRef} value={inputValue} onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown} placeholder="Ask Brief anything…" rows={1} style={inputStyle} />
          <button type="button" onClick={handleSend} disabled={!inputValue.trim() || isLoading}
            style={{
              background: ORANGE, border: 'none', borderRadius: '8px', width: '34px', height: '34px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              flexShrink: 0, opacity: !inputValue.trim() || isLoading ? 0.45 : 1, transition: 'opacity 0.15s ease',
            }}
            aria-label="Send">
            <ArrowUp size={16} color="#fff" />
          </button>
        </div>
      </div>

      {/* Floating toggle button */}
      <button type="button" onClick={() => setOpen((v) => !v)}
        style={{
          position: 'fixed', bottom: '24px', right: '24px', width: '52px', height: '52px',
          borderRadius: '50%', background: ORANGE, border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9001,
          boxShadow: '0 4px 20px rgba(255,120,10,0.4)', transition: 'transform 0.2s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.08)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
        aria-label={open ? 'Close Brief assistant' : 'Open Brief assistant'}>
        {open ? <X size={22} color="#fff" /> : <MessageCircle size={22} color="#fff" />}
      </button>

      <style>{`
        @keyframes brief-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.6; }
          40% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </>
  );
}
