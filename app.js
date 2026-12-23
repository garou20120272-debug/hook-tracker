const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const charCount = document.querySelector("#char-count");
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
  patch: "This tiny update just broke the meta — and nobody read the notes.",
  contrarian: "Stop copying viral formats. Do this in the first 3 seconds instead.",
  question: "Why did nobody warn you about this mistake before you posted?",
};

const STATUS_RANK = { Winner: 0, Tested: 1, Draft: 2 };

let selectedTag = "TikTok";
let activeFilter = "All";
let activeStatus = "All";
let searchQuery = "";
let sortBy = "newest";
let editingIndex = null;
let isCompact = localStorage.getItem(COMPACT_KEY) === "1";

function normalizeItem(item, fallbackTs = Date.now()) {
  if (typeof item === "string") {
    return { text: item, tag: "TikTok", status: "Draft", note: "", createdAt: fallbackTs };
  }
  const tag = ["TikTok", "Shorts", "Reels", "Other"].includes(item?.tag) ? item.tag : "Other";
  const status = ["Draft", "Tested", "Winner"].includes(item?.status) ? item.status : "Draft";
  return {
    text: String(item?.text || ""),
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
    return Array.isArray(parsed)
      ? parsed.map((item, i) => normalizeItem(item, Date.now() - i * 1000)).filter((h) => h.text)
      : [];
  } catch {
    return [];
  }
}

let hooks = loadHooks();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(hooks));
  } catch {}
}

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 1600);
}

function updateCharCount() {
  if (charCount && input) {
    charCount.textContent = String(input.value.length);
  }
}

function updateUI() {
  const count = hooks.length;
  const isFull = count >= FREE_LIMIT;
  if (counterText) counterText.textContent = `FREE • ${count}/${FREE_LIMIT}`;
  if (progressFill) progressFill.style.width = `${Math.min(100, (count / FREE_LIMIT) * 100)}%`;
  if (input) input.disabled = isFull;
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
        item.tag.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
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

    const badges = document.createElement("div");
    badges.className = "badges";

    const tagBadge = document.createElement("span");
    tagBadge.className = `hook-tag tag-${item.tag.toLowerCase()}`;
    tagBadge.textContent = item.tag;

    const statusBadge = document.createElement("span");
    statusBadge.className = `status-pill status-${item.status.toLowerCase()}`;
    statusBadge.textContent = item.status;

    badges.append(tagBadge, statusBadge);
    li.appendChild(badges);

    if (editingIndex === idx) {
      const editArea = document.createElement("textarea");
      editArea.value = item.text;

      const editNote = document.createElement("input");
      editNote.type = "text";
      editNote.className = "note-input";
      editNote.value = item.note;
      editNote.placeholder = "Заметка к тесту...";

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
      li.append(editArea, editNote, editMetaRow);

      const editActions = document.createElement("div");
      editActions.className = "hook-actions";

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn-action btn-copy";
      saveBtn.textContent = "Save";
      saveBtn.onclick = () => {
        const val = editArea.value.trim();
        if (!val) return;
        hooks[idx] = {
          ...hooks[idx],
          text: val,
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

      if (item.note && !isCompact) {
        const noteEl = document.createElement("div");
        noteEl.className = "hook-note";
        noteEl.textContent = item.note;
        li.appendChild(noteEl);
      }

      if (item.text.length > 95 || item.text.includes("\n")) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "toggle-btn";
        toggleBtn.textContent = "Read more";
        toggleBtn.onclick = () => {
          const isCollapsed = p.classList.toggle("collapsed");
          toggleBtn.textContent = isCollapsed ? "Read more" : "Collapse";
        };
        li.appendChild(toggleBtn);
      }

      const actions = document.createElement("div");
      actions.className = "hook-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn-action btn-copy";
      copyBtn.textContent = "Copy";
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(item.text);
          copyBtn.classList.add("copied");
          copyBtn.textContent = "Copied";
          showToast("Скопировано");
          setTimeout(() => {
            copyBtn.classList.remove("copied");
            copyBtn.textContent = "Copy";
          }, 1200);
        } catch {
          showToast("Ошибка копирования");
        }
      };

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-action btn-edit";
      editBtn.textContent = "Edit";
      editBtn.onclick = () => {
        editingIndex = idx;
        render();
      };

      const dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "btn-action btn-dup";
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

      actions.append(copyBtn, editBtn, dupBtn, delBtn);
      li.appendChild(actions);
    }

    list.appendChild(li);
  });

  updateUI();
}

document.querySelectorAll(".template-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!input || input.disabled) return;
    const tpl = TEMPLATES[btn.dataset.template];
    if (tpl) {
      input.value = tpl;
      updateCharCount();
      input.focus();
      showToast("Пресет подставлен");
    }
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
if (statusFilter) {
  statusFilter.addEventListener("change", () => {
    activeStatus = statusFilter.value;
    render();
  });
}
if (searchInput) {
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    render();
  });
}
if (sortSelect) {
  sortSelect.addEventListener("change", () => {
    sortBy = sortSelect.value;
    render();
  });
}
if (compactBtn) {
  compactBtn.addEventListener("click", () => {
    isCompact = !isCompact;
    localStorage.setItem(COMPACT_KEY, isCompact ? "1" : "0");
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
    tag: selectedTag,
    status: statusSelect ? statusSelect.value : "Draft",
    note: noteInput ? noteInput.value.trim() : "",
    createdAt: Date.now(),
  });
  save();
  render();
  input.value = "";
  if (noteInput) noteInput.value = "";
  updateCharCount();
  showToast("Хук сохранён");
}

if (form && input) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitHook();
  });
  input.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submitHook();
    }
  });
}

if (seedBtn) {
  seedBtn.addEventListener("click", () => {
    hooks.unshift({
      text: TEMPLATES.patch,
      tag: "TikTok",
      status: "Tested",
      note: "Patch breakdown sample",
      createdAt: Date.now(),
    });
    save();
    render();
    showToast("Пример загружен");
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
      .map((h, i) => `${i + 1}. [${h.tag} | ${h.status}]\n${h.text}${h.note ? `\nNote: ${h.note}` : ""}`)
      .join("\n\n");
    downloadFile(content, "hooks-backup.txt", "text/plain;charset=utf-8");
    showToast("TXT скачан");
  });
}

if (exportJsonBtn) {
  exportJsonBtn.addEventListener("click", () => {
    if (!hooks.length) return showToast("Список пуст");
    downloadFile(JSON.stringify(hooks, null, 2), "hooks-backup.json", "application/json;charset=utf-8");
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
      if (available === 0) {
        openModal();
        showToast("Лимит Free 5/5");
        return;
      }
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

function openModal() {
  if (!proModal) return;
  proModal.hidden = false;
  proModal.style.display = "flex";
}

function closeModal() {
  if (!proModal) return;
  proModal.hidden = true;
  proModal.style.display = "none";
}

if (proModal) closeModal();
if (proTrigger) proTrigger.addEventListener("click", openModal);
if (footerProBtn) footerProBtn.addEventListener("click", openModal);
if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
if (modalOkBtn) {
  modalOkBtn.addEventListener("click", () => {
    closeModal();
    showToast("Записали в планы PRO");
  });
}
if (proModal) {
  proModal.addEventListener("click", (e) => {
    if (e.target === proModal) closeModal();
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && proModal && !proModal.hidden) closeModal();
});

updateCharCount();
render();
