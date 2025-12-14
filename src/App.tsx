import { useEffect, useMemo, useState } from "react";
import "./App.css";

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

  async function loadItems() {
    setItemsLoading(true);
    setItemsError(null);
    try {
      const res = await fetch("/api/items");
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
    loadItems();
  }, []);

  async function createItem() {
    setItemsError(null);
    try {
      const res = await fetch("/api/items", {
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
      const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`DELETE /api/items/${id} failed: ${res.status} ${text}`);
      }
      await loadItems();
    } catch (e: any) {
      setItemsError(e?.message ?? String(e));
    }
  }

  async function fetchGithubMe() {
    setGithubLoading(true);
    setGithubError(null);
    setMe(null);

    try {
      const t = token.trim();
      if (!t) throw new Error("Please input GitHub token");

      const res = await fetch("/api/github/me", {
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
      <header className="hero">
        <p className="hero-tag">Aurora · Nest · Prisma · GitHub</p>
      </header>

      <main className="panel-stack">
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
                <button type="button" className="btn primary" onClick={fetchGithubMe} disabled={githubLoading}>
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
