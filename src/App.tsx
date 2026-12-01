import { useEffect, useState } from 'react';
import { api } from './api';
import { LoginPage } from './components/LoginPage';
import { Workspace } from './components/Workspace';

export default function App() {
  // undefined = 正在探测登录态；null = 未登录；string = 已登录用户名
  const [username, setUsername] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then((result) => {
        if (!cancelled) setUsername(result.username);
      })
      .catch(() => {
        if (!cancelled) setUsername(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // 忽略：即使后端失败也回到登录页
    }
    setUsername(null);
  }

  if (username === undefined) {
    return <div className="boot">正在加载……</div>;
  }

  if (username === null) {
    return <LoginPage onLoggedIn={setUsername} />;
  }

  return <Workspace username={username} onLogout={handleLogout} />;
}
