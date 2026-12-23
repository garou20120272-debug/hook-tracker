const form = document.querySelector("#hook-form");
const input = document.querySelector("#hook-input");
const list = document.querySelector("#hook-list");

const KEY = "hooks_v1";
const FREE_LIMIT = 5;
let hooks = JSON.parse(localStorage.getItem(KEY) || "[]");

const header = document.querySelector("h1");
const counter = document.createElement("span");
counter.style.marginLeft = "12px";
counter.style.fontSize = "16px";
counter.style.color = "#9ca3af";
if (header) header.append(counter);

function save() {
  localStorage.setItem(KEY, JSON.stringify(hooks));
}

function render() {
  counter.textContent = `Free: ${hooks.length}/${FREE_LIMIT}`;
  list.innerHTML = "";

  hooks.forEach((text, i) => {
    const li = document.createElement("li");
    li.style.display = "flex";
    li.style.justifyContent = "space-between";
    li.style.alignItems = "center";
    li.style.gap = "12px";
    li.style.marginTop = "10px";

    const span = document.createElement("span");
    span.textContent = text;
    span.style.flex = "1";
    span.style.minWidth = "0";
    span.style.overflowWrap = "anywhere";
    span.style.wordBreak = "break-word";

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "6px";
    actions.style.flexShrink = "0";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "Копировать";
    copyBtn.onclick = () => navigator.clipboard?.writeText(text);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Удалить";
    delBtn.onclick = () => {
      hooks.splice(i, 1);
      save();
      render();
    };

    actions.append(copyBtn, delBtn);
    li.append(span, actions);
    list.append(li);
  });

  const locked = hooks.length >= FREE_LIMIT;
  input.disabled = locked;
  form.querySelector("button[type='submit']").disabled = locked;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (hooks.length >= FREE_LIMIT) return;
  const val = input.value.trim();
  if (!val) return;
  hooks.unshift(val);
  save();
  render();
  input.value = "";
});

render(); 
#hook-list {
  list-style: none;
  padding: 0;
  margin: 16px 0 0;
}

#hook-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  margin-top: 10px;
  border-radius: 10px;
  background: #161b22;
  overflow: hidden;
  max-width: 100%;
  box-sizing: border-box;
}

#hook-list li > span:first-child {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

#hook-list li > div {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}
