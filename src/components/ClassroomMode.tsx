import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { GeneratedMaterial } from '../types';
import { RichText } from './RichText';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  width: number;
  eraser: boolean;
  points: Point[];
}

type Tool = 'pen' | 'eraser' | 'move';
type Edition = 'student' | 'teacher';

const COLORS = [
  { value: '#111827', label: '黑色' },
  { value: '#dc2626', label: '红色' },
  { value: '#2563eb', label: '蓝色' },
  { value: '#16a34a', label: '绿色' },
  { value: '#f59e0b', label: '黄色' },
];

const WIDTHS = [
  { value: 2, label: '细' },
  { value: 4, label: '中' },
  { value: 8, label: '粗' },
];

interface ClassroomModeProps {
  material: GeneratedMaterial;
  onClose: () => void;
}

/** 课堂模式：大屏展示 + 多彩笔迹批注（默认学生版，不投答案） */
export function ClassroomMode({ material, onClose }: ClassroomModeProps) {
  const [edition, setEdition] = useState<Edition>('student');
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState(COLORS[0].value);
  const [width, setWidth] = useState(4);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const redoRef = useRef<Stroke[]>([]);
  const currentRef = useRef<Stroke | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  // 题目始终展示；答案默认收起，可按需展示（题目与答案分离）
  const content = material.questions;
  const title = `${material.title}-${edition === 'teacher' ? '含答案' : '学生版（无答案）'}`;

  const drawStroke = useCallback((stroke: Stroke) => {
    const ctx = ctxRef.current;
    if (!ctx || stroke.points.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = stroke.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    stroke.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    if (stroke.points.length === 1) {
      const point = stroke.points[0];
      ctx.lineTo(point.x + 0.1, point.y + 0.1);
    }
    ctx.stroke();
    ctx.restore();
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current.forEach(drawStroke);
  }, [drawStroke]);

  const resize = useCallback(() => {
    const sheet = sheetRef.current;
    const canvas = canvasRef.current;
    if (!sheet || !canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const widthPx = Math.max(sheet.clientWidth, 320);
    const heightPx = Math.max(sheet.scrollHeight, 480);
    canvas.style.width = `${widthPx}px`;
    canvas.style.height = `${heightPx}px`;
    canvas.width = Math.round(widthPx * dpr);
    canvas.height = Math.round(heightPx * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxRef.current = ctx;
    redraw();
  }, [redraw]);

  // 内容/版本变化后清空旧批注（坐标已错位）并重算画布
  useLayoutEffect(() => {
    strokesRef.current = [];
    redoRef.current = [];
    currentRef.current = null;
    setCanUndo(false);
    setCanRedo(false);
    resize();
  }, [material, edition, resize]);

  // 字体加载完成、窗口缩放时重算画布尺寸
  useEffect(() => {
    document.fonts?.ready.then(() => resize()).catch(() => undefined);
  }, [resize]);

  useEffect(() => {
    const handler = () => resize();
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [resize]);

  // 锁定页面滚动（课堂模式是 fixed 全屏，但避免背后的页面跟着滚）
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const undo = useCallback(() => {
    const stroke = strokesRef.current.pop();
    if (!stroke) return;
    redoRef.current.push(stroke);
    redraw();
    setCanUndo(strokesRef.current.length > 0);
    setCanRedo(true);
  }, [redraw]);

  const redo = useCallback(() => {
    const stroke = redoRef.current.pop();
    if (!stroke) return;
    strokesRef.current.push(stroke);
    redraw();
    setCanUndo(true);
    setCanRedo(redoRef.current.length > 0);
  }, [redraw]);

  // Esc 退出；Ctrl/Cmd+Z 撤销；Ctrl/Cmd+Shift+Z 或 Ctrl/Cmd+Y 重做
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, undo, redo]);

  const pointFrom = (event: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    const rect = canvas!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (tool === 'move') return;
    event.preventDefault();
    canvasRef.current?.setPointerCapture(event.pointerId);
    const eraser = tool === 'eraser';
    // 粗细选择同时作用于画笔和橡皮
    const stroke: Stroke = {
      color,
      width,
      eraser,
      points: [pointFrom(event)],
    };
    currentRef.current = stroke;
    strokesRef.current.push(stroke);
    redoRef.current = []; // 新笔画会清空可重做的历史
    setCanUndo(true);
    setCanRedo(false);
    drawStroke(stroke);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const stroke = currentRef.current;
    if (!stroke) return;
    event.preventDefault();
    const point = pointFrom(event);
    const last = stroke.points[stroke.points.length - 1];
    if (Math.abs(point.x - last.x) < 1.2 && Math.abs(point.y - last.y) < 1.2) return;
    stroke.points.push(point);
    drawStroke(stroke);
  }

  function handlePointerUp() {
    currentRef.current = null;
  }

  function handleClear() {
    if (strokesRef.current.length === 0 && redoRef.current.length === 0) return;
    if (!window.confirm('清空所有批注？')) return;
    strokesRef.current = [];
    redoRef.current = [];
    redraw();
    setCanUndo(false);
    setCanRedo(false);
  }

  function toggleTool(target: Tool) {
    setTool(target);
  }

  function pickColor(value: string) {
    setColor(value);
    setTool('pen');
  }

  return (
    <div className="classroom" role="dialog" aria-label="课堂模式">
      <div className="classroom__bar">
        <div className="classroom__tools">
          <span className="classroom__label">笔迹</span>
          {COLORS.map((item) => (
            <button
              key={item.value}
              type="button"
              title={item.label}
              aria-label={item.label}
              className={`swatch${color === item.value && tool !== 'eraser' ? ' is-active' : ''}`}
              style={{ background: item.value }}
              onClick={() => pickColor(item.value)}
            />
          ))}
          <span className="classroom__divider" />
          <span className="classroom__label">粗细</span>
          {WIDTHS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`tool-button${width === item.value ? ' is-active' : ''}`}
              onClick={() => setWidth(item.value)}
            >
              {item.label}
            </button>
          ))}
          <span className="classroom__divider" />
          <button
            type="button"
            className={`tool-button${tool === 'pen' ? ' is-active' : ''}`}
            onClick={() => toggleTool('pen')}
          >
            ✏️ 批注
          </button>
          <button
            type="button"
            className={`tool-button${tool === 'move' ? ' is-active' : ''}`}
            onClick={() => toggleTool('move')}
          >
            ✋ 翻页
          </button>
          <button
            type="button"
            className={`tool-button${tool === 'eraser' ? ' is-active' : ''}`}
            onClick={() => toggleTool('eraser')}
          >
            🧽 橡皮
          </button>
          <span className="classroom__divider" />
          <button
            type="button"
            className="tool-button"
            onClick={() => setEdition(edition === 'teacher' ? 'student' : 'teacher')}
          >
            {edition === 'teacher' ? '答案：显示中（点击隐藏）' : '答案：已隐藏（点击显示）'}
          </button>
          <button type="button" className="tool-button" disabled={!canUndo} onClick={undo}>
            撤销
          </button>
          <button type="button" className="tool-button" disabled={!canRedo} onClick={redo}>
            重做
          </button>
          <button type="button" className="tool-button" onClick={handleClear}>
            清空批注
          </button>
          <button
            type="button"
            className="tool-button tool-button--primary"
            onClick={() => window.print()}
          >
            保存 / 打印
          </button>
        </div>
        <button type="button" className="tool-button tool-button--danger" onClick={onClose}>
          退出课堂模式 (Esc)
        </button>
      </div>
      <div className="classroom__stage">
        <div className="classroom__sheet" ref={sheetRef}>
          <div className="classroom__meta">{title}</div>
          <RichText text={content} className="classroom__content" />
          {edition === 'teacher' && material.answers.trim() !== '' && (
            <div className="classroom__answers">
              <RichText text={material.answers} className="classroom__content" />
            </div>
          )}
          <canvas
            ref={canvasRef}
            className={`classroom__canvas${tool === 'move' ? ' is-move' : ''}${tool === 'eraser' ? ' is-eraser' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>
      </div>
    </div>
  );
}
