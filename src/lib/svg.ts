/**
 * 解析模型输出里的 ```svg 代码块，并做安全过滤。
 *
 * 模型输出属于不可信内容（可能被提示词注入），渲染前必须：
 *  - 移除 script / foreignObject / iframe / object / embed / style / 动画标签
 *  - 移除 on* 事件属性、javascript: 与 data:text/html 链接
 *  - 去掉固定宽高，交由 CSS 自适应
 */

export type Segment = { kind: 'text'; text: string } | { kind: 'svg'; markup: string };

const SVG_BLOCK_PATTERN = /```svg[^\n]*\r?\n([\s\S]*?)```/gi;

export function splitSvgBlocks(content: string): Segment[] {
  const segments: Segment[] = [];
  const regex = new RegExp(SVG_BLOCK_PATTERN.source, 'gi');
  let lastIndex = 0;
  let match = regex.exec(content);

  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', text: content.slice(lastIndex, match.index) });
    }
    segments.push({ kind: 'svg', markup: match[1].trim() });
    lastIndex = match.index + match[0].length;
    match = regex.exec(content);
  }

  if (lastIndex < content.length) {
    segments.push({ kind: 'text', text: content.slice(lastIndex) });
  }
  return segments;
}

const FORBIDDEN_TAGS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'style',
  'animate',
  'animatetransform',
  'animatemotion',
  'set',
]);

const LINK_ATTRS = new Set(['href', 'xlink:href', 'src']);

function isDangerousLink(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized.startsWith('javascript:') || normalized.startsWith('data:text/html');
}

/** 返回过滤后的 SVG 标记；不是合法 SVG 时返回 null（调用方回退显示原文） */
export function sanitizeSvgMarkup(source: string): string | null {
  if (typeof DOMParser === 'undefined') return null;

  const doc = new DOMParser().parseFromString(source.trim(), 'image/svg+xml');
  if (doc.getElementsByTagName('parsererror').length > 0) return null;

  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') return null;

  Array.from(doc.getElementsByTagName('*')).forEach((node) => {
    if (FORBIDDEN_TAGS.has(node.tagName.toLowerCase())) {
      node.remove();
      return;
    }
    Array.from(node.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        node.removeAttribute(attr.name);
      } else if (LINK_ATTRS.has(name) && isDangerousLink(attr.value)) {
        node.removeAttribute(attr.name);
      }
    });
  });

  if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', '0 0 640 400');
  root.removeAttribute('width');
  root.removeAttribute('height');
  root.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  return new XMLSerializer().serializeToString(root);
}
