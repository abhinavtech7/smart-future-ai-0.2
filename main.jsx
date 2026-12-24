import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const MODES = [
  { id: "general", name: "General", icon: "✦", hint: "Ask anything" },
  { id: "study", name: "Study Coach", icon: "▤", hint: "Learn step by step" },
  { id: "coding", name: "Coding", icon: "</>", hint: "Build and debug" },
  { id: "writing", name: "Writing", icon: "✎", hint: "Draft and improve" },
  { id: "research", name: "Research", icon: "⌕", hint: "Explore a topic" }
];

const starterPrompts = [
  "Explain a difficult topic in simple words",
  "Help me plan and build a website",
  "Summarize these notes into key points",
  "Give me ideas for a creative project"
];

function readChats() {
  try { return JSON.parse(localStorage.getItem("sfa-chats") || "[]"); }
  catch { return []; }
}
function App() {
  const [chats, setChats] = useState(readChats);
  const [activeId, setActiveId] = useState(() => readChats()[0]?.id || null);
  const [mode, setMode] = useState("general");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notice, setNotice] = useState("");
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const activeChat = chats.find((c) => c.id === activeId) || null;
  const messages = activeChat?.messages || [];
  const currentMode = MODES.find((m) => m.id === mode) || MODES[0];

  useEffect(() => { localStorage.setItem("sfa-chats", JSON.stringify(chats)); }, [chats]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  function newChat() {
    setActiveId(null);
    setPrompt("");
    setNotice("");
    textareaRef.current?.focus();
  }
  function updateMessages(id, nextMessages) {
    setChats((old) => old.map((c) => c.id === id ? { ...c, messages: nextMessages, updatedAt: Date.now() } : c));
  }
  async function send(text = prompt) {
    const content = text.trim();
    if (!content || busy) return;
    const userMessage = { role: "user", content };
    let chatId = activeId;
    let nextMessages;
    if (!chatId || !chats.some((c) => c.id === chatId)) {
      chatId = crypto.randomUUID();
      nextMessages = [userMessage];
      const newItem = { id: chatId, title: content.slice(0, 42), messages: nextMessages, updatedAt: Date.now() };
      setChats((old) => [newItem, ...old]);
      setActiveId(chatId);
    } else {
      nextMessages = [...messages, userMessage];
      updateMessages(chatId, nextMessages);
    }
    setPrompt("");
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("https://smart-future-ai-backend.abhinavpatelpatel32.workers.dev/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, mode })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed.");
      const finalMessages = [...nextMessages, { role: "assistant", content: data.answer }];
      updateMessages(chatId, finalMessages);
    } catch (error) {
      setNotice(error.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  function deleteChat(id) {
    setChats((old) => old.filter((c) => c.id !== id));
    if (activeId === id) setActiveId(null);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); setNotice("Copied to clipboard."); }
    catch { setNotice("Copy isn't available in this browser."); }
    setTimeout(() => setNotice(""), 2200);
  }
  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <div className="brand">
          <div className="brand-mark">✦</div>
          {sidebarOpen && <div><strong>Smart Future</strong><span>AI WORKSPACE</span></div>}
        </div>
        <button className="new-chat" onClick={newChat}><b>＋</b>{sidebarOpen && "New chat"}</button>
        {sidebarOpen && <>
          <div className="side-label">YOUR WORKSPACE</div>
          <div className="mode-list">
            {MODES.map((m) => <button key={m.id} className={`mode-item ${mode === m.id ? "selected" : ""}`} onClick={() => setMode(m.id)}>
              <span className="mode-icon">{m.icon}</span><span>{m.name}</span>
            </button>)}
          </div>
          <div className="history-head"><span>RECENT CHATS</span><span>{chats.length}</span></div>
          <div className="history-list">
            {chats.map((chat) => <div className={`history-item ${activeId === chat.id ? "active" : ""}`} key={chat.id}>
              <button className="history-title" onClick={() => setActiveId(chat.id)} title={chat.title}>{chat.title}</button>
              <button className="delete-chat" onClick={() => deleteChat(chat.id)} title="Delete chat" aria-label="Delete chat">×</button>
            </div>)}
            {chats.length === 0 && <p className="empty-history">Your conversations will appear here.</p>}
          </div>
          <div className="sidebar-bottom">
            <div className="profile"><div className="avatar">SF</div><div><b>Smart Future AI</b><span>Personal workspace</span></div></div>
          </div>
        </>}
        <button className="collapse-btn" onClick={() => setSidebarOpen(!sidebarOpen)} title="Toggle sidebar">{sidebarOpen ? "‹" : "›"}</button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">✦</span> Smart Future AI</div>
          <div className="top-left"><span className="status-dot"></span> AI WORKSPACE <span className="top-divider">/</span> {currentMode.name.toUpperCase()}</div>
          <div className="top-actions">
            <span className="model-pill"><span className="status-dot"></span> Cloudflare AI</span>
            <button className="icon-btn" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? "☼" : "☾"}</button>
          </div>
        </header>

        <section className={`conversation ${messages.length ? "has-messages" : "welcome"}`}>
          {messages.length === 0 ? <div className="welcome-content">
            <div className="orb"><span>✦</span></div>
            <div className="eyebrow">YOUR IDEAS, AMPLIFIED</div>
            <h1>What can I help<br/><em>you create today?</em></h1>
            <p className="welcome-sub">Your all-in-one AI workspace for learning, creating, coding and exploring new ideas.</p>
            <div className="prompt-grid">
              {starterPrompts.map((p, i) => <button key={p} className="prompt-card" onClick={() => send(p)}>
                <span className="prompt-symbol">{["✧", "⌘", "▤", "◈"][i]}</span><span>{p}</span><b>↗</b>
              </button>)}
            </div>
          </div> : <div className="message-list">
            {messages.map((m, i) => <article className={`message ${m.role}`} key={`${i}-${m.role}`}>
              <div className="message-avatar">{m.role === "user" ? "You" : "✦"}</div>
              <div className="message-body">
                <div className="message-name">{m.role === "user" ? "You" : "Smart Future AI"}</div>
                <div className="message-text">{m.content}</div>
                {m.role === "assistant" && <button className="copy-btn" onClick={() => copyText(m.content)}>▢ Copy</button>}
              </div>
            </article>)}
            {busy && <article className="message assistant"><div className="message-avatar">✦</div><div className="message-body"><div className="message-name">Smart Future AI</div><div className="typing"><i></i><i></i><i></i><span>Thinking…</span></div></div></article>}
            <div ref={bottomRef}/>
          </div>}
        </section>

        <footer className="composer-wrap">
          {notice && <div className="notice">{notice}</div>}
          <div className="composer">
            <textarea ref={textareaRef} value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={onKeyDown} placeholder={`Message Smart Future AI...`} rows="1" disabled={busy} />
            <div className="composer-bottom">
              <div className="composer-tools"><span className="mode-chip">{currentMode.icon} {currentMode.name}</span><span className="hint">Shift + Enter for new line</span></div>
              <button className="send-btn" onClick={() => send()} disabled={!prompt.trim() || busy} aria-label="Send message">{busy ? "…" : "↑"}</button>
            </div>
          </div>
          <p className="disclaimer">Smart Future AI can make mistakes. Check important information.</p>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
