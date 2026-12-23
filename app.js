const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const list = document.querySelector("#hook-list");

const KEY = "hooks_v1";
const FREE_LIMIT = 5;

function loadHooks() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

let hooks = loadHooks();

function saveHooks() {
  try {
    localStorage.setItem(KEY, JSON.stringify(hooks));
  } catch {}
}

function render() {
  if (!list) return;
  list.innerHTML = "";

  hooks.forEach((text, index) => {
    const li = document.createElement("li");
    li.style.display = "flex";
    li.style.justifyContent = "space-between";
    li.style.gap = "8px";
    li.style.marginTop = "10px";

    const span = document.createElement("span");
    span.textContent = text;
    span.style.flex = "1";
    span.style.minWidth = "0";
    span.style.overflowWrap = "anywhere";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Удалить";
    delBtn.onclick = () => {
      hooks.splice(index, 1);
      saveHooks();
      render();
    };

    li.append(span, delBtn);
    list.append(li);
  });

  if (input) input.disabled = hooks.length >= FREE_LIMIT;
}

if (form && input) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (hooks.length >= FREE_LIMIT) return;
    const value = input.value.trim();
    if (!value) return;
    hooks.unshift(value);
    saveHooks();
    render();
    input.value = "";
  });
}

render();
