import { useState } from 'react';
import { toast } from 'sonner';

const KEYWORDS = [
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
  'class', 'import', 'export', 'default', 'from', 'new', 'this', 'typeof',
  'async', 'await', 'try', 'catch', 'throw', 'true', 'false', 'null', 'undefined',
];

function tokenize(line) {
  const tokens = [];
  let remaining = line;
  while (remaining.length > 0) {
    // comment
    if (remaining.startsWith('//')) {
      tokens.push({ type: 'comment', value: remaining });
      break;
    }
    // string single
    const singleMatch = remaining.match(/^('(?:[^'\\]|\\.)*')/);
    if (singleMatch) {
      tokens.push({ type: 'string', value: singleMatch[1] });
      remaining = remaining.slice(singleMatch[1].length);
      continue;
    }
    // string double
    const doubleMatch = remaining.match(/^("(?:[^"\\]|\\.)*")/);
    if (doubleMatch) {
      tokens.push({ type: 'string', value: doubleMatch[1] });
      remaining = remaining.slice(doubleMatch[1].length);
      continue;
    }
    // template literal
    const tmplMatch = remaining.match(/^(`(?:[^`\\]|\\.)*`)/);
    if (tmplMatch) {
      tokens.push({ type: 'string', value: tmplMatch[1] });
      remaining = remaining.slice(tmplMatch[1].length);
      continue;
    }
    // number
    const numMatch = remaining.match(/^(\b\d+\.?\d*\b)/);
    if (numMatch) {
      tokens.push({ type: 'number', value: numMatch[1] });
      remaining = remaining.slice(numMatch[1].length);
      continue;
    }
    // keyword or function name or identifier
    const wordMatch = remaining.match(/^([a-zA-Z_$][\w$]*)/);
    if (wordMatch) {
      const word = wordMatch[1];
      const afterWord = remaining.slice(word.length);
      if (KEYWORDS.includes(word)) {
        tokens.push({ type: 'keyword', value: word });
      } else if (afterWord.trimStart().startsWith('(')) {
        tokens.push({ type: 'function', value: word });
      } else {
        tokens.push({ type: 'identifier', value: word });
      }
      remaining = afterWord;
      continue;
    }
    // operator / punctuation
    const opMatch = remaining.match(/^([=><!+\-*\/&|^~%?:;,.[\]{}()])/);
    if (opMatch) {
      tokens.push({ type: 'operator', value: opMatch[1] });
      remaining = remaining.slice(opMatch[1].length);
      continue;
    }
    // whitespace
    const wsMatch = remaining.match(/^(\s+)/);
    if (wsMatch) {
      tokens.push({ type: 'space', value: wsMatch[1] });
      remaining = remaining.slice(wsMatch[1].length);
      continue;
    }
    // fallback
    tokens.push({ type: 'other', value: remaining[0] });
    remaining = remaining.slice(1);
  }
  return tokens;
}

const TOKEN_COLORS = {
  keyword: '#7c8dff',
  string: '#7ec98a',
  number: '#ff9e64',
  comment: '#636d83',
  function: '#e0c97f',
  identifier: '#c5cdd9',
  operator: '#c5cdd9',
  space: undefined,
  other: '#c5cdd9',
};

function HighlightedLine({ line }) {
  const tokens = tokenize(line);
  return (
    <span>
      {tokens.map((tok, i) => (
        tok.type === 'comment'
          ? <em key={i} style={{color: TOKEN_COLORS.comment, fontStyle: 'italic'}}>{tok.value}</em>
          : <span key={i} style={tok.type !== 'space' ? { color: TOKEN_COLORS[tok.type] } : undefined}>{tok.value}</span>
      ))}
    </span>
  );
}

export default function CodeCopyBlock({ code = '', language = 'js', filename = 'copy.js' }) {
  const [hoveredLine, setHoveredLine] = useState(null);
  const lines = code.split('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      toast.success('Copied!', { duration: 1800 });
    }).catch(() => {
      toast.error('Copy failed');
    });
  };

  const dotColor = {
    js: '#f7c74e',
    jsx: '#61dafb',
    ts: '#3178c6',
    tsx: '#3178c6',
    css: '#e44d85',
    html: '#e34c26',
    json: '#8bc34a',
    sh: '#27c93f',
    bash: '#27c93f',
  }[language] || '#8bc34a';

  return (
    <div style={{background: '#1a1b26',
      borderRadius: '10px',
      overflow: 'hidden',
      fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
      fontSize: '13px',
      lineHeight: '1.6',
      border: '1px solid rgba(255,255,255,0.07)',}}>
      {/* Title bar */}
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 12px', background: '#16171f',
        borderBottom: '1px solid rgba(255,255,255,0.06)',}}>
        <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          {/* macOS traffic lights */}
          <div style={{display: 'flex', gap: '6px'}}>
            <span style={{width: 12, height: 12, borderRadius: '50%', background: '#ff5f56', display: 'inline-block'}} />
            <span style={{width: 12, height: 12, borderRadius: '50%', background: '#ffbd2e', display: 'inline-block'}} />
            <span style={{width: 12, height: 12, borderRadius: '50%', background: '#27c93f', display: 'inline-block'}} />
          </div>
          {/* filename */}
          <span style={{display: 'flex', alignItems: 'center', gap: '5px', color: '#8b92a5', fontSize: '12px'}}>
            <span style={{width: 8, height: 8, borderRadius: '50%', background: dotColor, display: 'inline-block'}} />
            {filename}
          </span>
        </div>
        {/* Copy button */}
        <button
          type="button"
          onClick={handleCopy}
          style={{background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '5px',
            color: '#8b92a5',
            cursor: 'pointer',
            fontSize: '11px',
            padding: '3px 10px',
            transition: 'background 0.15s',}}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.11)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
        >
          Copy
        </button>
      </div>
      {/* Code area */}
      <div style={{overflowX: 'auto', padding: '12px 0'}}>
        <table style={{borderCollapse: 'collapse', width: '100%', minWidth: 'max-content'}}>
          <tbody>
            {lines.map((line, idx) => (
              <tr
                key={idx}
                onMouseEnter={() => setHoveredLine(idx)}
                onMouseLeave={() => setHoveredLine(null)}
                style={{background: hoveredLine === idx ? 'rgba(255,255,255,0.04)' : 'transparent',
                  borderLeft: hoveredLine === idx ? '2px solid #ff6b35' : '2px solid transparent',
                  transition: 'background 0.1s',}}
              >
                <td style={{userSelect: 'none', textAlign: 'right',
                  paddingRight: '16px', paddingLeft: '16px',
                  color: '#3d4455', fontSize: '12px', minWidth: '40px',}}>{idx + 1}</td>
                <td style={{paddingRight: '24px', whiteSpace: 'pre'}}>
                  <HighlightedLine line={line} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
