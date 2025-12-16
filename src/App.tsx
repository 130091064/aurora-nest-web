import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API_SERVERLESS_URL = import.meta.env.VITE_API_SERVERLESS_URL || '';
const API_SERVER_URL = import.meta.env.VITE_API_SERVER_URL || '';

type ApiSource = 'serverless' | 'server';

type Item = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
};

type GithubMe = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  email: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
};

export default function App() {
  // API 源
  const [apiSource, setApiSource] = useState<ApiSource>('serverless');
  const [switchingSource, setSwitchingSource] = useState(false);

  // Items 表单
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);

  // GitHub
  const [token, setToken] = useState("");
  const [me, setMe] = useState<GithubMe | null>(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);

  const canSubmit = useMemo(() => title.trim() && content.trim(), [title, content]);
  const hasLoadedItems = useRef(false);

  // 根据源获取 API URL
  const getApiUrl = (source: ApiSource) => {
    return source === 'serverless' ? API_SERVERLESS_URL : API_SERVER_URL;
  };

  async function toggleApiSource() {
    setSwitchingSource(true);
    const newSource: ApiSource = apiSource === 'serverless' ? 'server' : 'serverless';
    setApiSource(newSource);
    // 如果 token 存在，则重新获取 GitHub 信息
    if (token.trim()) {
      await fetchGithubMe(newSource);
    }
    setSwitchingSource(false);
  }

  async function loadItems() {
    setItemsLoading(true);
    setItemsError(null);
    try {
      const res = await fetch(`${API_SERVERLESS_URL}/api/items`);
      if (!res.ok) throw new Error(`GET /api/items failed: ${res.status}`);
      const data = (await res.json()) as Item[];
      setItems(data);
    } catch (e: any) {
      setItemsError(e?.message ?? String(e));
    } finally {
      setItemsLoading(false);
    }
  }

  useEffect(() => {
    if (!hasLoadedItems.current) {
      hasLoadedItems.current = true;
      loadItems();
    }
  }, []);

  async function createItem() {
    setItemsError(null);
    try {
      const res = await fetch(`${API_SERVERLESS_URL}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`POST /api/items failed: ${res.status} ${text}`);
      }
      setTitle("");
      setContent("");
      await loadItems();
    } catch (e: any) {
      setItemsError(e?.message ?? String(e));
    }
  }

  async function deleteItem(id: string) {
    setItemsError(null);
    try {
      const res = await fetch(`${API_SERVERLESS_URL}/api/items/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`DELETE /api/items/${id} failed: ${res.status} ${text}`);
      }
      await loadItems();
    } catch (e: any) {
      setItemsError(e?.message ?? String(e));
    }
  }

  async function fetchGithubMe(source?: ApiSource) {
    setGithubLoading(true);
    setGithubError(null);
    setMe(null);

    try {
      const t = token.trim();
      if (!t) throw new Error("Please input GitHub token");

      const baseUrl = source ? getApiUrl(source) : getApiUrl(apiSource);
      const res = await fetch(`${baseUrl}/api/github/me`, {
        headers: { Authorization: `Bearer ${t}` },
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`GET /api/github/me failed: ${res.status} ${text}`);
      }

      const data = (await res.json()) as GithubMe;
      setMe(data);
    } catch (e: any) {
      setGithubError(e?.message ?? String(e));
    } finally {
      setGithubLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="hero" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        gap: '1rem'
      }}>
        <p className="hero-tag">Aurora · Nest · Prisma · GitHub</p>
        <button 
          type="button" 
          className="btn primary" 
          onClick={toggleApiSource}
          disabled={switchingSource || itemsLoading}
          style={{
            fontSize: '0.875rem',
            padding: '0.625rem 1.5rem',
            whiteSpace: 'nowrap'
          }}
        >
          {switchingSource ? '🔄 切换中...' : `🔄 当前后端: ${apiSource === 'serverless' ? 'Serverless' : '云服务器'} | 点击切换`}
        </button>
      </header>

      <main className="panel-stack" style={{ position: 'relative' }}>
        {switchingSource && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.95)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            borderRadius: '1rem'
          }}>
            <div style={{
              fontSize: '3rem',
              animation: 'spin 1s linear infinite',
              marginBottom: '1rem'
            }}>
              🔄
            </div>
            <p style={{
              fontSize: '1.25rem',
              fontWeight: '600',
              color: '#818cf8',
              marginBottom: '0.5rem'
            }}>
              正在切换后端服务源...
            </p>
            <p style={{
              fontSize: '0.875rem',
              color: '#94a3b8'
            }}>
              切换至 {apiSource === 'serverless' ? '云服务器' : 'Serverless'}
            </p>
          </div>
        )}
        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Items API</p>
              <h2>事项</h2>
              <p className="panel-description">快速写入标题与内容，检查服务链路。</p>
            </div>
            <button type="button" className="btn ghost" onClick={loadItems} disabled={itemsLoading}>
              {itemsLoading ? "刷新中…" : "刷新"}
            </button>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>标题</span>
              <input
                className="input"
                placeholder="例如：上线检查"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="field">
              <span>内容</span>
              <textarea
                className="input"
                placeholder="补充简单说明"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
              />
            </label>

            <div className="form-actions">
              <button type="button" className="btn primary" onClick={createItem} disabled={!canSubmit}>
                添加事项
              </button>
              <p className="helper-text">标题与内容均不能为空。</p>
            </div>

            {itemsError ? <div className="alert error">{itemsError}</div> : null}
          </div>

          <div className="items-list">
            {itemsLoading ? <div className="muted">正在获取最新数据…</div> : null}
            {items.length === 0 && !itemsLoading ? (
              <div className="empty-state">
                <p>暂无数据</p>
                <p className="muted">提交第一条记录即可在这里看到。</p>
              </div>
            ) : null}

            {items.length > 0 ? (
              <div className="table">
                <div className="table-row table-head">
                  <span>标题</span>
                  <span>内容</span>
                  <span>创建时间</span>
                  <span>操作</span>
                </div>
                {items.map((it) => (
                  <div className="table-row" key={it.id}>
                    <span className="cell-title">{it.title}</span>
                    <span className="cell-content">{it.content}</span>
                    <time className="timestamp" dateTime={it.createdAt}>
                      {new Date(it.createdAt).toLocaleString()}
                    </time>
                    <button type="button" className="btn pill danger" onClick={() => deleteItem(it.id)}>
                      删除
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="panel github-panel">
          <div className="panel-header github-header">
            <div>
              <p className="eyebrow">GitHub API</p>
              <h2>GitHub 账号</h2>
              <p className="panel-description">输入 fine-grained PAT，验证 /me 接口。</p>
            </div>
            <div className="token-hint">
              <p className="hint-title">需要 token 吗？</p>
              <p className="hint-body">到 GitHub 创建仅含 `read:user` 权限的 fine-grained PAT 即可。</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="token-row">
              <label className="field token-field">
                <span>Token</span>
                <input
                  className="input"
                  placeholder="ghp_…"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </label>
              <div className="token-actions">
                <button type="button" className="btn primary" onClick={() => fetchGithubMe()} disabled={githubLoading}>
                  {githubLoading ? "获取中…" : "获取信息"}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setToken("");
                    setMe(null);
                    setGithubError(null);
                  }}
                >
                  清空
                </button>
              </div>
            </div>

            {githubError ? <div className="alert error">{githubError}</div> : null}
          </div>

          {me ? (
            <article className="profile-card">
              <img className="profile-avatar" src={me.avatar_url} alt="avatar" width={80} height={80} />
              <div>
                <h3 className="profile-name">
                  {me.login} {me.name ? `(${me.name})` : ""}
                </h3>
                <a className="profile-link" href={me.html_url} target="_blank" rel="noreferrer">
                  {me.html_url}
                </a>
                <dl className="profile-stats">
                  <div>
                    <dt>仓库</dt>
                    <dd>{me.public_repos}</dd>
                  </div>
                  <div>
                    <dt>粉丝</dt>
                    <dd>{me.followers}</dd>
                  </div>
                  <div>
                    <dt>关注</dt>
                    <dd>{me.following}</dd>
                  </div>
                </dl>
                <p className="timestamp">创建时间：{new Date(me.created_at).toLocaleString()}</p>
              </div>
            </article>
          ) : (
            <p className="profile-placeholder">尚未读取 GitHub 数据，输入 Token 后点击“获取信息”。</p>
          )}
        </section>
      </main>
    </div>
  );
}
