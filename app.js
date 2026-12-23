const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const list = document.querySelector("#hook-list");
const counterText = document.querySelector("#counter-text");

const KEY = "hooks_v1";
const FREE_LIMIT = 5;

function loadHooks() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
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

function updateUI() {
  const isFull = hooks.length >= FREE_LIMIT;
  if (counterText) {
    counterText.textContent = `FREE • ${hooks.length}/${FREE_LIMIT}`;
  }
  if (input) input.disabled = isFull;
  const submitBtn = form ? form.querySelector(".btn-add") : null;
  if (submitBtn) submitBtn.disabled = isFull;
}

function render() {
  if (!list) return;
  list.innerHTML = "";

  hooks.forEach((text, i) => {
    const li = document.createElement("li");
    li.className = "hook-card";

    const contentRow = document.createElement("div");
    contentRow.className = "hook-content-row";

    const textWrapper = document.createElement("div");
    textWrapper.className = "hook-text-wrapper";

    const span = document.createElement("span");
    span.className = "hook-text collapsed";
    span.textContent = text;

    textWrapper.appendChild(span);

    // Добавляем кнопку "Развернуть", только если текст реально длинный (>100 символов)
    if (text.length > 100) {
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "toggle-btn";
      toggleBtn.textContent = "Читать полностью";
      toggleBtn.onclick = () => {
        if (span.classList.contains("collapsed")) {
          span.classList.remove("collapsed");
          toggleBtn.textContent = "Свернуть";
        } else {
          span.classList.add("collapsed");
          toggleBtn.textContent = "Читать полностью";
        }
      };
      textWrapper.appendChild(toggleBtn);
    }

    const actions = document.createElement("div");
    actions.className = "hook-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-action btn-copy";
    copyBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
      Копировать
    `;
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.classList.add("copied");
        copyBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
          Скопировано!
        `;
        setTimeout(() => {
          copyBtn.classList.remove("copied");
          copyBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            Копировать
          `;
        }, 1500);
      } catch {}
    };

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-action btn-delete";
    delBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      Удалить
    `;
    delBtn.onclick = () => {
      hooks.splice(i, 1);
      save();
      render();
    };

    actions.append(copyBtn, delBtn);
    contentRow.append(textWrapper, actions);
    li.appendChild(contentRow);
    list.appendChild(li);
  });

  updateUI();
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
