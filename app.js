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
    li.style.gap = "8px";
    li.style.marginTop = "10px";

    const span = document.createElement("span");
    span.textContent = text;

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

    li.append(span, copyBtn, delBtn);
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