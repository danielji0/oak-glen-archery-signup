/* ============================================================
   Oak Glen Archery — Front-end logic
   - Populates dropdowns from config.js
   - Submits to the Google Apps Script endpoint
   - Tracks multiple signups per device (localStorage)
   - Allows Edit / Cancel for each signup on this device
   ============================================================ */

(function () {
  "use strict";

  var STORAGE_KEY = "oakGlenArcherySignup_v2";
  var STORAGE_KEY_V1 = "oakGlenArcherySignup_v1";

  // --- element handles ---
  var el = {
    form:            document.getElementById("signupForm"),
    formCard:        document.getElementById("formCard"),
    formTitle:       document.getElementById("formTitle"),
    formSub:         document.getElementById("formSub"),
    hubCard:         document.getElementById("hubCard"),
    loadingCard:     document.getElementById("loadingCard"),
    activity:        document.getElementById("activity"),
    ageGroup:        document.getElementById("ageGroup"),
    locality:        document.getElementById("locality"),
    fullName:        document.getElementById("fullName"),
    submitBtn:       document.getElementById("submitBtn"),
    backToHubBtn:    document.getElementById("backToHubBtn"),
    errorBox:        document.getElementById("errorBox"),
    signupList:      document.getElementById("signupList"),
    signUpAnotherBtn: document.getElementById("signUpAnotherBtn"),
    hubMsg:          document.getElementById("hubMsg"),
  };

  // ---------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function fillSelect(select, values, keepPlaceholder) {
    var ph = keepPlaceholder ? select.querySelector("option[disabled]") : null;
    select.innerHTML = "";
    if (ph) select.appendChild(ph);
    values.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v;
      o.textContent = v;
      select.appendChild(o);
    });
  }

  function parseName(full) {
    var parts = full.trim().replace(/\s+/g, " ").split(" ");
    var first = parts.shift() || "";
    var last = parts.join(" ");
    return { first: first, last: last };
  }

  function loadAll() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
      var legacy = localStorage.getItem(STORAGE_KEY_V1);
      if (legacy) {
        var rec = JSON.parse(legacy);
        if (rec && rec.id) {
          var migrated = [rec];
          saveAll(migrated);
          localStorage.removeItem(STORAGE_KEY_V1);
          return migrated;
        }
      }
    } catch (e) { /* ignore */ }
    return [];
  }

  function saveAll(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function findById(id) {
    return loadAll().filter(function (r) { return r.id === id; })[0] || null;
  }

  function upsertRecord(record) {
    var all = loadAll();
    var idx = all.findIndex(function (r) { return r.id === record.id; });
    if (idx === -1) all.push(record);
    else all[idx] = record;
    saveAll(all);
    return all;
  }

  function removeRecord(id) {
    var all = loadAll().filter(function (r) { return r.id !== id; });
    saveAll(all);
    return all;
  }

  function show(card) {
    [el.formCard, el.hubCard, el.loadingCard].forEach(function (c) {
      c.classList.add("hidden");
    });
    card.classList.remove("hidden");
  }

  function showError(msg) {
    el.errorBox.textContent = msg;
    el.errorBox.classList.remove("hidden");
  }
  function hideError() { el.errorBox.classList.add("hidden"); }

  function hideHubMsg() {
    el.hubMsg.classList.add("hidden");
    el.hubMsg.textContent = "";
  }

  function configReady() {
    return CONFIG.ENDPOINT &&
           CONFIG.ENDPOINT.indexOf("PASTE_YOUR") === -1 &&
           CONFIG.ENDPOINT.indexOf("script.google.com") !== -1;
  }

  function ageGroupOptions() {
    return CONFIG.AGE_GROUPS || CONFIG.GRADES || [];
  }

  // POST to Apps Script. Uses text/plain to avoid a CORS preflight
  // (Apps Script doesn't answer OPTIONS requests).
  function postToBackend(payload) {
    return fetch(CONFIG.ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
    }).then(function (r) { return r.json(); });
  }

  // ---------------------------------------------------------
  // Hub view — list of signups on this device
  // ---------------------------------------------------------
  function renderHub() {
    hideHubMsg();
    var records = loadAll();
    el.signupList.innerHTML = "";

    records.forEach(function (rec) {
      var item = document.createElement("article");
      item.className = "signup-item";
      item.dataset.id = rec.id;

      var summary = document.createElement("div");
      summary.className = "summary";
      var dl = document.createElement("dl");
      [
        ["Name", (rec.firstName + " " + rec.lastName).trim()],
        ["Activity", rec.activity],
        ["Age group", rec.grade],
        ["Locality", rec.locality],
      ].forEach(function (pair) {
        var dt = document.createElement("dt");
        var dd = document.createElement("dd");
        dt.textContent = pair[0];
        dd.textContent = pair[1];
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      summary.appendChild(dl);
      item.appendChild(summary);

      var actions = document.createElement("div");
      actions.className = "btn-row signup-item-actions";

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-gold";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", function () { prefillForm(rec); });

      var cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-danger";
      cancelBtn.textContent = "Cancel Reservation";
      cancelBtn.addEventListener("click", function () { cancelSignup(rec.id, cancelBtn, editBtn); });

      actions.appendChild(editBtn);
      actions.appendChild(cancelBtn);
      item.appendChild(actions);

      el.signupList.appendChild(item);
    });

    show(el.hubCard);
  }

  function prefillForm(rec) {
    el.activity.value = rec.activity;
    el.fullName.value = (rec.firstName + " " + rec.lastName).trim();
    el.ageGroup.value = rec.grade;
    el.locality.value = rec.locality;
    el.form.dataset.editId = rec.id;
    el.formTitle.textContent = "Edit signup";
    el.formSub.textContent = "Update this camper's details.";
    el.submitBtn.textContent = "Update response";
    el.backToHubBtn.classList.remove("hidden");
    hideError();
    show(el.formCard);
  }

  function showNewForm() {
    el.form.reset();
    el.form.dataset.editId = "";
    el.formTitle.textContent = "Sign up for Archery";
    el.formSub.textContent = "Fill out one form per camper.";
    el.submitBtn.textContent = "Sign me up";
    el.backToHubBtn.classList.toggle("hidden", loadAll().length === 0);
    hideError();
    show(el.formCard);
  }

  function setSubmitting(on, label) {
    el.submitBtn.disabled = on;
    el.submitBtn.innerHTML = on
      ? '<span class="spinner"></span>' + (label || "Sending…")
      : (el.form.dataset.editId ? "Update response" : "Sign me up");
  }

  // ---------------------------------------------------------
  // Submit (create or update)
  // ---------------------------------------------------------
  el.form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideError();

    if (!configReady()) {
      showError("This form isn't connected to its database yet. (Set CONFIG.ENDPOINT in config.js.)");
      return;
    }

    var fullName = el.fullName.value.trim();
    if (!el.activity.value || !fullName || !el.ageGroup.value || !el.locality.value) {
      showError("Please fill out every field.");
      return;
    }
    if (fullName.split(/\s+/).length < 2) {
      showError("Please enter your first and last name.");
      return;
    }

    var name = parseName(fullName);
    var editId = el.form.dataset.editId;
    var existing = editId ? findById(editId) : null;
    var isEdit = !!existing;

    var record = {
      id:        isEdit ? existing.id : uuid(),
      token:     isEdit ? existing.token : uuid(),
      firstName: name.first,
      lastName:  name.last,
      activity:  el.activity.value,
      grade:     el.ageGroup.value,
      locality:  el.locality.value,
    };

    var payload = {
      action:    isEdit ? "update" : "create",
      id:        record.id,
      token:     record.token,
      firstName: record.firstName,
      lastName:  record.lastName,
      activity:  record.activity,
      grade:     record.grade,
      locality:  record.locality,
    };

    setSubmitting(true, isEdit ? "Updating…" : "Signing up…");

    postToBackend(payload)
      .then(function (res) {
        if (!res || res.status !== "ok") {
          throw new Error((res && res.message) || "Server rejected the request.");
        }
        upsertRecord(record);
        el.form.dataset.editId = "";
        window.location.href = "roster.html";
      })
      .catch(function (err) {
        showError("Sorry — we couldn't save that. " + (err.message || "Please try again.") +
                  " (Check your connection.)");
      })
      .finally(function () { setSubmitting(false); });
  });

  // ---------------------------------------------------------
  // Cancel / delete
  // ---------------------------------------------------------
  function cancelSignup(id, cancelBtn, editBtn) {
    var rec = findById(id);
    if (!rec) return;
    var name = (rec.firstName + " " + rec.lastName).trim();
    if (!window.confirm("Cancel reservation for " + name + "? This removes their signup.")) return;

    cancelBtn.disabled = true;
    editBtn.disabled = true;
    cancelBtn.innerHTML = '<span class="spinner"></span>Removing…';

    postToBackend({ action: "delete", id: rec.id, token: rec.token })
      .then(function (res) {
        if (!res || res.status !== "ok") {
          throw new Error((res && res.message) || "Server rejected the request.");
        }
        var remaining = removeRecord(id);
        if (remaining.length) renderHub();
        else showNewForm();
      })
      .catch(function (err) {
        el.hubMsg.textContent = "Couldn't cancel: " + (err.message || "try again.");
        el.hubMsg.classList.remove("hidden");
      })
      .finally(function () {
        cancelBtn.disabled = false;
        editBtn.disabled = false;
        cancelBtn.textContent = "Cancel Reservation";
      });
  }

  el.signUpAnotherBtn.addEventListener("click", showNewForm);
  el.backToHubBtn.addEventListener("click", function () {
    el.form.dataset.editId = "";
    renderHub();
  });

  // ---------------------------------------------------------
  // Init
  // ---------------------------------------------------------
  function init() {
    fillSelect(el.activity, CONFIG.ACTIVITIES, false);
    fillSelect(el.ageGroup, ageGroupOptions(), true);
    fillSelect(el.locality, CONFIG.LOCALITIES, true);

    var records = loadAll();
    if (window.location.hash === "#manage" && records.length) {
      renderHub();
    } else {
      showNewForm();
    }
  }

  init();
})();
