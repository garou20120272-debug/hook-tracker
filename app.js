const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const list = document.querySelector("#hook-list");
const appEl = document.querySelector(".app") || document.body;

const KEY = "hooks_v1";
const FREE_LIMIT = 5;

function loadHooks() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.map((x) => String(x)) : [];
  } catch {
    return [];
  }
}

let hooks = loadHooks();

const header = appEl.querySelector("h1");
const counter = document.createElement("span");
counter.className = "counter";
if (header) {
  header.append(counter);
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(hooks));
  } catch {
    // Игнорируем ошибку квоты/приватного режима, чтобы UI не падал
  }
}

function updateLimitUI() {
  const isFull = hooks.length >= FREE_LIMIT;
  counter.textContent = `Free: ${hooks.length}/${FREE_LIMIT}`;
  if (input) input.disabled = isFull;
  const submitBtn = form ? form.querySelector("button[type='submit']") : null;
  if (submitBtn) submitBtn.disabled = isFull;
}

function render() {
  if (!list) {
    updateLimitUI();
    return;
  }

  list.innerHTML = "";

  hooks.forEach((text, i) => {
    const li = document.createElement("li");
    li.className = "hook-item";

    const span = document.createElement("span");
    span.className = "hook-text";
    span.textContent = text;

    const actions = document.createElement("div");
    actions.className = "hook-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "secondary";
    copyBtn.textContent = "Копировать";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "Скопировано";
        setTimeout(() => {
          copyBtn.textContent = "Копировать";
        }, 1200);
      } catch {
        copyBtn.textContent = "Ошибка";
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "danger";
    delBtn.textContent = "Удалить";
    delBtn.addEventListener("click", () => {
      hooks.splice(i, 1);
      save();
      render();
    });

    actions.append(copyBtn, delBtn);
    li.append(span, actions);
    list.append(li);
  });

  updateLimitUI();
}

if (form && input) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (hooks.length >= FREE_LIMIT) return;

    const val = input.value.trim();
    if (!val) return;

    hooks.unshift(val);
    save();
    render();

    input.value = "";
    input.focus();
  });
}

render();
