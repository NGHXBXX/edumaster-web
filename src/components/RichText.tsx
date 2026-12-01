import { useMemo } from 'react';
import { sanitizeSvgMarkup, splitSvgBlocks } from '../lib/svg';

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * 渲染模型返回的 Markdown 文本：纯文本按原样保留（等宽换行排版），
 * ```svg 代码块渲染成内联矢量图（已做安全过滤）。
 */
export function RichText({ text, className = '' }: RichTextProps) {
  const segments = useMemo(() => splitSvgBlocks(text ?? ''), [text]);

  return (
    <div className={`rich-text ${className}`.trim()}>
      {segments.map((segment, index) =>
        segment.kind === 'text' ? (
          <span key={index}>{segment.text}</span>
        ) : (
          <SvgFigure key={index} source={segment.markup} />
        ),
      )}
    </div>
  );
}

function SvgFigure({ source }: { source: string }) {
  const markup = useMemo(() => sanitizeSvgMarkup(source), [source]);

  if (!markup) {
    return (
      <figure className="svg-figure svg-figure--broken">
        <pre>{source.trim()}</pre>
      </figure>
    );
  }
  // markup 已过滤 script / on* / javascript: 链接，可安全内联
  return <figure className="svg-figure" dangerouslySetInnerHTML={{ __html: markup }} />;
}
