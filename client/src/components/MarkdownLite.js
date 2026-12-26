import React from 'react';

/** Render the small markdown subset FinBot uses: **bold**, `code`, bullets, numbers, headings. */
function renderInline(text, keyPrefix, strongClass) {
  const parts = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b${index}`} className={`font-semibold ${strongClass}`}>
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      parts.push(
        <code
          key={`${keyPrefix}-c${index}`}
          className="rounded bg-slate-100 px-1 py-0.5 text-[0.85em] text-slate-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
    index += 1;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

export default function MarkdownLite({ content, className = '', strongClass = 'text-slate-900' }) {
  const lines = String(content || '').split('\n');
  const blocks = [];
  let list = null;

  const flushList = () => {
    if (list) {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="my-1.5 space-y-1">
          {list}
        </ul>,
      );
      list = null;
    }
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      return;
    }

    const bullet = line.match(/^[•\-*]\s+(.*)$/);
    if (bullet) {
      if (!list) list = [];
      list.push(
        <li key={index} className="flex gap-2">
          <span
            className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500"
            aria-hidden="true"
          />
          <span>{renderInline(bullet[1], index, strongClass)}</span>
        </li>,
      );
      return;
    }

    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (numbered) {
      if (!list) list = [];
      list.push(
        <li key={index} className="flex gap-2">
          <span className="font-semibold text-blue-600">{numbered[1]}.</span>
          <span>{renderInline(numbered[2], index, strongClass)}</span>
        </li>,
      );
      return;
    }

    flushList();

    const heading = line.match(/^#{1,4}\s+(.*)$/);
    if (heading) {
      blocks.push(
        <h4 key={index} className={`mt-2 font-semibold first:mt-0 ${strongClass}`}>
          {renderInline(heading[1], index, strongClass)}
        </h4>,
      );
      return;
    }

    blocks.push(
      <p key={index} className="my-1 first:mt-0 last:mb-0">
        {renderInline(line, index, strongClass)}
      </p>,
    );
  });

  flushList();
  return <div className={className}>{blocks}</div>;
}
