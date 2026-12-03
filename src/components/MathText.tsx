import katex from 'katex';
import { Fragment } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  kind: 'text' | 'inline' | 'display';
  value: string;
}

function splitMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  // Match $$...$$ first, then $...$ (non-greedy, single-line)
  const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', value: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('$$')) {
      segments.push({ kind: 'display', value: token.slice(2, -2) });
    } else {
      segments.push({ kind: 'inline', value: token.slice(1, -1) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', value: input.slice(lastIndex) });
  }
  return segments;
}

export function MathText({ text, className }: MathTextProps) {
  const segments = splitMathSegments(text);

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.kind === 'text') {
          return <Fragment key={i}>{seg.value}</Fragment>;
        }
        const html = katex.renderToString(seg.value, {
          displayMode: seg.kind === 'display',
          throwOnError: false,
          strict: false,
        });
        return (
          <span
            key={i}
            className={seg.kind === 'display' ? 'blk-math-display' : 'blk-math-inline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
