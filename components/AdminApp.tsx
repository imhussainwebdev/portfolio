"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ProjectCategory, WebProject } from "@/data/portfolio";
import type { AdminMessage, SiteSettings } from "@/lib/types";
import {
  ArrowRightIcon,
  ExternalLinkIcon,
  MoonIcon,
  SunIcon,
} from "@/components/Icons";

type AdminTab = "dashboard" | "projects" | "categories" | "settings" | "messages";

interface AuthStatus {
  loading: boolean;
  configured: boolean;
  hasEnvOverride: boolean;
  username: string | null;
}

interface ToastState {
  type: "success" | "error";
  text: string;
}

function formatDate(raw: string): string {
  if (!raw) return "";
  const d = new Date(raw.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function AdminApp() {
  // Keep bearer token strictly in React memory (never persisted in localStorage/sessionStorage).
  const [token, setToken] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthStatus>({
    loading: true,
    configured: true,
    hasEnvOverride: false,
    username: null,
  });

  // Login form state (single admin account — login only)
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard shell state
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Data state
  const [projects, setProjects] = useState<WebProject[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Projects tab filters + modal
  const [projectSearch, setProjectSearch] = useState("");
  const [projectCategoryFilter, setProjectCategoryFilter] = useState("");
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<WebProject | null>(null);
  const [pName, setPName] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pLink, setPLink] = useState("");
  const [pTags, setPTags] = useState("");
  const [pCategoryId, setPCategoryId] = useState("");
  const [pShowOnHome, setPShowOnHome] = useState(true);
  const [pImageFile, setPImageFile] = useState<File | null>(null);
  const [pVideoFile, setPVideoFile] = useState<File | null>(null);
  const [pRemoveVideo, setPRemoveVideo] = useState(false);
  const [pSaving, setPSaving] = useState(false);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ProjectCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  // Settings form
  const [homeTitle, setHomeTitle] = useState("");
  const [homeDesc, setHomeDesc] = useState("");
  const [portfolioIntro, setPortfolioIntro] = useState("");
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [settingsSaving, setSettingsSaving] = useState(false);

  // CV PDF upload
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvUploading, setCvUploading] = useState(false);

  // Messages filter
  const [msgSearch, setMsgSearch] = useState("");
  const [msgFilter, setMsgFilter] = useState<"" | "new" | "old">("");

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  const authFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      const res = await fetch(url, { ...init, headers, cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setToken(null);
        setAuth((prev) => ({ ...prev, username: null }));
        throw new Error(data.error || "Session expired. Please sign in again.");
      }
      if (!res.ok) {
        throw new Error(data.error || "Request failed.");
      }
      return data;
    },
    [token]
  );

  // Initial auth setup check
  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const configured = Boolean(data.configured);
        setAuth({
          loading: false,
          configured,
          hasEnvOverride: Boolean(data.hasEnvOverride),
          username: null,
        });
      })
      .catch(() => {
        if (!active) return;
        setAuth((prev) => ({ ...prev, loading: false }));
      });
    return () => {
      active = false;
    };
  }, []);

  const hydrateSettingsForm = useCallback((nextSettings: SiteSettings) => {
    setSettings(nextSettings);
    setHomeTitle(nextSettings.homeTitle);
    setHomeDesc(nextSettings.homeDescription);
    setPortfolioIntro(nextSettings.portfolioIntro);
    setFeaturedIds(nextSettings.featuredIds);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token) return;
    setDataLoading(true);
    try {
      const [projData, contentData, msgData] = await Promise.all([
        authFetch("/api/admin/projects"),
        authFetch("/api/admin/content"),
        authFetch("/api/admin/messages"),
      ]);
      setProjects(Array.isArray(projData) ? projData : []);
      setCategories(Array.isArray(contentData.categories) ? contentData.categories : []);
      if (contentData.settings) {
        hydrateSettingsForm(contentData.settings as SiteSettings);
      }
      setMessages(Array.isArray(msgData) ? msgData : []);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to load admin data.");
    } finally {
      setDataLoading(false);
    }
  }, [authFetch, hydrateSettingsForm, notify, token]);

  useEffect(() => {
    if (token) {
      void loadAll();
    }
  }, [token, loadAll]);

  const handleAuthSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError("");

    setAuthBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          username: loginUser.trim(),
          password: loginPass,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || "Authentication failed.");
        return;
      }
      setToken(data.token as string);
      setAuth({
        loading: false,
        configured: true,
        hasEnvOverride: auth.hasEnvOverride,
        username: (data.username as string) || loginUser.trim(),
      });
      setLoginPass("");
      setActiveTab("dashboard");
    } catch {
      setAuthError("Unable to reach server. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // Clear local session regardless.
    }
    setToken(null);
    setAuth((prev) => ({ ...prev, username: null }));
    setProjects([]);
    setMessages([]);
  };

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const featuredSet = useMemo(() => new Set(featuredIds), [featuredIds]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    return projects.filter((p) => {
      if (projectCategoryFilter && p.categoryId !== projectCategoryFilter) return false;
      if (!q) return true;
      return [p.name, p.title, p.description, ...p.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [projects, projectSearch, projectCategoryFilter]);

  const filteredMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    return [...messages]
      .reverse()
      .filter((m) => {
        const isOld = m.status !== "new";
        if (msgFilter === "new" && isOld) return false;
        if (msgFilter === "old" && !isOld) return false;
        if (!q) return true;
        return [m.firstName, m.lastName, m.email, m.phone, m.message]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
  }, [messages, msgSearch, msgFilter]);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.status === "new").length,
    [messages]
  );

  // Project modal helpers
  const openProjectModal = (project: WebProject | null) => {
    setEditingProject(project);
    setPName(project?.name ?? "Interactive web design");
    setPTitle(project?.title ?? "");
    setPDesc(project?.description ?? "");
    setPLink(project?.link ?? "");
    setPTags(project?.tags.join(", ") ?? "");
    setPCategoryId(project?.categoryId ?? "");
    setPShowOnHome(project ? featuredSet.has(project.id) : true);
    setPImageFile(null);
    setPVideoFile(null);
    setPRemoveVideo(false);
    setProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pSaving) return;
    setPSaving(true);
    try {
      const form = new FormData();
      form.append("action", editingProject ? "edit" : "add");
      if (editingProject) form.append("id", editingProject.id);
      form.append("name", pName.trim());
      form.append("title", pTitle.trim());
      form.append("description", pDesc.trim());
      form.append("link", pLink.trim());
      form.append("tags", pTags.trim());
      form.append("categoryId", pCategoryId);
      form.append("showOnHome", String(pShowOnHome));
      form.append("removeVideo", String(pRemoveVideo));
      if (pImageFile) form.append("image", pImageFile);
      if (pVideoFile) form.append("video", pVideoFile);

      await authFetch("/api/admin/projects", { method: "POST", body: form });
      setProjectModalOpen(false);
      notify("success", editingProject ? "Project updated." : "Project added.");
      await loadAll();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not save project.");
    } finally {
      setPSaving(false);
    }
  };

  const handleDeleteProject = async (project: WebProject) => {
    if (!window.confirm(`Delete "${project.title}"? This removes its uploaded media too.`)) {
      return;
    }
    try {
      const form = new FormData();
      form.append("action", "delete");
      form.append("id", project.id);
      await authFetch("/api/admin/projects", { method: "POST", body: form });
      notify("success", "Project deleted.");
      await loadAll();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not delete project.");
    }
  };

  // Category modal helpers
  const openCategoryModal = (cat: ProjectCategory | null) => {
    setEditingCat(cat);
    setCatName(cat?.name ?? "");
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (catSaving) return;
    setCatSaving(true);
    try {
      await authFetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: editingCat ? "category_edit" : "category_add",
          id: editingCat?.id,
          name: catName.trim(),
        }),
      });
      setCatModalOpen(false);
      notify("success", editingCat ? "Category updated." : "Category added.");
      await loadAll();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not save category.");
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: ProjectCategory) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await authFetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "category_delete", id: cat.id }),
      });
      notify("success", "Category deleted.");
      await loadAll();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not delete category.");
    }
  };

  // Settings save
  const handleSaveSettings = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (settingsSaving) return;
    setSettingsSaving(true);
    try {
      const data = await authFetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "settings_save",
          homeTitle: homeTitle.trim(),
          homeDescription: homeDesc.trim(),
          portfolioIntro: portfolioIntro.trim(),
          featuredIds,
        }),
      });
      if (data.settings) hydrateSettingsForm(data.settings as SiteSettings);
      notify("success", "Website settings and homepage projects saved.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSettingsSaving(false);
    }
  };

  // CV PDF upload
  const handleUploadCv = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cvFile || cvUploading) return;
    setCvUploading(true);
    try {
      const form = new FormData();
      form.append("pdf", cvFile);
      form.append("downloadName", cvFile.name);
      const res = await authFetch("/api/admin/cv", { method: "POST", body: form });
      setSettings((prev) =>
        prev
          ? {
              ...prev,
              cvPdfUrl: res.cvPdfUrl,
              cvDownloadName: res.cvDownloadName,
            }
          : prev
      );
      setCvFile(null);
      notify("success", "CV PDF uploaded and updated on About page.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not upload PDF.");
    } finally {
      setCvUploading(false);
    }
  };

  // Message actions
  const handleMessageStatus = async (
    id: string,
    status: "new" | "read" | "replied"
  ) => {
    try {
      await authFetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", id, status }),
      });
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      notify("success", `Message marked as ${status}.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not update status.");
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!window.confirm("Delete this client message permanently?")) return;
    try {
      await authFetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id }),
      });
      setMessages((prev) => prev.filter((m) => m.id !== id));
      notify("success", "Message deleted.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not delete message.");
    }
  };

  const toggleFeatured = (id: string) => {
    setFeaturedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // ==================== LOGIN SCREEN ====================
  if (!token) {
    return (
      <div className="adm-login-shell">
        <header className="adm-login-header">
          <Link href="/" className="adm-wordmark">
            HUSSAIN<span>STUDIO / ADMIN</span>
          </Link>
          <Link href="/" className="adm-back-link">
            ↗ &nbsp; View portfolio
          </Link>
        </header>

        <main className="adm-login-layout">
          <section className="adm-visual-panel" aria-label="Studio introduction">
            <img
              className="adm-visual-image"
              src="/images/admin-architecture.optimized.webp"
              alt=""
            />
            <div className="adm-visual-top">
              <span>● &nbsp; THE CREATIVE WORKSPACE</span>
              <b>H.</b>
            </div>
            <div className="adm-visual-copy">
              <p className="adm-eyebrow">IDEAS. BUILT. BEAUTIFULLY.</p>
              <h2>
                Great work starts
                <br />
                behind the scenes.
              </h2>
              <p>
                Your projects, your CV, your messages.
                <br />
                One place to manage everything live.
              </p>
            </div>
            <div className="adm-visual-bottom">
              <span>DESIGN WITH PURPOSE</span>
              <span>HUSSAIN STUDIO</span>
            </div>
          </section>

          <section className="adm-form-panel" aria-labelledby="loginTitle">
            <div className="adm-login-box">
              <div className="adm-access-label">◈ &nbsp; ADMIN ACCESS</div>
              <h1 id="loginTitle">
                Welcome back<span>.</span>
              </h1>
              <p className="adm-form-intro">
                Sign in to manage projects, categories, CV PDF, and client messages.
              </p>

              <form className="adm-login-form" onSubmit={handleAuthSubmit}>
                {authError && (
                  <div className="adm-form-error" role="alert">
                    {authError}
                  </div>
                )}

                <label htmlFor="admUsername">Username</label>
                <div className="adm-input-wrap">
                  <input
                    id="admUsername"
                    type="text"
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                    placeholder="Enter your username"
                    required
                    maxLength={100}
                    autoComplete="username"
                  />
                </div>

                <label htmlFor="admPassword">Password</label>
                <div className="adm-input-wrap">
                  <input
                    id="admPassword"
                    type={showPass ? "text" : "password"}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    onKeyUp={(e) => setCapsOn(e.getModifierState("CapsLock"))}
                    onBlur={() => setCapsOn(false)}
                    placeholder="Enter your password"
                    required
                    maxLength={1024}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="adm-pass-toggle"
                    onClick={() => setShowPass((p) => !p)}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>

                {capsOn && <p className="adm-caps">Caps Lock is on.</p>}

                <button
                  type="submit"
                  className="adm-login-btn"
                  disabled={authBusy || auth.loading}
                >
                  <span>{authBusy ? "Please wait..." : "Sign in to workspace"}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </form>

              <p className="adm-access-note">
                ◈ &nbsp; Private workspace. Authorized access only.
              </p>
              <div className="adm-form-footer">
                <span>Make something worth showing.</span>
                <span aria-hidden="true">✳</span>
              </div>
            </div>
          </section>
        </main>

        <footer className="adm-login-footer">
          <span>© 2026 Hussain. All rights reserved.</span>
          <span>CRAFTED WITH INTENTION</span>
        </footer>
      </div>
    );
  }

  // ==================== AUTHENTICATED DASHBOARD ====================
  const navItems: Array<{ id: AdminTab; label: string; icon: string }> = [
    { id: "dashboard", label: "Dashboard", icon: "◫" },
    { id: "projects", label: "Projects", icon: "▤" },
    { id: "categories", label: "Categories", icon: "▦" },
    { id: "settings", label: "Settings & CV", icon: "⚙" },
    { id: "messages", label: `Messages${unreadCount ? ` (${unreadCount})` : ""}`, icon: "✉" },
  ];

  return (
    <div className={`adm-app${darkMode ? "" : " adm-light"}`}>
      {sidebarOpen && (
        <button
          type="button"
          className="adm-backdrop"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`adm-sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="adm-sidebar-logo">
          <span className="adm-logo-icon">H</span>
          <span className="adm-logo-text">Panel</span>
        </div>

        <nav className="adm-sidebar-nav" aria-label="Admin navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`adm-nav-item${activeTab === item.id ? " active" : ""}`}
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
            >
              <span className="adm-nav-ico" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}

          <div className="adm-nav-sep" />

          <button
            type="button"
            className="adm-nav-item"
            onClick={() => setDarkMode((d) => !d)}
          >
            <span className="adm-nav-ico" aria-hidden="true">
              {darkMode ? <SunIcon /> : <MoonIcon />}
            </span>
            <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
          </button>

          <Link href="/" target="_blank" className="adm-nav-item">
            <span className="adm-nav-ico" aria-hidden="true">
              <ExternalLinkIcon />
            </span>
            <span>View Website</span>
          </Link>
        </nav>

        <div className="adm-sidebar-footer">
          <button
            type="button"
            className="adm-nav-item adm-logout"
            onClick={handleLogout}
          >
            <span className="adm-nav-ico" aria-hidden="true">
              ↪
            </span>
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-btn"
              aria-label="Toggle navigation"
              onClick={() => setSidebarOpen((p) => !p)}
            >
              ☰
            </button>
            <div>
              <h1>Welcome back, {auth.username || "Admin"}!</h1>
              <p>Manage projects, homepage featured selection, CV PDF &amp; messages</p>
            </div>
          </div>
          <div className="adm-profile">
            <div className="adm-profile-text">
              <strong>{auth.username || "Administrator"}</strong>
              <span>Portfolio Manager</span>
            </div>
            <span className="adm-avatar" aria-hidden="true">
              {(auth.username || "A").charAt(0).toUpperCase()}
            </span>
          </div>
        </header>

        <main className="adm-content">
          {dataLoading && (
            <p className="adm-loading">Refreshing workspace data...</p>
          )}

          {/* DASHBOARD TAB */}
          {activeTab === "dashboard" && (
            <div className="adm-section">
              <h2 className="adm-page-h">Overview</h2>
              <div className="adm-stats-grid">
                <div className="adm-stat-card">
                  <span>Total Projects</span>
                  <strong>{projects.length}</strong>
                </div>
                <div className="adm-stat-card">
                  <span>Shown on Homepage</span>
                  <strong>{featuredIds.length}</strong>
                </div>
                <div className="adm-stat-card">
                  <span>Unread Messages</span>
                  <strong>{unreadCount}</strong>
                </div>
                <div className="adm-stat-card">
                  <span>Categories</span>
                  <strong>{categories.length}</strong>
                </div>
              </div>

              <div className="adm-card">
                <h3>Quick Actions</h3>
                <div className="adm-quick-links">
                  <button
                    type="button"
                    className="adm-btn-primary"
                    onClick={() => {
                      setActiveTab("projects");
                      openProjectModal(null);
                    }}
                  >
                    + Add Project
                  </button>
                  <button
                    type="button"
                    className="adm-btn-secondary"
                    onClick={() => setActiveTab("settings")}
                  >
                    Upload CV PDF / Settings
                  </button>
                  <button
                    type="button"
                    className="adm-btn-secondary"
                    onClick={() => setActiveTab("messages")}
                  >
                    Read Messages ({unreadCount})
                  </button>
                  <Link href="/" target="_blank" className="adm-btn-secondary">
                    View Website ↗
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* PROJECTS TAB */}
          {activeTab === "projects" && (
            <div className="adm-section">
              <div className="adm-section-head">
                <div>
                  <h2 className="adm-page-h">Manage Projects</h2>
                  <p>Projects marked &ldquo;Home&rdquo; appear in Our Projects on the homepage.</p>
                </div>
                <button
                  type="button"
                  className="adm-btn-primary"
                  onClick={() => openProjectModal(null)}
                >
                  + Add Project
                </button>
              </div>

              <div className="adm-filters">
                <input
                  type="search"
                  placeholder="Search title, label, or tags..."
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                />
                <select
                  value={projectCategoryFilter}
                  onChange={(e) => setProjectCategoryFilter(e.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adm-card adm-table-wrap">
                {filteredProjects.length === 0 ? (
                  <p className="adm-empty">No matching projects found.</p>
                ) : (
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Project</th>
                        <th>Category</th>
                        <th>Homepage</th>
                        <th>Media</th>
                        <th>Tags</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.map((project) => {
                        const isHome = featuredSet.has(project.id);
                        return (
                          <tr key={project.id}>
                            <td>
                              <strong>{project.title}</strong>
                              <span className="adm-sub">{project.name}</span>
                            </td>
                            <td>
                              {categoryMap.get(project.categoryId) ?? "Uncategorized"}
                            </td>
                            <td>
                              <span
                                className={`adm-pill ${isHome ? "is-gold" : "is-muted"}`}
                              >
                                {isHome ? "Shown on Home" : "Portfolio Only"}
                              </span>
                            </td>
                            <td>
                              {project.image && (
                                <img
                                  src={project.image}
                                  alt=""
                                  className="adm-thumb"
                                />
                              )}
                              {!project.image && project.video && (
                                <span className="adm-pill is-muted">Video</span>
                              )}
                            </td>
                            <td>{project.tags.join(", ") || "—"}</td>
                            <td className="adm-row-actions">
                              {project.link && (
                                <a
                                  href={project.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="adm-icon-btn"
                                  title="Open live link"
                                >
                                  ↗
                                </a>
                              )}
                              <button
                                type="button"
                                className="adm-icon-btn"
                                title="Edit project"
                                onClick={() => openProjectModal(project)}
                              >
                                ✎
                              </button>
                              <button
                                type="button"
                                className="adm-icon-btn is-danger"
                                title="Delete project"
                                onClick={() => handleDeleteProject(project)}
                              >
                                🗑
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === "categories" && (
            <div className="adm-section">
              <div className="adm-section-head">
                <div>
                  <h2 className="adm-page-h">Categories</h2>
                  <p>Organize portfolio projects into clean filter groups.</p>
                </div>
                <button
                  type="button"
                  className="adm-btn-primary"
                  onClick={() => openCategoryModal(null)}
                >
                  + Add Category
                </button>
              </div>

              <div className="adm-card adm-table-wrap">
                {categories.length === 0 ? (
                  <p className="adm-empty">No categories yet.</p>
                ) : (
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Category Name</th>
                        <th>Projects</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat) => (
                        <tr key={cat.id}>
                          <td>
                            <strong>{cat.name}</strong>
                          </td>
                          <td>
                            {projects.filter((p) => p.categoryId === cat.id).length}
                          </td>
                          <td className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              onClick={() => openCategoryModal(cat)}
                              title="Edit category"
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn is-danger"
                              onClick={() => handleDeleteCategory(cat)}
                              title="Delete category"
                            >
                              🗑
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS & CV TAB */}
          {activeTab === "settings" && (
            <div className="adm-section">
              <h2 className="adm-page-h">Website Settings &amp; CV</h2>

              {/* Website text + homepage featured selector */}
              <form className="adm-card adm-form" onSubmit={handleSaveSettings}>
                <h3>Homepage Text &amp; Featured Projects</h3>
                <label>
                  Homepage Browser Title
                  <input
                    type="text"
                    value={homeTitle}
                    onChange={(e) => setHomeTitle(e.target.value)}
                    maxLength={200}
                    required
                  />
                </label>
                <label>
                  Homepage Search Description
                  <textarea
                    rows={2}
                    value={homeDesc}
                    onChange={(e) => setHomeDesc(e.target.value)}
                    maxLength={500}
                    required
                  />
                </label>
                <label>
                  Portfolio Page Intro
                  <textarea
                    rows={2}
                    value={portfolioIntro}
                    onChange={(e) => setPortfolioIntro(e.target.value)}
                    maxLength={500}
                    required
                  />
                </label>

                <fieldset className="adm-fieldset">
                  <legend>Homepage Projects (Our Projects)</legend>
                  <p className="adm-hint">
                    Only checked projects appear on the homepage. All projects always remain visible on /portfolio.
                  </p>
                  <div className="adm-inline-actions">
                    <button
                      type="button"
                      className="adm-btn-secondary"
                      onClick={() => setFeaturedIds(projects.map((p) => p.id))}
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      className="adm-btn-secondary"
                      onClick={() => setFeaturedIds([])}
                    >
                      Clear selection
                    </button>
                    <span className="adm-muted">{featuredIds.length} selected</span>
                  </div>
                  <div className="adm-check-grid">
                    {projects.map((project) => (
                      <label key={project.id} className="adm-check-item">
                        <input
                          type="checkbox"
                          checked={featuredIds.includes(project.id)}
                          onChange={() => toggleFeatured(project.id)}
                        />
                        <span>{project.title}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={settingsSaving}
                >
                  {settingsSaving ? "Saving..." : "Save Website Settings"}
                </button>
              </form>

              {/* CV PDF Upload */}
              <form className="adm-card adm-form" onSubmit={handleUploadCv}>
                <h3>CV PDF File (About Page Printer &amp; Download)</h3>
                <p className="adm-hint">
                  Upload your PDF once — the About page printer automatically displays this exact PDF page and Download PDF uses the same file. Current PDF:{" "}
                  <a
                    href={settings?.cvPdfUrl || "/cv/Hussain_Ahmed_CV.pdf"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-link"
                  >
                    {settings?.cvDownloadName || "Hussain_Ahmed_CV.pdf"} ↗
                  </a>
                </p>
                <label>
                  Upload New CV PDF (max 10 MB)
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                    required
                  />
                </label>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={!cvFile || cvUploading}
                >
                  {cvUploading ? "Uploading PDF..." : "Upload & Replace CV PDF"}
                </button>
              </form>
            </div>
          )}

          {/* MESSAGES TAB */}
          {activeTab === "messages" && (
            <div className="adm-section">
              <div className="adm-section-head">
                <div>
                  <h2 className="adm-page-h">Contact Messages</h2>
                  <p>
                    {messages.length} total · {unreadCount} unread ·{" "}
                    {messages.length - unreadCount} read/replied
                  </p>
                </div>
              </div>

              <div className="adm-filters">
                <input
                  type="search"
                  placeholder="Search sender, email, or message..."
                  value={msgSearch}
                  onChange={(e) => setMsgSearch(e.target.value)}
                />
                <select
                  value={msgFilter}
                  onChange={(e) =>
                    setMsgFilter(e.target.value as "" | "new" | "old")
                  }
                >
                  <option value="">All messages</option>
                  <option value="new">Unread only</option>
                  <option value="old">Read &amp; Replied</option>
                </select>
              </div>

              {filteredMessages.length === 0 ? (
                <div className="adm-card">
                  <p className="adm-empty">No contact messages yet.</p>
                </div>
              ) : (
                <div className="adm-msg-grid">
                  {filteredMessages.map((msg) => (
                    <article
                      key={msg.id}
                      className={`adm-msg-card status-${msg.status}`}
                    >
                      <header className="adm-msg-head">
                        <span className="adm-msg-avatar">
                          {(msg.firstName || "V").charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <h3>
                            {msg.firstName} {msg.lastName}
                          </h3>
                          <time>{formatDate(msg.createdAt)}</time>
                        </div>
                        <span
                          className={`adm-pill ${
                            msg.status === "new" ? "is-gold" : "is-muted"
                          }`}
                        >
                          {msg.status}
                        </span>
                      </header>
                      <div className="adm-msg-meta">
                        <a href={`mailto:${msg.email}`}>{msg.email}</a>
                        {msg.phone && (
                          <a href={`tel:${msg.phone.replace(/[^\d+]/g, "")}`}>
                            {msg.phone}
                          </a>
                        )}
                      </div>
                      <p className="adm-msg-body">{msg.message}</p>
                      <footer className="adm-msg-actions">
                        {msg.status === "new" && (
                          <button
                            type="button"
                            className="adm-btn-secondary"
                            onClick={() => handleMessageStatus(msg.id, "read")}
                          >
                            Mark as read
                          </button>
                        )}
                        {msg.status !== "replied" && (
                          <button
                            type="button"
                            className="adm-btn-secondary"
                            onClick={() => handleMessageStatus(msg.id, "replied")}
                          >
                            Mark replied
                          </button>
                        )}
                        <button
                          type="button"
                          className="adm-btn-danger-sm"
                          onClick={() => handleDeleteMessage(msg.id)}
                        >
                          Delete
                        </button>
                      </footer>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ADD / EDIT PROJECT MODAL */}
      {projectModalOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="projModalTitle"
        >
          <div className="adm-modal">
            <div className="adm-modal-head">
              <h3 id="projModalTitle">
                {editingProject ? "Edit Project" : "Add New Project"}
              </h3>
              <button
                type="button"
                className="adm-close-btn"
                onClick={() => setProjectModalOpen(false)}
              >
                ×
              </button>
            </div>
            <form className="adm-form" onSubmit={handleSaveProject}>
              <div className="adm-two-col">
                <label>
                  Label / Type
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="e.g. Interactive web design"
                    required
                  />
                </label>
                <label>
                  Project Title
                  <input
                    type="text"
                    value={pTitle}
                    onChange={(e) => setPTitle(e.target.value)}
                    placeholder="e.g. Modern Dashboard"
                    required
                  />
                </label>
              </div>

              <label>
                Description
                <textarea
                  rows={3}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  required
                />
              </label>

              <div className="adm-two-col">
                <label>
                  Live URL (https://...)
                  <input
                    type="url"
                    value={pLink}
                    onChange={(e) => setPLink(e.target.value)}
                    placeholder="https://example.com"
                  />
                </label>
                <label>
                  Category
                  <select
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Tags (comma separated)
                <input
                  type="text"
                  value={pTags}
                  onChange={(e) => setPTags(e.target.value)}
                  placeholder="Next.js, React, MongoDB"
                />
              </label>

              <div className="adm-two-col">
                <label>
                  Cover Image (JPG/PNG/WebP/GIF)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => setPImageFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <label>
                  Demo Video (MP4/WebM, optional)
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => setPVideoFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              {editingProject?.video && (
                <label className="adm-check-item">
                  <input
                    type="checkbox"
                    checked={pRemoveVideo}
                    onChange={(e) => setPRemoveVideo(e.target.checked)}
                  />
                  <span>Remove existing video</span>
                </label>
              )}

              <label className="adm-check-item">
                <input
                  type="checkbox"
                  checked={pShowOnHome}
                  onChange={(e) => setPShowOnHome(e.target.checked)}
                />
                <span>Show on Homepage (Our Projects)</span>
              </label>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-secondary"
                  onClick={() => setProjectModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={pSaving}
                >
                  {pSaving ? "Saving..." : editingProject ? "Save Changes" : "Add Project"}
                  <ArrowRightIcon />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT CATEGORY MODAL */}
      {catModalOpen && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal adm-modal-sm">
            <div className="adm-modal-head">
              <h3>{editingCat ? "Edit Category" : "Add Category"}</h3>
              <button
                type="button"
                className="adm-close-btn"
                onClick={() => setCatModalOpen(false)}
              >
                ×
              </button>
            </div>
            <form className="adm-form" onSubmit={handleSaveCategory}>
              <label>
                Category Name
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  maxLength={100}
                  required
                />
              </label>
              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-secondary"
                  onClick={() => setCatModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={catSaving}
                >
                  {catSaving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`adm-toast ${toast.type === "error" ? "is-error" : "is-success"}`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
