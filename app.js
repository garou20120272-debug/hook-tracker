const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const charCount = document.querySelector("#char-count");
const toggleScriptBtn = document.querySelector("#toggle-script-fields");
const scriptFields = document.querySelector("#script-fields");
const bodyInput = document.querySelector("#body-input");
const ctaInput = document.querySelector("#cta-input");
const noteInput = document.querySelector("#note-input");
const statusSelect = document.querySelector("#status-select");
const statusFilter = document.querySelector("#status-filter");
const searchInput = document.querySelector("#search-input");
const sortSelect = document.querySelector("#sort-select");
const compactBtn = document.querySelector("#compact-btn");

const list = document.querySelector("#hook-list");
const counterText = document.querySelector("#counter-text");
const progressFill = document.querySelector("#progress-fill");
const submitBtn = document.querySelector("#submit-btn");
const emptyState = document.querySelector("#empty-state");
const seedBtn = document.querySelector("#seed-btn");

const exportTxtBtn = document.querySelector("#export-txt-btn");
const exportJsonBtn = document.querySelector("#export-json-btn");
const importJsonBtn = document.querySelector("#import-json-btn");
const importFileInput = document.querySelector("#import-file-input");
const toastEl = document.querySelector("#toast");

const proModal = document.querySelector("#pro-modal");
const proTrigger = document.querySelector("#pro-trigger");
const footerProBtn = document.querySelector("#footer-pro-btn");
const closeModalBtn = document.querySelector("#close-modal");
const modalOkBtn = document.querySelector("#modal-ok");

const KEY = "hooks_v1";
const COMPACT_KEY = "hooks_compact_v1";
const FREE_LIMIT = 5;

const TEMPLATES = {
  patch30: {
    hook: "This tiny update just broke the meta — and nobody read the notes.",
    body: "Devs nerfed [weapon/feature] damage and slowed its cooldown. If you rely on cheap trades, adapt now.",
    cta: "Agree or cope? Comment below.",
  },
  contrarian: {
    hook: "Stop copying viral formats. Do this in the first 3 seconds instead.",
    body: "Lead with the outcome or failure state before explaining [topic].",
    cta: "Save this for your next upload.",
  },
  question: {
    hook: "Why did nobody warn you about this mistake before you posted?",
    body: "Most creators bury [topic] until second 15, after retention already dies.",
    cta: "Drop your niche below for a 3s rewrite.",
  },
};

const AI_TARGETS = [
  { id: "gemini", label: "Gemini", kind: "Image", url: "https://gemini.google.com/app" },
  { id: "runway", label: "Runway", kind: "Video", url: "https://app.runwayml.com/" },
  { id: "kling", label: "Kling", kind: "Video", url: "https://app.klingai.com/" },
  { id: "luma", label: "Luma Dream Machine", kind: "Video", url: "https://lumalabs.ai/dream-machine" },
];

const PROMPT_VERSIONS = {
  image: {
    v1: (item, hook) => `9:16 vertical AI slop aesthetic, glossy neon glass hook card, bold text "${hook}", dark obsidian background, high contrast.`,
    v2: (item, hook) => `9:16 floating smartphone mockup showing dark SaaS script UI, highlight "${hook}", cyan/blue rim light, crisp mobile ad.`,
  },
  video: {
    v1: (item, hook) => `9:16 vertical 3D motion, fast push-in camera, glowing cyan sparks, on-screen hook "${hook}", 4s loop.`,
    v2: (item, hook) => `9:16 B-roll pacing for ${item.tag}: opener "${hook}", dynamic zoom cuts, clean space for subtitles.`,
  },
};

const STATUS_RANK = { Winner: 0, Tested: 1, Draft: 2 };

let selectedTag = "TikTok";
let activeFilter = "All";
let activeStatus = "All";
let searchQuery = "";
let sortBy = "newest";
let editingIndex = null;
let isCompact = false;
let memoryHooks = [];

try {
  isCompact = localStorage.getItem(COMPACT_KEY) === "1";
} catch {}

function normalizeItem(item, fallbackTs = Date.now()) {
  if (typeof item === "string") {
    return { text: item, body: "", cta: "", tag: "TikTok", status: "Draft", note: "", createdAt: fallbackTs };
  }
  const tag = ["TikTok", "Shorts", "Reels", "Other"].includes(item?.tag) ? item.tag : "Other";
  const status = ["Draft", "Tested", "Winner"].includes(item?.status) ? item.status : "Draft";
  return {
    text: String(item?.text || ""),
    body: String(item?.body || ""),
    cta: String(item?.cta || ""),
    tag,
    status,
    note: String(item?.note || ""),
    createdAt: Number(item?.createdAt) || fallbackTs,
  };
}

function loadHooks() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = JSON.parse(raw || "[]");
    if (Array.isArray(parsed)) {
      return parsed.map((item, i) => normalizeItem(item, Date.now() - i * 1000)).filter((h) => h.text);
    }
  } catch {}
  return [];
}

let hooks = loadHooks();
memoryHooks = hooks.slice();

function save() {
  memoryHooks = hooks.slice();
  try {
    localStorage.setItem(KEY, JSON.stringify(hooks));
  } catch {
    showToast("Хранилище недоступно — сохранено до перезагрузки");
  }
}

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 1800);
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.appendChild(helper);
  helper.select();
  helper.setSelectionRange(0, text.length);
  const ok = document.execCommand("copy");
  document.body.removeChild(helper);
  if (!ok) throw new Error("Copy failed");
}

function updateCharCount() {
  if (charCount && input) charCount.textContent = String(input.value.length);
}

function extractTokens(item) {
  const combined = `${item.text}\n${item.body}\n${item.cta}`;
  const matches = combined.match(/\[[^\]]+\]/g) || [];
  return [...new Set(matches)];
}

function applyTokens(text, values) {
  let out = text;
  Object.entries(values).forEach(([token, val]) => {
    if (val && val.trim()) out = out.split(token).join(val.trim());
  });
  return out;
}

function buildAiPrompt(item, tokenValues, kind = "Image", version = "v1") {
  const hook = applyTokens(item.text, tokenValues);
  const pack = kind === "Video" ? PROMPT_VERSIONS.video : PROMPT_VERSIONS.image;
  const fn = pack[version] || pack.v1;
  const extra = item.body ? ` Context: ${applyTokens(item.body, tokenValues)}.` : "";
  return `${fn(item, hook)}${extra}`.trim();
}

function createAiLauncher(item, tokenValues) {
  const box = document.createElement("div");
  box.className = "script-blocks";
  box.hidden = true;

  const head = document.createElement("div");
  head.className = "picker-group";

  const kindSel = document.createElement("select");
  kindSel.className = "select-control";
  kindSel.innerHTML = `<option value="Image">Image</option><option value="Video">Video</option>`;

  const verSel = document.createElement("select");
  verSel.className = "select-control";
  verSel.innerHTML = `<option value="v1">v1 • Slop / Motion</option><option value="v2">v2 • Mockup / Cuts</option>`;

  const targetSel = document.createElement("select");
  targetSel.className = "select-control";
  AI_TARGETS.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.url;
    opt.textContent = `${t.label} (${t.kind})`;
    targetSel.appendChild(opt);
  });

  const copyPromptBtn = document.createElement("button");
  copyPromptBtn.type = "button";
  copyPromptBtn.className = "btn-action btn-copy";
  copyPromptBtn.textContent = "Copy Prompt";

  const openBtn = document.createElement("button");
  openBtn.type = "button";
  openBtn.className = "btn-action btn-copy-script";
  openBtn.textContent = "Open AI (My Account)";

  const hint = document.createElement("div");
  hint.className = "hook-note";

  const refreshHint = () => {
    const prompt = buildAiPrompt(item, tokenValues, kindSel.value, verSel.value);
    hint.textContent = `Войди в свой аккаунт в ИИ • ${prompt}`;
  };

  copyPromptBtn.onclick = async () => {
    const prompt = buildAiPrompt(item, tokenValues, kindSel.value, verSel.value);
    try {
      await copyText(prompt);
      showToast(`Промпт ${verSel.value} скопирован`);
    } catch {
      showToast("Не удалось скопировать");
    }
  };

  openBtn.onclick = async () => {
    const prompt = buildAiPrompt(item, tokenValues, kindSel.value, verSel.value);
    try { await copyText(prompt); } catch {}
    window.open(targetSel.value, "_blank", "noopener,noreferrer");
  };

  kindSel.onchange = verSel.onchange = refreshHint;
  refreshHint();

  head.append(kindSel, verSel, targetSel, copyPromptBtn, openBtn);
  box.append(head, hint);
  return box;
}

function updateUI() {
  const count = hooks.length;
  const isFull = count >= FREE_LIMIT;
  if (counterText) counterText.textContent = `FREE • ${count}/${FREE_LIMIT}`;
  if (progressFill) progressFill.style.width = `${Math.min(100, (count / FREE_LIMIT) * 100)}%`;
  if (input) input.disabled = isFull;
  if (bodyInput) bodyInput.disabled = isFull;
  if (ctaInput) ctaInput.disabled = isFull;
  if (noteInput) noteInput.disabled = isFull;
  if (submitBtn) submitBtn.disabled = isFull;
  if (compactBtn) compactBtn.classList.toggle("active", isCompact);
  document.body.classList.toggle("compact-mode", isCompact);
}

function getSortedEntries() {
  const q = searchQuery.trim().toLowerCase();
  const entries = hooks
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      const tagOk = activeFilter === "All" || item.tag === activeFilter;
      const statusOk = activeStatus === "All" || item.status === activeStatus;
      if (!tagOk || !statusOk) return false;
      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.cta.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });

  if (sortBy === "oldest") entries.sort((a, b) => a.item.createdAt - b.item.createdAt);
  else if (sortBy === "status") entries.sort((a, b) => STATUS_RANK[a.item.status] - STATUS_RANK[b.item.status]);
  else if (sortBy === "tag") entries.sort((a, b) => a.item.tag.localeCompare(b.item.tag));
  else entries.sort((a, b) => b.item.createdAt - a.item.createdAt);

  return entries;
}

function render() {
  if (!list) return;
  list.innerHTML = "";

  const visible = getSortedEntries();
  if (emptyState) emptyState.hidden = hooks.length > 0;

  visible.forEach(({ item, idx }) => {
    const li = document.createElement("li");
    li.className = "hook-card";

    const hasScript = Boolean(item.body || item.cta);
    const tokens = extractTokens(item);
    const tokenValues = {};

    const badges = document.createElement("div");
    badges.className = "badges";

    const tagBadge = document.createElement("span");
    tagBadge.className = `hook-tag tag-${item.tag.toLowerCase()}`;
    tagBadge.textContent = item.tag;

    const statusBadge = document.createElement("span");
    statusBadge.className = `status-pill status-${item.status.toLowerCase()}`;
    statusBadge.textContent = item.status;

    badges.append(tagBadge, statusBadge);
    if (hasScript) {
      const scriptPill = document.createElement("span");
      scriptPill.className = "script-pill";
      scriptPill.textContent = "30s Script";
      badges.appendChild(scriptPill);
    }
    li.appendChild(badges);

    if (editingIndex === idx) {
      const editHook = document.createElement("textarea");
      editHook.value = item.text;

      const editBody = document.createElement("textarea");
      editBody.value = item.body;
      editBody.placeholder = "Body (3–22s)...";

      const editCta = document.createElement("input");
      editCta.type = "text";
      editCta.className = "note-input";
      editCta.value = item.cta;
      editCta.placeholder = "CTA (22–30s)...";

      const editNote = document.createElement("input");
      editNote.type = "text";
      editNote.className = "note-input";
      editNote.value = item.note;
      editNote.placeholder = "Заметка...";

      const editMetaRow = document.createElement("div");
      editMetaRow.className = "picker-group";

      const editTag = document.createElement("select");
      editTag.className = "select-control";
      ["TikTok", "Shorts", "Reels", "Other"].forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t;
        opt.textContent = t;
        opt.selected = item.tag === t;
        editTag.appendChild(opt);
      });

      const editStatus = document.createElement("select");
      editStatus.className = "select-control";
      ["Draft", "Tested", "Winner"].forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        opt.selected = item.status === s;
        editStatus.appendChild(opt);
      });

      editMetaRow.append(editTag, editStatus);
      li.append(editHook, editBody, editCta, editNote, editMetaRow);

      const editActions = document.createElement("div");
      editActions.className = "hook-actions";

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn-action btn-copy";
      saveBtn.textContent = "Save";
      saveBtn.onclick = () => {
        const val = editHook.value.trim();
        if (!val) return;
        hooks[idx] = {
          ...hooks[idx],
          text: val,
          body: editBody.value.trim(),
          cta: editCta.value.trim(),
          note: editNote.value.trim(),
          tag: editTag.value,
          status: editStatus.value,
        };
        editingIndex = null;
        save();
        render();
        showToast("Сохранено");
      };

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn-action";
      cancelBtn.textContent = "Cancel";
      cancelBtn.onclick = () => {
        editingIndex = null;
        render();
      };

      editActions.append(saveBtn, cancelBtn);
      li.appendChild(editActions);
    } else {
      const p = document.createElement("p");
      p.className = "hook-text collapsed";
      p.textContent = item.text;
      li.appendChild(p);

      let scriptBox = null;
      if (hasScript && !isCompact) {
        scriptBox = document.createElement("div");
        scriptBox.className = "script-blocks";
        scriptBox.hidden = true;
        if (item.body) {
          const b = document.createElement("div");
          b.innerHTML = "<strong>Body:</strong> ";
          b.append(item.body);
          scriptBox.appendChild(b);
        }
        if (item.cta) {
          const c = document.createElement("div");
          c.innerHTML = "<strong>CTA:</strong> ";
          c.append(item.cta);
          scriptBox.appendChild(c);
        }
        li.appendChild(scriptBox);
      }

      if (tokens.length && !isCompact) {
        const tokensBar = document.createElement("div");
        tokensBar.className = "tokens-bar";
        tokens.forEach((tok) => {
          const wrap = document.createElement("label");
          wrap.className = "token-field";
          const span = document.createElement("span");
          span.textContent = tok;
          const field = document.createElement("input");
          field.type = "text";
          field.className = "token-input";
          field.placeholder = "подставить...";
          field.addEventListener("input", () => {
            tokenValues[tok] = field.value;
          });
          wrap.append(span, field);
          tokensBar.appendChild(wrap);
        });
        li.appendChild(tokensBar);
      }

      if (item.note && !isCompact) {
        const noteEl = document.createElement("div");
        noteEl.className = "hook-note";
        noteEl.textContent = item.note;
        li.appendChild(noteEl);
      }

      const aiBox = createAiLauncher(item, tokenValues);
      li.appendChild(aiBox);

      if (item.text.length > 95 || item.text.includes("\n") || hasScript) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "toggle-btn";
        toggleBtn.textContent = hasScript ? "Show script" : "Read more";
        toggleBtn.onclick = () => {
          const isCollapsed = p.classList.toggle("collapsed");
          if (scriptBox) scriptBox.hidden = isCollapsed;
          toggleBtn.textContent = !isCollapsed ? "Collapse" : hasScript ? "Show script" : "Read more";
        };
        li.appendChild(toggleBtn);
      }

      const actions = document.createElement("div");
      actions.className = "hook-actions";

      const copyHookBtn = document.createElement("button");
      copyHookBtn.type = "button";
      copyHookBtn.className = "btn-action btn-copy";
      copyHookBtn.textContent = "Copy Hook";
      copyHookBtn.onclick = async () => {
        try {
          await copyText(applyTokens(item.text, tokenValues));
          copyHookBtn.classList.add("copied");
          copyHookBtn.textContent = "Copied";
          showToast("Хук скопирован");
          setTimeout(() => {
            copyHookBtn.classList.remove("copied");
            copyHookBtn.textContent = "Copy Hook";
          }, 1200);
        } catch {
          showToast("Ошибка копирования");
        }
      };
      actions.appendChild(copyHookBtn);

      if (hasScript) {
        const copyScriptBtn = document.createElement("button");
        copyScriptBtn.type = "button";
        copyScriptBtn.className = "btn-action btn-copy-script";
        copyScriptBtn.textContent = "Copy Script";
        copyScriptBtn.onclick = async () => {
          const full = [
            `Hook (0–3s): ${applyTokens(item.text, tokenValues)}`,
            item.body ? `Body (3–22s): ${applyTokens(item.body, tokenValues)}` : "",
            item.cta ? `CTA (22–30s): ${applyTokens(item.cta, tokenValues)}` : "",
          ].filter(Boolean).join("\n");
          try {
            await copyText(full);
            copyScriptBtn.classList.add("copied");
            copyScriptBtn.textContent = "Copied";
            showToast("Сценарий скопирован");
            setTimeout(() => {
              copyScriptBtn.classList.remove("copied");
              copyScriptBtn.textContent = "Copy Script";
            }, 1200);
          } catch {
            showToast("Ошибка копирования");
          }
        };
        actions.appendChild(copyScriptBtn);
      }

      const aiBtn = document.createElement("button");
      aiBtn.type = "button";
      aiBtn.className = "btn-action";
      aiBtn.textContent = "AI Studio";
      aiBtn.onclick = () => {
        aiBox.hidden = !aiBox.hidden;
        aiBtn.classList.toggle("active", !aiBox.hidden);
      };

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-action";
      editBtn.textContent = "Edit";
      editBtn.onclick = () => {
        editingIndex = idx;
        render();
      };

      const dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "btn-action";
      dupBtn.textContent = "Duplicate";
      dupBtn.onclick = () => {
        if (hooks.length >= FREE_LIMIT) {
          openModal();
          showToast("Лимит Free 5/5");
          return;
        }
        hooks.unshift({ ...hooks[idx], status: "Draft", createdAt: Date.now() });
        save();
        render();
        showToast("Дубликат создан");
      };

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-action btn-delete";
      delBtn.textContent = "Delete";
      delBtn.onclick = () => {
        hooks.splice(idx, 1);
        editingIndex = null;
        save();
        render();
        showToast("Удалено");
      };

      actions.append(aiBtn, editBtn, dupBtn, delBtn);
      li.appendChild(actions);
    }

    list.appendChild(li);
  });

  updateUI();
}

if (toggleScriptBtn && scriptFields) {
  toggleScriptBtn.addEventListener("click", () => {
    scriptFields.hidden = !scriptFields.hidden;
    toggleScriptBtn.classList.toggle("active", !scriptFields.hidden);
  });
}

document.querySelectorAll(".template-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!input || input.disabled) return;
    const tpl = TEMPLATES[btn.dataset.template];
    if (!tpl) return;
    input.value = tpl.hook;
    if (bodyInput) bodyInput.value = tpl.body || "";
    if (ctaInput) ctaInput.value = tpl.cta || "";
    if (scriptFields && (tpl.body || tpl.cta)) {
      scriptFields.hidden = false;
      toggleScriptBtn?.classList.add("active");
    }
    updateCharCount();
    input.focus();
    showToast("Пресет загружен");
  });
});

document.querySelectorAll("#tag-picker .tag-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#tag-picker .tag-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedTag = btn.dataset.tag;
  });
});

document.querySelectorAll("#filter-bar .filter-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#filter-bar .filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    render();
  });
});

if (input) input.addEventListener("input", updateCharCount);
if (statusFilter) statusFilter.addEventListener("change", () => { activeStatus = statusFilter.value; render(); });
if (searchInput) searchInput.addEventListener("input", () => { searchQuery = searchInput.value; render(); });
if (sortSelect) sortSelect.addEventListener("change", () => { sortBy = sortSelect.value; render(); });
if (compactBtn) {
  compactBtn.addEventListener("click", () => {
    isCompact = !isCompact;
    try { localStorage.setItem(COMPACT_KEY, isCompact ? "1" : "0"); } catch {}
    render();
  });
}

function submitHook() {
  if (!input) return;
  if (hooks.length >= FREE_LIMIT) {
    openModal();
    return;
  }
  const val = input.value.trim();
  if (!val) return;
  hooks.unshift({
    text: val,
    body: bodyInput ? bodyInput.value.trim() : "",
    cta: ctaInput ? ctaInput.value.trim() : "",
    tag: selectedTag,
    status: statusSelect ? statusSelect.value : "Draft",
    note: noteInput ? noteInput.value.trim() : "",
    createdAt: Date.now(),
  });
  save();
  render();
  input.value = "";
  if (bodyInput) bodyInput.value = "";
  if (ctaInput) ctaInput.value = "";
  if (noteInput) noteInput.value = "";
  updateCharCount();
  showToast("Сохранено");
}

if (form && input) {
  form.addEventListener("submit", (e) => { e.preventDefault(); submitHook(); });
  input.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); submitHook(); }
  });
}

if (seedBtn) {
  seedBtn.addEventListener("click", () => {
    const tpl = TEMPLATES.patch30;
    hooks.unshift({
      text: tpl.hook,
      body: tpl.body,
      cta: tpl.cta,
      tag: "Shorts",
      status: "Tested",
      note: "30s patch breakdown sample",
      createdAt: Date.now(),
    });
    save();
    render();
    showToast("30s пример загружен");
  });
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

if (exportTxtBtn) {
  exportTxtBtn.addEventListener("click", () => {
    if (!hooks.length) return showToast("Список пуст");
    const content = hooks
      .map((h, i) => [
        `${i + 1}. [${h.tag} | ${h.status}]`,
        `Hook: ${h.text}`,
        h.body ? `Body: ${h.body}` : "",
        h.cta ? `CTA: ${h.cta}` : "",
        h.note ? `Note: ${h.note}` : "",
      ].filter(Boolean).join("\n"))
      .join("\n\n");
    downloadFile(content, "hooks-scripts-backup.txt", "text/plain;charset=utf-8");
    showToast("TXT скачан");
  });
}

if (exportJsonBtn) {
  exportJsonBtn.addEventListener("click", () => {
    if (!hooks.length) return showToast("Список пуст");
    downloadFile(JSON.stringify(hooks, null, 2), "hooks-scripts-backup.json", "application/json;charset=utf-8");
    showToast("JSON скачан");
  });
}

if (importJsonBtn && importFileInput) {
  importJsonBtn.addEventListener("click", () => importFileInput.click());
  importFileInput.addEventListener("change", async () => {
    const file = importFileInput.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) throw new Error("Invalid format");
      const imported = parsed.map((item, i) => normalizeItem(item, Date.now() - i * 1000)).filter((h) => h.text);
      const available = Math.max(0, FREE_LIMIT - hooks.length);
      if (available === 0) { openModal(); showToast("Лимит Free 5/5"); return; }
      hooks = [...imported.slice(0, available), ...hooks];
      save();
      render();
      showToast(`Импортировано: ${Math.min(imported.length, available)}`);
    } catch {
      showToast("Ошибка чтения JSON");
    } finally {
      importFileInput.value = "";
    }
  });
}

function openModal() { if (!proModal) return; proModal.hidden = false; proModal.style.display = "flex"; }
function closeModal() { if (!proModal) return; proModal.hidden = true; proModal.style.display = "none"; }

if (proModal) closeModal();
if (proTrigger) proTrigger.addEventListener("click", openModal);
if (footerProBtn) footerProBtn.addEventListener("click", openModal);
if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
if (modalOkBtn) modalOkBtn.addEventListener("click", () => { closeModal(); showToast("Записали в планы PRO"); });
if (proModal) proModal.addEventListener("click", (e) => { if (e.target === proModal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && proModal && !proModal.hidden) closeModal(); });

updateCharCount();
render();
