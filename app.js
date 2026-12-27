(function () {
  var form = document.querySelector("#hook-form");
  var input = document.querySelector("#hook-input");
  var charCount = document.querySelector("#char-count");
  var toggleScriptBtn = document.querySelector("#toggle-script-fields");
  var scriptFields = document.querySelector("#script-fields");
  var bodyInput = document.querySelector("#body-input");
  var ctaInput = document.querySelector("#cta-input");
  var noteInput = document.querySelector("#note-input");
  var statusSelect = document.querySelector("#status-select");
  var statusFilter = document.querySelector("#status-filter");
  var searchInput = document.querySelector("#search-input");
  var sortSelect = document.querySelector("#sort-select");
  var compactBtn = document.querySelector("#compact-btn");

  var list = document.querySelector("#hook-list");
  var counterText = document.querySelector("#counter-text");
  var progressFill = document.querySelector("#progress-fill");
  var submitBtn = document.querySelector("#submit-btn");
  var emptyState = document.querySelector("#empty-state");
  var seedBtn = document.querySelector("#seed-btn");

  var exportTxtBtn = document.querySelector("#export-txt-btn");
  var exportJsonBtn = document.querySelector("#export-json-btn");
  var importJsonBtn = document.querySelector("#import-json-btn");
  var importFileInput = document.querySelector("#import-file-input");
  var toastEl = document.querySelector("#toast");

  var proModal = document.querySelector("#pro-modal");
  var proTrigger = document.querySelector("#pro-trigger");
  var footerProBtn = document.querySelector("#footer-pro-btn");
  var closeModalBtn = document.querySelector("#close-modal");
  var modalOkBtn = document.querySelector("#modal-ok");

  var KEY = "hooks_v1";
  var COMPACT_KEY = "hooks_compact_v1";
  var FREE_LIMIT = 100;

  var TEMPLATES = {
    patch30: {
      hook: "This tiny update just broke the meta - and nobody read the notes.",
      body: "Devs nerfed [weapon/feature] damage and slowed its cooldown. If you rely on cheap trades, adapt now.",
      cta: "Agree or cope? Comment below."
    },
    contrarian: {
      hook: "Stop copying viral formats. Do this in the first 3 seconds instead.",
      body: "Lead with the outcome or failure state before explaining [topic].",
      cta: "Save this for your next upload."
    },
    question: {
      hook: "Why did nobody warn you about this mistake before you posted?",
      body: "Most creators bury [topic] until second 15, after retention already dies.",
      cta: "Drop your niche below for a 3s rewrite."
    }
  };

  var STATUS_RANK = { Winner: 0, Tested: 1, Draft: 2 };

  var selectedTag = "TikTok";
  var activeFilter = "All";
  var activeStatus = "All";
  var searchQuery = "";
  var sortBy = "newest";
  var editingIndex = null;
  var isCompact = readStorage(COMPACT_KEY) === "1";

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return true;
    } catch (e) {
      return false;
    }
  }

  function normalizeItem(item, fallbackTs) {
    var ts = fallbackTs || Date.now();
    if (typeof item === "string") {
      return { text: item, body: "", cta: "", tag: "TikTok", status: "Draft", note: "", createdAt: ts };
    }
    var tag = item && (item.tag === "TikTok" || item.tag === "Shorts" || item.tag === "Reels" || item.tag === "Other") ? item.tag : "Other";
    var status = item && (item.status === "Draft" || item.status === "Tested" || item.status === "Winner") ? item.status : "Draft";
    return {
      text: String((item && item.text) || ""),
      body: String((item && item.body) || ""),
      cta: String((item && item.cta) || ""),
      tag: tag,
      status: status,
      note: String((item && item.note) || ""),
      createdAt: Number(item && item.createdAt) || ts
    };
  }

  function loadHooks() {
    try {
      var raw = readStorage(KEY);
      var parsed = JSON.parse(raw || "[]");
      if (Array.isArray(parsed)) {
        var res = [];
        for (var i = 0; i < parsed.length; i++) {
          var item = normalizeItem(parsed[i], Date.now() - i * 1000);
          if (item.text) res.push(item);
        }
        return res;
      }
    } catch (e) {}
    return [];
  }

  var hooks = loadHooks();

  function save() {
    if (!writeStorage(KEY, JSON.stringify(hooks))) {
      showToast("Storage error");
    }
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    setTimeout(function () {
      toastEl.classList.remove("show");
    }, 1500);
  }

  function fallbackCopy(text) {
    var helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    try {
      document.execCommand("copy");
    } catch (e) {}
    document.body.removeChild(helper);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function updateCharCount() {
    if (charCount && input) {
      charCount.textContent = String(input.value.length);
    }
  }

  function extractTokens(item) {
    var combined = item.text + "\n" + item.body + "\n" + item.cta;
    var matches = combined.match(/\[[^\]]+\]/g) || [];
    var unique = [];
    for (var i = 0; i < matches.length; i++) {
      if (unique.indexOf(matches[i]) === -1) unique.push(matches[i]);
    }
    return unique;
  }

  function applyTokens(text, values) {
    var out = text;
    var keys = Object.keys(values);
    for (var i = 0; i < keys.length; i++) {
      var token = keys[i];
      var val = values[token];
      if (val && val.trim()) {
        out = out.split(token).join(val.trim());
      }
    }
    return out;
  }

  function updateUI() {
    var count = hooks.length;
    var isFull = count >= FREE_LIMIT;
    if (counterText) counterText.textContent = "VAULT • " + count + "/" + FREE_LIMIT;
    if (progressFill) progressFill.style.width = Math.min(100, (count / FREE_LIMIT) * 100) + "%";
    if (input) input.disabled = isFull;
    if (bodyInput) bodyInput.disabled = isFull;
    if (ctaInput) ctaInput.disabled = isFull;
    if (noteInput) noteInput.disabled = isFull;
    if (submitBtn) submitBtn.disabled = isFull;
    if (compactBtn) compactBtn.classList.toggle("active", isCompact);
    if (document.body) document.body.classList.toggle("compact-mode", isCompact);
  }

  function getSortedEntries() {
    var q = searchQuery.trim().toLowerCase();
    var entries = [];
    for (var i = 0; i < hooks.length; i++) {
      var item = hooks[i];
      var tagOk = activeFilter === "All" || item.tag === activeFilter;
      var statusOk = activeStatus === "All" || item.status === activeStatus;
      if (!tagOk || !statusOk) continue;
      if (q) {
        var match =
          item.text.toLowerCase().indexOf(q) !== -1 ||
          item.body.toLowerCase().indexOf(q) !== -1 ||
          item.cta.toLowerCase().indexOf(q) !== -1 ||
          item.tag.toLowerCase().indexOf(q) !== -1 ||
          item.note.toLowerCase().indexOf(q) !== -1;
        if (!match) continue;
      }
      entries.push({ item: item, idx: i });
    }

    entries.sort(function (a, b) {
      if (sortBy === "oldest") return a.item.createdAt - b.item.createdAt;
      if (sortBy === "status") return (STATUS_RANK[a.item.status] || 9) - (STATUS_RANK[b.item.status] || 9);
      if (sortBy === "tag") return a.item.tag.localeCompare(b.item.tag);
      return b.item.createdAt - a.item.createdAt;
    });

    return entries;
  }

  function render() {
    if (!list) return;
    list.innerHTML = "";

    var visible = getSortedEntries();
    if (emptyState) emptyState.hidden = hooks.length > 0;

    for (var i = 0; i < visible.length; i++) {
      (function (entry) {
        var item = entry.item;
        var idx = entry.idx;

        var li = document.createElement("li");
        li.className = "hook-card";

        var hasScript = Boolean(item.body || item.cta);
        var tokens = extractTokens(item);
        var tokenValues = {};

        var badges = document.createElement("div");
        badges.className = "badges";

        var tagBadge = document.createElement("span");
        tagBadge.className = "hook-tag tag-" + item.tag.toLowerCase();
        tagBadge.textContent = item.tag;

        var statusBadge = document.createElement("span");
        statusBadge.className = "status-pill status-" + item.status.toLowerCase();
        statusBadge.textContent = item.status;

        badges.appendChild(tagBadge);
        badges.appendChild(statusBadge);
        if (hasScript) {
          var scriptPill = document.createElement("span");
          scriptPill.className = "script-pill";
          scriptPill.textContent = "30s Script";
          badges.appendChild(scriptPill);
        }
        li.appendChild(badges);

        if (editingIndex === idx) {
          var editHook = document.createElement("textarea");
          editHook.value = item.text;
          var editBody = document.createElement("textarea");
          editBody.value = item.body;
          editBody.placeholder = "Body (3-22s)...";
          var editCta = document.createElement("input");
          editCta.type = "text";
          editCta.className = "note-input";
          editCta.value = item.cta;
          editCta.placeholder = "CTA (22-30s)...";
          var editNote = document.createElement("input");
          editNote.type = "text";
          editNote.className = "note-input";
          editNote.value = item.note;
          editNote.placeholder = "Note...";

          var editMetaRow = document.createElement("div");
          editMetaRow.className = "picker-group";

          var editTag = document.createElement("select");
          editTag.className = "select-control";
          ["TikTok", "Shorts", "Reels", "Other"].forEach(function (t) {
            var opt = document.createElement("option");
            opt.value = t;
            opt.textContent = t;
            opt.selected = item.tag === t;
            editTag.appendChild(opt);
          });

          var editStatus = document.createElement("select");
          editStatus.className = "select-control";
          ["Draft", "Tested", "Winner"].forEach(function (s) {
            var opt = document.createElement("option");
            opt.value = s;
            opt.textContent = s;
            opt.selected = item.status === s;
            editStatus.appendChild(opt);
          });

          editMetaRow.appendChild(editTag);
          editMetaRow.appendChild(editStatus);
          li.appendChild(editHook);
          li.appendChild(editBody);
          li.appendChild(editCta);
          li.appendChild(editNote);
          li.appendChild(editMetaRow);

          var editActions = document.createElement("div");
          editActions.className = "hook-actions";

          var saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "btn-action btn-copy";
          saveBtn.textContent = "Save";
          saveBtn.onclick = function () {
            var val = editHook.value.trim();
            if (!val) return;
            hooks[idx] = {
              text: val,
              body: editBody.value.trim(),
              cta: editCta.value.trim(),
              note: editNote.value.trim(),
              tag: editTag.value,
              status: editStatus.value,
              createdAt: hooks[idx].createdAt
            };
            editingIndex = null;
            save();
            render();
            showToast("Saved");
          };

          var cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "btn-action";
          cancelBtn.textContent = "Cancel";
          cancelBtn.onclick = function () {
            editingIndex = null;
            render();
          };

          editActions.appendChild(saveBtn);
          editActions.appendChild(cancelBtn);
          li.appendChild(editActions);
        } else {
          var p = document.createElement("p");
          p.className = "hook-text collapsed";
          p.textContent = item.text;
          li.appendChild(p);

          var scriptBox = null;
          if (hasScript && !isCompact) {
            scriptBox = document.createElement("div");
            scriptBox.className = "script-blocks";
            scriptBox.hidden = true;
            if (item.body) {
              var b = document.createElement("div");
              var bStrong = document.createElement("strong");
              bStrong.textContent = "Body: ";
              b.appendChild(bStrong);
              b.appendChild(document.createTextNode(item.body));
              scriptBox.appendChild(b);
            }
            if (item.cta) {
              var c = document.createElement("div");
              var cStrong = document.createElement("strong");
              cStrong.textContent = "CTA: ";
              c.appendChild(cStrong);
              c.appendChild(document.createTextNode(item.cta));
              scriptBox.appendChild(c);
            }
            li.appendChild(scriptBox);
          }

          if (tokens.length && !isCompact) {
            var tokensBar = document.createElement("div");
            tokensBar.className = "tokens-bar";
            tokens.forEach(function (tok) {
              var wrap = document.createElement("label");
              wrap.className = "token-field";
              var span = document.createElement("span");
              span.textContent = tok;
              var field = document.createElement("input");
              field.type = "text";
              field.className = "token-input";
              field.placeholder = "value...";
              field.oninput = function () {
                tokenValues[tok] = field.value;
              };
              wrap.appendChild(span);
              wrap.appendChild(field);
              tokensBar.appendChild(wrap);
            });
            li.appendChild(tokensBar);
          }

          if (item.note && !isCompact) {
            var noteEl = document.createElement("div");
            noteEl.className = "hook-note";
            noteEl.textContent = item.note;
            li.appendChild(noteEl);
          }

          if (item.text.length > 95 || item.text.indexOf("\n") !== -1 || hasScript) {
            var toggleBtn = document.createElement("button");
            toggleBtn.type = "button";
            toggleBtn.className = "toggle-btn";
            toggleBtn.textContent = hasScript ? "Show script" : "Read more";
            toggleBtn.onclick = function () {
              var isCollapsed = p.classList.toggle("collapsed");
              if (scriptBox) scriptBox.hidden = isCollapsed;
              toggleBtn.textContent = !isCollapsed ? "Collapse" : hasScript ? "Show script" : "Read more";
            };
            li.appendChild(toggleBtn);
          }

          var actions = document.createElement("div");
          actions.className = "hook-actions";

          var copyHookBtn = document.createElement("button");
          copyHookBtn.type = "button";
          copyHookBtn.className = "btn-action btn-copy";
          copyHookBtn.textContent = "Copy Hook";
          copyHookBtn.onclick = function () {
            copyText(applyTokens(item.text, tokenValues)).then(function () {
              showToast("Hook copied");
            });
          };
          actions.appendChild(copyHookBtn);

          if (hasScript) {
            var copyScriptBtn = document.createElement("button");
            copyScriptBtn.type = "button";
            copyScriptBtn.className = "btn-action btn-copy-script";
            copyScriptBtn.textContent = "Copy Script";
            copyScriptBtn.onclick = function () {
              var parts = ["Hook: " + applyTokens(item.text, tokenValues)];
              if (item.body) parts.push("Body: " + applyTokens(item.body, tokenValues));
              if (item.cta) parts.push("CTA: " + applyTokens(item.cta, tokenValues));
              copyText(parts.join("\n")).then(function () {
                showToast("Script copied");
              });
            };
            actions.appendChild(copyScriptBtn);
          }

          var editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "btn-action";
          editBtn.textContent = "Edit";
          editBtn.onclick = function () {
            editingIndex = idx;
            render();
          };

          var dupBtn = document.createElement("button");
          dupBtn.type = "button";
          dupBtn.className = "btn-action";
          dupBtn.textContent = "Duplicate";
          dupBtn.onclick = function () {
            if (hooks.length >= FREE_LIMIT) {
              openModal();
              return;
            }
            hooks.unshift({
              text: hooks[idx].text,
              body: hooks[idx].body,
              cta: hooks[idx].cta,
              tag: hooks[idx].tag,
              status: "Draft",
              note: hooks[idx].note,
              createdAt: Date.now()
            });
            save();
            render();
            showToast("Duplicated");
          };

          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn-action btn-delete";
          delBtn.textContent = "Delete";
          delBtn.onclick = function () {
            hooks.splice(idx, 1);
            editingIndex = null;
            save();
            render();
            showToast("Deleted");
          };

          actions.appendChild(editBtn);
          actions.appendChild(dupBtn);
          actions.appendChild(delBtn);
          li.appendChild(actions);
        }

        list.appendChild(li);
      })(visible[i]);
    }

    updateUI();
  }

  if (toggleScriptBtn && scriptFields) {
    toggleScriptBtn.addEventListener("click", function () {
      scriptFields.hidden = !scriptFields.hidden;
      toggleScriptBtn.classList.toggle("active", !scriptFields.hidden);
    });
  }

  var templateChips = document.querySelectorAll(".template-chip");
  for (var t = 0; t < templateChips.length; t++) {
    templateChips[t].addEventListener("click", function () {
      if (!input || input.disabled) return;
      var tpl = TEMPLATES[this.getAttribute("data-template")];
      if (!tpl) return;
      input.value = tpl.hook;
      if (bodyInput) bodyInput.value = tpl.body || "";
      if (ctaInput) ctaInput.value = tpl.cta || "";
      if (scriptFields && (tpl.body || tpl.cta)) {
        scriptFields.hidden = false;
        if (toggleScriptBtn) toggleScriptBtn.classList.add("active");
      }
      updateCharCount();
      input.focus();
    });
  }

  var tagChips = document.querySelectorAll("#tag-picker .tag-chip");
  for (var g = 0; g < tagChips.length; g++) {
    tagChips[g].addEventListener("click", function () {
      for (var k = 0; k < tagChips.length; k++) tagChips[k].classList.remove("active");
      this.classList.add("active");
      selectedTag = this.getAttribute("data-tag");
    });
  }

  var filterChips = document.querySelectorAll("#filter-bar .filter-chip");
  for (var f = 0; f < filterChips.length; f++) {
    filterChips[f].addEventListener("click", function () {
      for (var k = 0; k < filterChips.length; k++) filterChips[k].classList.remove("active");
      this.classList.add("active");
      activeFilter = this.getAttribute("data-filter");
      render();
    });
  }

  if (input) input.addEventListener("input", updateCharCount);
  if (statusFilter) statusFilter.addEventListener("change", function () { activeStatus = statusFilter.value; render(); });
  if (searchInput) searchInput.addEventListener("input", function () { searchQuery = searchInput.value; render(); });
  if (sortSelect) sortSelect.addEventListener("change", function () { sortBy = sortSelect.value; render(); });
  if (compactBtn) {
    compactBtn.addEventListener("click", function () {
      isCompact = !isCompact;
      writeStorage(COMPACT_KEY, isCompact ? "1" : "0");
      render();
    });
  }

  function submitHook() {
    if (!input) return;
    if (hooks.length >= FREE_LIMIT) {
      openModal();
      return;
    }
    var val = input.value.trim();
    if (!val) return;
    hooks.unshift({
      text: val,
      body: bodyInput ? bodyInput.value.trim() : "",
      cta: ctaInput ? ctaInput.value.trim() : "",
      tag: selectedTag,
      status: statusSelect ? statusSelect.value : "Draft",
      note: noteInput ? noteInput.value.trim() : "",
      createdAt: Date.now()
    });
    save();
    render();
    input.value = "";
    if (bodyInput) bodyInput.value = "";
    if (ctaInput) ctaInput.value = "";
    if (noteInput) noteInput.value = "";
    updateCharCount();
    showToast("Saved");
  }

  if (form && input) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submitHook();
    });
    input.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        submitHook();
      }
    });
  }

  if (seedBtn) {
    seedBtn.addEventListener("click", function () {
      var tpl = TEMPLATES.patch30;
      hooks.unshift({
        text: tpl.hook,
        body: tpl.body,
        cta: tpl.cta,
        tag: "Shorts",
        status: "Tested",
        note: "30s sample",
        createdAt: Date.now()
      });
      save();
      render();
      showToast("Sample added");
    });
  }

  function downloadFile(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (exportTxtBtn) {
    exportTxtBtn.addEventListener("click", function () {
      if (!hooks.length) { showToast("Empty"); return; }
      var lines = [];
      for (var i = 0; i < hooks.length; i++) {
        var h = hooks[i];
        lines.push((i + 1) + ". [" + h.tag + " | " + h.status + "]\nHook: " + h.text + (h.body ? "\nBody: " + h.body : "") + (h.cta ? "\nCTA: " + h.cta : "") + (h.note ? "\nNote: " + h.note : ""));
      }
      downloadFile(lines.join("\n\n"), "hooks-backup.txt", "text/plain;charset=utf-8");
    });
  }

  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", function () {
      if (!hooks.length) { showToast("Empty"); return; }
      downloadFile(JSON.stringify(hooks, null, 2), "hooks-backup.json", "application/json;charset=utf-8");
    });
  }

  if (importJsonBtn && importFileInput) {
    importJsonBtn.addEventListener("click", function () {
      importFileInput.click();
    });
    importFileInput.addEventListener("change", function () {
      var file = importFileInput.files && importFileInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || "[]"));
          if (!Array.isArray(parsed)) return;
          var imported = [];
          for (var i = 0; i < parsed.length; i++) {
            var norm = normalizeItem(parsed[i], Date.now() - i * 1000);
            if (norm.text) imported.push(norm);
          }
          var available = Math.max(0, FREE_LIMIT - hooks.length);
          if (!available) { openModal(); return; }
          hooks = imported.slice(0, available).concat(hooks);
          save();
          render();
          showToast("Imported");
        } catch (e) {
          showToast("Bad JSON");
        } finally {
          importFileInput.value = "";
        }
      };
      reader.readAsText(file);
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
  if (modalOkBtn) modalOkBtn.addEventListener("click", closeModal);
  if (proModal) {
    proModal.addEventListener("click", function (e) {
      if (e.target === proModal) closeModal();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && proModal && !proModal.hidden) closeModal();
  });

  updateCharCount();
  render();
})();
