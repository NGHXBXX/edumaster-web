import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { sanitizeSvgMarkup } from '../lib/svg';

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * 用真正的 Markdown 渲染（标题/表格/列表/加粗/分隔线一体成型），
 * 让生成内容连贯成文，而不是被切成一段段；
 * 模型输出的 ```svg 代码块渲染成行内矢量图（已做安全过滤）。
 */
export function RichText({ text, className = '' }: RichTextProps) {
  const source = useMemo(() => text ?? '', [text]);

  return (
    <div className={`rich-text ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className: codeClassName, children, ...props }) {
            const language = /language-(\w+)/.exec(codeClassName || '')?.[1]?.toLowerCase();
            if (language === 'svg') {
              const markup = sanitizeSvgMarkup(String(children).replace(/\n$/, ''));
              if (markup) {
                return <figure className="svg-figure" dangerouslySetInnerHTML={{ __html: markup }} />;
              }
              return (
                <figure className="svg-figure svg-figure--broken">
                  <pre>{String(children)}</pre>
                </figure>
              );
            }
            return (
              <code className={codeClassName} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
