# EduMaster Web（前端）

EduMaster 的前端，React 18 + Vite + TypeScript。与后端（Spring Boot 3 仓库 `EduMaster`）分离，通过 `/api` 交互。

## 功能

- 登录 / 退出
- 生成教学设计、试卷、随堂题（参数化表单）
- 结果就地编辑，导出 Markdown / HTML / PDF / Word / Excel
- 模型输出的 ```` ```svg ```` 代码块渲染为矢量图（安全过滤）
- 课堂模式：大屏展示 + 五色笔迹批注 + 撤销/清空/打印

## 开发

```bash
# 依赖
pnpm install

# 启动前端开发服务器（/api 代理到 http://127.0.0.1:8080）
pnpm dev

# 后端需单独启动（另一个仓库 EduMaster）
```

前端默认跑在 <http://localhost:5173>，登录账号 `teacher / 123456`（由后端校验）。

## 构建与测试

```bash
pnpm build      # 类型检查 + 产出 dist/
pnpm test       # vitest（jsdom）
pnpm typecheck  # 仅类型检查
```

`dist/` 可交给后端同源托管（复制到后端的静态资源目录），或由 Nginx 托管并把 `/api` 反代到后端。

## 目录

```
src/
  api.ts                  # fetch 封装（credentials: include，同源会话）
  types.ts                # 类型与常量
  lib/svg.ts              # svg 代码块解析 + 安全过滤
  components/
    LoginPage.tsx
    Workspace.tsx         # 表单 + 结果
    ResultPanel.tsx       # 编辑/导出/复制
    ClassroomMode.tsx     # 大屏批注
    RichText.tsx          # 文本 + SVG 图形渲染
  test/svg.test.ts        # 单元测试
```
