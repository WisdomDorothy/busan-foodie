// ── CONFIG ──────────────────────────────────────────────────
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxgjkn7Q9n-fyPvf0-cLjq2CV8OuVsP8FtEpBRmgRqrOEGPzLY0C0yPSXT02uI7Lx5c/exec";

// ── STATE ────────────────────────────────────────────────────
let entries = [];
let map = null;
let markersLayer = null;
let editingId = null; // null = 새 등록, string = 수정 중인 id

// ── INIT ─────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  loadEntries();
  initTabs();
  initForm();
});

// ── DATA LAYER ───────────────────────────────────────────────
function loadEntries() {
  // cp_all_entries 가 있으면 그걸 우선 사용 (수정/삭제 반영본)
  const all = localStorage.getItem("cp_all_entries");
  if (all) {
    entries = JSON.parse(all);
  } else {
    // 최초: 초기 데이터 + 개별 추가 데이터 합치기
    const local = JSON.parse(localStorage.getItem("culture_passport_entries") || "[]");
    entries = [...INITIAL_ENTRIES, ...local];
  }
  render();
  if (APPS_SCRIPT_URL) fetchFromSheets();
}

function persistAll() {
  localStorage.setItem("cp_all_entries", JSON.stringify(entries));
}

function saveEntry(entry) {
  entries.push(entry);
  persistAll();
  if (APPS_SCRIPT_URL) {
    fetch(APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify(entry) }).catch(() => {});
  }
}

function deleteEntry(id) {
  entries = entries.filter(e => e.id !== id);
  persistAll();
  render();
  if (APPS_SCRIPT_URL) {
    fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ _action: "delete", id }),
    }).catch(() => {});
  }
}

function updateEntry(id, updated) {
  const idx = entries.findIndex(e => e.id === id);
  if (idx === -1) return;
  // date가 undefined면 기존 값 유지
  if (updated.date === undefined) delete updated.date;
  entries[idx] = { ...entries[idx], ...updated };
  persistAll();
  render();
  if (APPS_SCRIPT_URL) {
    fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ _action: "update", ...entries[idx] }),
    }).catch(() => {});
  }
}

function fetchFromSheets() {
  fetch(APPS_SCRIPT_URL)
    .then(r => r.json())
    .then(json => {
      if (!json.success) return;
      const existingIds = new Set(entries.map(e => e.id).filter(Boolean));
      json.data.map(sheetRowToEntry).filter(Boolean).forEach(e => {
        if (!e.id || !existingIds.has(e.id)) entries.push(e);
      });
      persistAll();
      render();
    })
    .catch(() => {});
}

function sheetRowToEntry(row) {
  const code = (row["국가코드"] || "").trim().toUpperCase();
  if (!code) return null;
  return {
    id: row["id"] || null,
    name: row["이름"] || "",
    country: row["국가"] || "",
    code,
    flag: row["국기"] || codeToFlag(code),
    lat: (COUNTRY_COORDS[code] || [0, 0])[0],
    lng: (COUNTRY_COORDS[code] || [0, 0])[1],
    language: row["언어"] || "",
    region: row["거주지역"] || "",
    food: row["주식"] || "",
    greeting: row["인사말"] || "",
    countryReligion: row["나라 종교"] || "",
    personalReligion: row["본인 종교"] || "",
    travelTips: row["한국인 여행 꿀팁"] || "",
    date: row["날짜"] || "",
  };
}

// ── RENDER ───────────────────────────────────────────────────
function render() {
  document.getElementById("countryCount").textContent = entries.length;
  const unique = new Set(entries.map(e => e.code)).size;
  document.getElementById("stampCount").textContent =
    `${entries.length}번 인터뷰 · ${unique}개 나라`;
  renderStamps();
  if (map) renderMapPins();
}

function renderStamps() {
  const grid = document.getElementById("stampsGrid");
  grid.innerHTML = "";
  entries.forEach((e, i) => {
    const flag = e.flag || codeToFlag(e.code);
    const div = document.createElement("div");
    div.className = "stamp";
    div.style.animationDelay = `${i * 40}ms`;
    div.innerHTML = `
      <div class="stamp-inner">
        <div class="stamp-flag">${flag}</div>
        <div class="stamp-code">${e.code}</div>
      </div>
      <div class="stamp-label">${e.country}</div>
      ${e.name ? `<div class="stamp-name">${e.name}</div>` : ""}
    `;
    div.addEventListener("click", () => showDetail(e));
    grid.appendChild(div);
  });
}

// ── MAP ──────────────────────────────────────────────────────
function initMap() {
  if (map) return;
  map = L.map("worldMap", { zoomControl: true }).setView([20, 10], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
    maxZoom: 18,
  }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
  renderMapPins();
}

function renderMapPins() {
  markersLayer.clearLayers();
  const byCode = {};
  entries.forEach(e => {
    if (!byCode[e.code]) byCode[e.code] = [];
    byCode[e.code].push(e);
  });
  Object.values(byCode).forEach(group => {
    const e = group[0];
    const coords = COUNTRY_COORDS[e.code];
    if (!coords) return;
    const flag = e.flag || codeToFlag(e.code);
    const count = group.length;
    const icon = L.divIcon({
      className: "custom-marker",
      html: `
        <div class="marker-pin">
          <div class="marker-flag">${flag}</div>
        </div>
        ${count > 1 ? `<div class="marker-count">${count}</div>` : ""}
      `,
      iconSize: [36, 50],
      iconAnchor: [18, 36],
    });
    const marker = L.marker(coords, { icon })
      .addTo(markersLayer)
      .bindPopup(buildPopup(group), { maxWidth: 300 });
    marker.on("click", () => marker.openPopup());
  });
}

function buildPopup(group) {
  const e = group[0];
  const flag = e.flag || codeToFlag(e.code);
  const names = group.map(x => x.name).filter(Boolean);
  return `
    <div style="font-family:inherit;min-width:200px">
      <div style="font-size:2rem;text-align:center;margin-bottom:6px">${flag}</div>
      <h3 style="font-size:1rem;color:#1a2744;margin-bottom:4px;text-align:center">${e.country}</h3>
      ${group.length > 1 ? `<p style="text-align:center;font-size:.78rem;color:#888;margin-bottom:8px">${group.length}명 인터뷰</p>` : ""}
      ${names.length ? `<p style="font-size:.8rem;color:#555;margin-bottom:8px">👤 ${names.join(", ")}</p>` : ""}
      ${e.language ? `<div style="font-size:.8rem;color:#555;margin-bottom:4px">🗣 ${e.language}</div>` : ""}
      ${e.greeting ? `<div style="font-size:.8rem;color:#555;margin-bottom:4px">👋 ${e.greeting}</div>` : ""}
      ${e.food ? `<div style="font-size:.8rem;color:#555;margin-bottom:4px">🍚 ${e.food}</div>` : ""}
      <button onclick="showDetailById('${e.id}')" style="margin-top:8px;width:100%;padding:6px;background:#1a2744;color:white;border:none;border-radius:6px;cursor:pointer;font-size:.8rem">자세히 보기</button>
    </div>
  `;
}

// ── DETAIL MODAL ─────────────────────────────────────────────
function showDetail(e) {
  const flag = e.flag || codeToFlag(e.code);
  const modal = document.getElementById("detailModal");
  const content = document.getElementById("detailContent");

  const rows = [
    ["🗣 언어", e.language],
    ["📍 거주지역", e.region],
    ["🍚 주식", e.food],
    ["👋 인사말", e.greeting],
    ["⛪ 나라 종교", e.countryReligion],
    ["🙏 본인 종교", e.personalReligion],
  ].filter(([, v]) => v);

  content.innerHTML = `
    <div class="detail-header">
      <div class="detail-flag">${flag}</div>
      <div>
        <div class="detail-country">${e.country}</div>
        ${e.name ? `<div style="font-size:.9rem;color:#666;margin-top:3px">👤 ${e.name}</div>` : ""}
        <div class="detail-date">${e.date ? formatDate(e.date) : ""}</div>
      </div>
    </div>
    <div class="detail-grid">
      ${rows.map(([k, v]) => `
        <div class="detail-row">
          <div class="detail-key">${k}</div>
          <div class="detail-val">${v}</div>
        </div>
      `).join("")}
    </div>
    ${e.travelTips ? `
      <div style="margin-top:16px;font-size:.8rem;font-weight:600;color:#888;margin-bottom:6px">✈️ 한국인 여행 꿀팁</div>
      <div class="detail-tips">${e.travelTips}</div>
    ` : ""}
    <div class="detail-actions">
      <button class="detail-btn detail-btn--edit" onclick="openEditForm('${e.id}')">✏️ 수정</button>
      <button class="detail-btn detail-btn--delete" onclick="confirmDelete('${e.id}')">🗑 삭제</button>
    </div>
    <div class="detail-confirm-delete" id="confirmDelete-${e.id}" style="display:none">
      <p>정말 삭제할까요?</p>
      <div class="detail-confirm-btns">
        <button class="detail-btn detail-btn--cancel" onclick="cancelDelete('${e.id}')">취소</button>
        <button class="detail-btn detail-btn--confirm" onclick="doDelete('${e.id}')">삭제</button>
      </div>
    </div>
  `;
  modal.classList.add("open");
}

window.showDetailById = function(id) {
  const e = entries.find(x => x.id === id);
  if (e) showDetail(e);
};

window.confirmDelete = function(id) {
  document.getElementById(`confirmDelete-${id}`).style.display = "block";
};
window.cancelDelete = function(id) {
  document.getElementById(`confirmDelete-${id}`).style.display = "none";
};
window.doDelete = function(id) {
  document.getElementById("detailModal").classList.remove("open");
  deleteEntry(id);
  showToast("삭제했어요.");
};
window.openEditForm = function(id) {
  const e = entries.find(x => x.id === id);
  if (!e) return;
  document.getElementById("detailModal").classList.remove("open");
  openFormForEdit(e);
};

document.getElementById("closeDetailBtn").addEventListener("click", () => {
  document.getElementById("detailModal").classList.remove("open");
});
document.getElementById("detailModal").addEventListener("click", e => {
  if (e.target === e.currentTarget) e.currentTarget.classList.remove("open");
});

// ── FORM ─────────────────────────────────────────────────────
function initForm() {
  document.getElementById("openFormBtn").addEventListener("click", () => {
    editingId = null;
    setFormMode("new");
    document.getElementById("formModal").classList.add("open");
  });
  document.getElementById("closeFormBtn").addEventListener("click", closeForm);
  document.getElementById("cancelFormBtn").addEventListener("click", closeForm);
  document.getElementById("formModal").addEventListener("click", e => {
    if (e.target === e.currentTarget) closeForm();
  });
  document.getElementById("interviewForm").addEventListener("submit", handleSubmit);

  // datalist 채우기
  const datalist = document.getElementById("countryDatalist");
  COUNTRY_LIST.forEach(c => {
    c.ko.forEach(name => {
      const opt = document.createElement("option"); opt.value = name; datalist.appendChild(opt);
    });
    c.en.forEach(name => {
      const opt = document.createElement("option");
      opt.value = name.charAt(0).toUpperCase() + name.slice(1);
      datalist.appendChild(opt);
    });
  });

  // 국가명 → 코드·국기 자동완성
  const countryInput = document.querySelector("input[name='country']");
  countryInput.addEventListener("input", () => {
    const found = lookupCountry(countryInput.value.trim());
    if (found) {
      document.getElementById("autoCode").textContent = found.code;
      document.getElementById("autoFlag").textContent = codeToFlag(found.code);
      document.getElementById("autoInfo").style.display = "flex";
      countryInput.dataset.resolvedCode = found.code;
      countryInput.dataset.resolvedFlag = codeToFlag(found.code);
    } else {
      document.getElementById("autoInfo").style.display = "none";
      countryInput.dataset.resolvedCode = "";
      countryInput.dataset.resolvedFlag = "";
    }
  });
}

function setFormMode(mode) {
  const title = document.querySelector(".modal-title h2");
  const btnText = document.getElementById("submitBtnText");
  if (mode === "edit") {
    title.textContent = "인터뷰 수정";
    btnText.textContent = "저장하기 ✅";
  } else {
    title.textContent = "새 인터뷰 등록";
    btnText.textContent = "도장 찍기! 📮";
  }
}

function openFormForEdit(e) {
  editingId = e.id;
  setFormMode("edit");

  const form = document.getElementById("interviewForm");
  form.elements["name"].value = e.name || "";
  form.elements["metDate"].value = e.date ? e.date.slice(0, 10) : "";
  form.elements["country"].value = e.country || "";
  form.elements["language"].value = e.language || "";
  form.elements["region"].value = e.region || "";
  form.elements["food"].value = e.food || "";
  form.elements["greeting"].value = e.greeting || "";
  form.elements["countryReligion"].value = e.countryReligion || "";
  form.elements["personalReligion"].value = e.personalReligion || "";
  form.elements["travelTips"].value = e.travelTips || "";

  // 국가 코드/국기 세팅
  const countryInput = document.getElementById("countryInput");
  countryInput.dataset.resolvedCode = e.code || "";
  countryInput.dataset.resolvedFlag = e.flag || codeToFlag(e.code);
  if (e.code) {
    document.getElementById("autoCode").textContent = e.code;
    document.getElementById("autoFlag").textContent = e.flag || codeToFlag(e.code);
    document.getElementById("autoInfo").style.display = "flex";
  }

  document.getElementById("formModal").classList.add("open");
}

function closeForm() {
  document.getElementById("formModal").classList.remove("open");
  document.getElementById("interviewForm").reset();
  document.getElementById("autoInfo").style.display = "none";
  document.getElementById("formError").style.display = "none";
  editingId = null;
  setFormMode("new");
}

async function handleSubmit(ev) {
  ev.preventDefault();
  const data = Object.fromEntries(new FormData(ev.target));
  const countryInput = document.querySelector("input[name='country']");
  const code = (countryInput.dataset.resolvedCode || "").toUpperCase().trim();
  const flag = countryInput.dataset.resolvedFlag || "";

  if (!data.country) { showError("나라 이름을 입력해주세요."); return; }
  if (!code) { showError("나라를 목록에서 선택하거나 정확히 입력해주세요.\n예: 일본, 미국, Japan, USA"); return; }

  const coords = COUNTRY_COORDS[code] || [0, 0];
  const btn = document.getElementById("submitBtn");
  const btnText = document.getElementById("submitBtnText");
  btn.disabled = true;

  try {
    if (editingId) {
      // ── 수정 모드
      updateEntry(editingId, {
        name: data.name || "",
        country: data.country,
        code,
        flag: flag || codeToFlag(code),
        lat: coords[0], lng: coords[1],
        language: data.language || "",
        region: data.region || "",
        food: data.food || "",
        greeting: data.greeting || "",
        countryReligion: data.countryReligion || "",
        personalReligion: data.personalReligion || "",
        travelTips: data.travelTips || "",
        date: data.metDate ? new Date(data.metDate).toISOString() : undefined,
      });
      closeForm();
      showToast(`${flag || codeToFlag(code)} ${data.country} 수정 완료!`);
    } else {
      // ── 새 등록 모드
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: data.name || "",
        country: data.country,
        code,
        flag: flag || codeToFlag(code),
        lat: coords[0], lng: coords[1],
        language: data.language || "",
        region: data.region || "",
        food: data.food || "",
        greeting: data.greeting || "",
        countryReligion: data.countryReligion || "",
        personalReligion: data.personalReligion || "",
        travelTips: data.travelTips || "",
        date: data.metDate ? new Date(data.metDate).toISOString() : new Date().toISOString(),
      };
      saveEntry(entry);
      render();
      closeForm();
      showToast(`${entry.flag} ${entry.country} 도장 찍기 완료!`);
      if (map && COUNTRY_COORDS[code]) map.flyTo(COUNTRY_COORDS[code], 5, { duration: 1.5 });
    }
  } finally {
    btn.disabled = false;
    setFormMode(editingId ? "edit" : "new");
  }
}

function showError(msg) {
  const el = document.getElementById("formError");
  el.textContent = msg;
  el.style.display = "block";
}

// ── COUNTRY LOOKUP ────────────────────────────────────────────
function lookupCountry(val) {
  if (!val) return null;
  const v = val.trim().toLowerCase();
  return COUNTRY_LIST.find(c =>
    c.ko.some(n => n.toLowerCase() === v) ||
    c.en.some(n => n.toLowerCase() === v)
  ) || null;
}

// ── TABS ──────────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${tab}`).classList.add("active");
      if (tab === "map") setTimeout(initMap, 50);
    });
  });
}

// ── UTILS ─────────────────────────────────────────────────────
function codeToFlag(code) {
  if (!code || code.length !== 2) return "🏳️";
  return [...code.toUpperCase()].map(c => String.fromCodePoint(c.charCodeAt(0) + 127397)).join("");
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
  } catch { return iso; }
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3000);
}
