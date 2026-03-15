import React, { useState, useRef, useEffect } from 'react';
import api from '../../api/client';
import { colors } from '../../theme';

const examplePrompts = [
  'Which region had the biggest drop last month?',
  "What's our average order value trend?",
  "Which accounts haven't ordered in 30 days?",
];

export default function AskAI() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(question) {
    const q = (question || input).trim();
    if (!q || loading) return;

    setMessages(prev => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/ask', { question: q });
      setMessages(prev => [...prev, { role: 'ai', text: res.data.answer }]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: 'ai', text: 'Sorry, something went wrong. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const isEmpty = messages.length === 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 420,
        background: colors.surface,
        borderRadius: 8,
        border: `1px solid ${colors.border}`,
        overflow: 'hidden',
      }}
    >
      {/* Messages area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px',
        }}
      >
        {isEmpty && !loading && (
          <div style={{ textAlign: 'center', paddingTop: 40 }}>
            <div
              style={{
                fontSize: 15,
                color: colors.textMuted,
                marginBottom: 20,
              }}
            >
              Ask anything about your sales data...
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              {examplePrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(prompt)}
                  style={{
                    background: colors.primaryLight,
                    color: colors.primary,
                    border: 'none',
                    borderRadius: 6,
                    padding: '8px 16px',
                    fontSize: 13,
                    cursor: 'pointer',
                    maxWidth: 360,
                    width: '100%',
                    textAlign: 'left',
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 12,
            }}
          >
            <div
              style={{
                maxWidth: '80%',
                padding: '10px 14px',
                borderRadius: 8,
                fontSize: 14,
                lineHeight: 1.5,
                background: msg.role === 'user' ? colors.primary : colors.background,
                color: msg.role === 'user' ? '#FFFFFF' : colors.text,
              }}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-start',
              marginBottom: 12,
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                fontSize: 14,
                background: colors.background,
                color: colors.textMuted,
              }}
            >
              Thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          padding: '12px 16px',
          borderTop: `1px solid ${colors.border}`,
          background: colors.background,
        }}
      >
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything about your sales data..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 6,
            border: `1px solid ${colors.border}`,
            fontSize: 14,
            outline: 'none',
            background: colors.surface,
            color: colors.text,
          }}
        />
        <button
          onClick={() => handleSend()}
          disabled={loading || !input.trim()}
          style={{
            padding: '10px 20px',
            borderRadius: 6,
            border: 'none',
            background: loading || !input.trim() ? colors.textDim : colors.primary,
            color: '#FFFFFF',
            fontSize: 14,
            fontWeight: 600,
            cursor: loading || !input.trim() ? 'default' : 'pointer',
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
