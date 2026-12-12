import { useChat } from '@tanstack/ai-react';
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
  zIndex: 50,
  overflow: 'hidden',
  transformOrigin: 'bottom right',
  transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s ease',
};

const headerStyle = {
  padding: '14px 16px',
  borderBottom: '1px solid rgba(255,255,255,0.08)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
};

const inputAreaStyle = {
  padding: '10px 12px',
  borderTop: '1px solid rgba(255,255,255,0.08)',
  display: 'flex',
  gap: '8px',
  alignItems: 'flex-end',
  flexShrink: 0,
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

const sendBtnStyle = {
  background: ORANGE,
  border: 'none',
  borderRadius: '8px',
  width: '34px',
  height: '34px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  flexShrink: 0,
  transition: 'opacity 0.15s ease',
};

export function ChatBot() {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const { messages, sendMessage, isLoading } = useChat({
    fetcher: ({ messages: msgs }, { signal }) =>
      chatWithBrief({ data: { messages: msgs.slice(-10) }, signal }),
  });

  // Auto-scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const handleSend = () => {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue('');
    sendMessage({ role: 'user', content: text });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const msgCount = messages.length;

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
        <div style={headerStyle}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color: ORANGE, fontWeight: 700, fontSize: '15px', fontFamily: 'inherit' }}>Brief</span>
              {msgCount > 0 && (
                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace' }}>
                  {msgCount} msg{msgCount !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', marginTop: '1px' }}>
              BriefReady Assistant
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', padding: '4px', borderRadius: '6px', display: 'flex' }}
            aria-label="Close chat"
          >
            <X size={16} />
          </button>
        </div>

        {/* Messages area */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {/* Static welcome */}
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.08)',
                color: '#f4f1ec',
                borderRadius: '10px',
                padding: '8px 12px',
                maxWidth: '80%',
                fontSize: '12px',
                fontFamily: 'monospace',
                lineHeight: '1.6',
              }}
            >
              {WELCOME}
            </div>
          </div>

          {/* Chat messages */}
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}
              >
                <div
                  style={{
                    background: isUser ? ORANGE : 'rgba(255,255,255,0.08)',
                    color: isUser ? '#fff' : '#f4f1ec',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    maxWidth: '80%',
                    fontSize: isUser ? '13px' : '12px',
                    fontFamily: isUser ? 'inherit' : 'monospace',
                    lineHeight: '1.6',
                    wordBreak: 'break-word',
                  }}
                >
                  {msg.parts?.map((part, i) =>
                    part.type === 'text' ? (
                      <span key={i}>{part.content}</span>
                    ) : null
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading dots */}
          {isLoading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  gap: '5px',
                  alignItems: 'center',
                }}
              >
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: ORANGE,
                      display: 'inline-block',
                      animation: `brief-bounce 1.1s ease-in-out ${i * 0.18}s infinite`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={inputAreaStyle}>
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Brief anything…"
            rows={1}
            style={inputStyle}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            style={{ ...sendBtnStyle, opacity: !inputValue.trim() || isLoading ? 0.45 : 1 }}
            aria-label="Send message"
          >
            <ArrowUp size={16} color="#fff" />
          </button>
        </div>
      </div>

      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          background: ORANGE,
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          boxShadow: '0 4px 20px rgba(255,120,10,0.4)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        aria-label={open ? 'Close Brief assistant' : 'Open Brief assistant'}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.08)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
      >
        {open ? <X size={22} color="#fff" /> : <MessageCircle size={22} color="#fff" />}
      </button>

      {/* Bounce animation keyframes */}
      <style>{`
        @keyframes brief-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.6; }
          40% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </>
  );
}
