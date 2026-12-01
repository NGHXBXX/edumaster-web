import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';

interface LoginPageProps {
  onLoggedIn: (username: string) => void;
}

export function LoginPage({ onLoggedIn }: LoginPageProps) {
  const [username, setUsername] = useState('teacher');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api.login(username.trim(), password);
      onLoggedIn(result.username);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '登录失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="login__panel">
        <div className="eyebrow">EDUMASTER</div>
        <h1>教师智能备课工作台</h1>
        <p className="muted">登录后一键生成教学设计、试卷和随堂题。</p>
        <form onSubmit={handleSubmit}>
          <label>
            教师账号
            <input value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username" />
          </label>
          <label>
            密码
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <p className="error">{error}</p>
          <button className="button button--primary" type="submit" disabled={busy}>
            {busy ? '登录中……' : '登录工作台'}
          </button>
        </form>
        <small>演示账号：teacher / 123456</small>
      </section>
    </main>
  );
}
