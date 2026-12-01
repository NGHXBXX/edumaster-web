import { describe, expect, it } from 'vitest';
import { sanitizeSvgMarkup, splitSvgBlocks } from '../lib/svg';
import { buildTitle, joinContent, TYPE_NAME } from '../types';

describe('splitSvgBlocks', () => {
  it('纯文本原样返回为单个文本段', () => {
    expect(splitSvgBlocks('你好\n世界')).toEqual([{ kind: 'text', text: '你好\n世界' }]);
  });

  it('识别 svg 代码块并切分文本', () => {
    const result = splitSvgBlocks('前\n```svg\n<svg></svg>\n```\n后');
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ kind: 'text', text: '前\n' });
    expect(result[1]).toEqual({ kind: 'svg', markup: '<svg></svg>' });
    expect(result[2]).toEqual({ kind: 'text', text: '\n后' });
  });
});

describe('sanitizeSvgMarkup', () => {
  it('移除 script / on* 事件 / javascript: 链接，保留正常图形', () => {
    const markup = sanitizeSvgMarkup(
      '<svg viewBox="0 0 10 10" onload="x()"><script>alert(1)</script>' +
        '<a href="javascript:alert(2)"><text>t</text></a><rect width="5" height="5"/></svg>',
    );
    expect(markup).not.toBeNull();
    expect(markup!).not.toContain('script');
    expect(markup!).not.toContain('onload');
    expect(markup!).not.toContain('javascript:');
    expect(markup!).toContain('<rect');
  });

  it('非 SVG 输入返回 null', () => {
    expect(sanitizeSvgMarkup('<div>x</div>')).toBeNull();
    expect(sanitizeSvgMarkup('这不是 svg')).toBeNull();
  });

  it('补齐 viewBox 并去掉固定宽高', () => {
    const markup = sanitizeSvgMarkup('<svg width="100" height="50"><circle r="5"/></svg>');
    expect(markup!).toContain('viewBox="0 0 640 400"');
    expect(markup!).not.toContain('width=');
    expect(markup!).not.toContain('height=');
  });
});

describe('类型与标题', () => {
  it('lesson 显示为「教学设计」', () => {
    expect(TYPE_NAME.lesson).toBe('教学设计');
  });

  it('joinContent 拼接题目与答案', () => {
    expect(joinContent('题', '答')).toBe('题\n\n答');
    expect(joinContent('题', '')).toBe('题');
  });

  it('buildTitle 生成标题', () => {
    expect(
      buildTitle({ subject: '数学', textbook: '人教版', grade: '八年级', topic: '一次函数', objective: '', type: 'questions' }),
    ).toBe('八年级数学-一次函数-随堂题');
  });
});
