const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const list = document.querySelector("#hook-list");
const counterText = document.querySelector("#counter-text");
const progressFill = document.querySelector("#progress-fill");
const submitBtn = document.querySelector("#submit-btn");
const emptyState = document.querySelector("#empty-state");
const seedBtn = document.querySelector("#seed-btn");
const exportBtn = document.querySelector("#export-btn");
const toastEl = document.querySelector("#toast");

const proModal = document.querySelector("#pro-modal");
const proTrigger = document.querySelector("#pro-trigger");
const footerProBtn = document.querySelector("#footer-pro-btn");
const closeModalBtn = document.querySelector("#close-modal");
const modalOkBtn = document.querySelector("#modal-ok");

const KEY = "hooks_v1";
const FREE_LIMIT = 5;

let selectedTag = "TikTok";
let activeFilter = "All";
let editingIndex = null;

function normalizeItem(item) {
  if (typeof item === "string") {
    return { text: item, tag: "TikTok" };
  }
  return {
    text: String(item?.text || ""),
    tag: String(item?.tag || "TikTok"),
  };
}

function loadHooks() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.map(normalizeItem).filter((h) => h.text) : [];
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

function updateUI() {
  const count = hooks.length;
  const isFull = count >= FREE_LIMIT;
  if (counterText) {
    counterText.textContent = `FREE • ${count}/${FREE_LIMIT}`;
  }
  if (progressFill) {
    progressFill.style.width = `${Math.min(100, (count / FREE_LIMIT) * 100)}%`;
  }
  if (input) input.disabled = isFull;
  if (submitBtn) submitBtn.disabled = isFull;
}

function render() {
  if (!list) return;
  list.innerHTML = "";

  const visible = hooks
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => activeFilter === "All" || item.tag === activeFilter);

  if (emptyState) {
    emptyState.hidden = hooks.length > 0;
  }

  visible.forEach(({ item, idx }) => {
    const li = document.createElement("li");
    li.className = "hook-card";

    const meta = document.createElement("div");
    meta.className = "card-meta";
    const tagBadge = document.createElement("span");
    tagBadge.className = "hook-tag";
    tagBadge.textContent = item.tag;
    meta.appendChild(tagBadge);
    li.appendChild(meta);

    if (editingIndex === idx) {
      const editArea = document.createElement("textarea");
      editArea.value = item.text;
      li.appendChild(editArea);

      const editActions = document.createElement("div");
      editActions.className = "hook-actions";

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn-action btn-copy";
      saveBtn.textContent = "Сохранить";
      saveBtn.onclick = () => {
        const val = editArea.value.trim();
        if (!val) return;
        hooks[idx].text = val;
        editingIndex = null;
        save();
        render();
        showToast("Сохранено");
      };

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn-action";
      cancelBtn.textContent = "Отмена";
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

      if (item.text.length > 100 || item.text.includes("\n")) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "toggle-btn";
        toggleBtn.textContent = "Читать полностью";
        toggleBtn.onclick = () => {
          const isCollapsed = p.classList.toggle("collapsed");
          toggleBtn.textContent = isCollapsed ? "Читать полностью" : "Свернуть";
        };
        li.appendChild(toggleBtn);
      }

      const actions = document.createElement("div");
      actions.className = "hook-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn-action btn-copy";
      copyBtn.textContent = "Копировать";
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(item.text);
          copyBtn.classList.add("copied");
          copyBtn.textContent = "Готово";
          showToast("Скопировано в буфер");
          setTimeout(() => {
            copyBtn.classList.remove("copied");
            copyBtn.textContent = "Копировать";
          }, 1200);
        } catch {
          showToast("Не удалось скопировать");
        }
      };

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-action btn-edit";
      editBtn.textContent = "Править";
      editBtn.onclick = () => {
        editingIndex = idx;
        render();
      };

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-action btn-delete";
      delBtn.textContent = "Удалить";
      delBtn.onclick = () => {
        hooks.splice(idx, 1);
        editingIndex = null;
        save();
        render();
        showToast("Удалено");
      };

      actions.append(copyBtn, editBtn, delBtn);
      li.appendChild(actions);
    }

    list.appendChild(li);
  });

  updateUI();
}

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

if (form && input) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (hooks.length >= FREE_LIMIT) {
      openModal();
      return;
    }
    const val = input.value.trim();
    if (!val) return;
    hooks.unshift({ text: val, tag: selectedTag });
    save();
    render();
    input.value = "";
    showToast("Хук добавлен");
  });
}

if (seedBtn) {
  seedBtn.addEventListener("click", () => {
    hooks.unshift({
      text: "This tiny update just broke the meta — and nobody read the notes.",
      tag: "Shorts",
    });
    save();
    render();
    showToast("Пример добавлен");
  });
}

if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    if (!hooks.length) {
      showToast("Список пуст");
      return;
    }
    const content = hooks.map((h, i) => `${i + 1}. [${h.tag}]\n${h.text}`).join("\n\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hooks-backup.txt";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Файл скачан");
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
    showToast("Записали в планы Pro");
  });
}

if (proModal) {
  proModal.addEventListener("click", (e) => {
    if (e.target === proModal) closeModal();
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && proModal && !proModal.hidden) {
    closeModal();
  }
});

render();
