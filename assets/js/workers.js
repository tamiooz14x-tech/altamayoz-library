// واجهة العمال — بوابة كلمة سر العمال + تحديث لحظي من Firebase.
// كلمة السر نفسها ليست في الكود إطلاقاً — تُقرأ من Firebase
// في المسار /settings/workersPasscode، ويحددها المدير من لوحة التحكم.
// لا يوجد أي رمز افتراضي في الكود.
// القواعد الجديدة تشترط تسجيل دخول لقراءة /settings والكتابة في
// /library، لذلك نوقع الدخول مجهولاً أولاً (signInAnonymously)
// قبل أي قراءة أو كتابة.
import { db, ref, get, onValue, ensureAnonymousAuth } from "./firebase.js";
import { listenLibrary, saveLibrary, esc, uid, $, $$ } from "./common.js";

let data = null;
let activeField = null;

const gateEl = $("#gate");
const contentEl = $("#workers-content");
const gateMsg = $("#gate-msg");

function showGate(message) {
  gateEl.style.display = "block";
  contentEl.style.display = "none";
  if (message) gateMsg.textContent = message;
}
function unlock() {
  sessionStorage.setItem("tamayoz_workers_unlocked", "1");
  gateEl.style.display = "none";
  contentEl.style.display = "block";
  startListening();
}

async function checkPasscode() {
  // أولاً: تسجيل دخول مجهول — بدونه ترفض القواعد الجديدة
  // قراءة /settings/workersPasscode وأي كتابة في /library.
  try {
    await ensureAnonymousAuth();
  } catch (e) {
    console.error(e);
    showGate("تعذر تسجيل الدخول إلى Firebase — تحقق من الإنترنت ثم أعد المحاولة.");
    return;
  }
  // إذا سبق فتح البوابة في هذه الجلسة، لا تطلبها مجدداً.
  if (sessionStorage.getItem("tamayoz_workers_unlocked") === "1") {
    unlock();
    return;
  }
  try {
    const snap = await get(ref(db, "settings/workersPasscode"));
    const saved = snap.exists() ? String(snap.val() || "").trim() : "";
    if (!saved) {
      showGate("لم تُضبط كلمة سر العمال بعد — اطلبها من الإدارة");
      $("#gate-form").style.display = "none";
      $("#gate-notset").style.display = "block";
      return;
    }
    window.__workersPasscode = saved;
    showGate("");
    $("#gate-form").style.display = "block";
    $("#gate-notset").style.display = "none";
  } catch (e) {
    console.error(e);
    if (e && e.code === "PERMISSION_DENIED") {
      showGate("لا صلاحية لقراءة كلمة السر — تأكد من تسجيل الدخول ثم أعد المحاولة.");
    } else {
      showGate("تعذر الوصول إلى Firebase — تحقق من الإنترنت ثم أعد المحاولة.");
    }
  }
}

$("#gate-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const entered = $("#gate-passcode").value.trim();
  if (entered && entered === window.__workersPasscode) {
    gateMsg.textContent = "";
    unlock();
  } else {
    gateMsg.textContent = "كلمة السر غير صحيحة — حاول مرة أخرى.";
  }
});
$("#gate-retry").addEventListener("click", () => {
  $("#gate-form").style.display = "block";
  $("#gate-notset").style.display = "none";
  checkPasscode();
});

let listening = false;
function startListening() {
  if (listening) return;
  listening = true;
  listenLibrary((d) => {
    data = d;
    if (!activeField) activeField = d.researchFields[0]?.id || null;
    renderAll();
  }, (connected, hasData) => {
    const el = $("#live-status");
    if (!el) return;
    el.textContent = connected
      ? (hasData ? "● متصل — تحديث لحظي" : "● متصل — لا توجد بيانات بعد في Firebase")
      : "● غير متصل — تحقق من الإنترنت";
    el.className = "live-dot " + (connected ? "ok" : "bad");
  });
}

/* ---------- العرض ---------- */
function renderFields() {
  const wrap = $("#field-chips");
  wrap.innerHTML = data.researchFields.map(f =>
    `<button class="chip ${f.id === activeField ? "active" : ""}" data-field="${f.id}">${esc(f.name)}</button>`
  ).join("");
  wrap.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => {
    activeField = c.dataset.field; renderFields(); renderResearchFiles();
  }));
}
function renderResearchFiles() {
  const field = data.researchFields.find(f => f.id === activeField);
  $("#active-field-name").textContent = field ? field.name : "";
  const files = data.researchFiles.filter(f => f.fieldId === activeField);
  const list = $("#research-files");
  list.innerHTML = files.length ? files.map(f => `
    <li><span><span class="title">${esc(f.name)}</span><br><span class="meta">${esc(f.notes || "")}</span></span>
    <span>${f.link ? `<a class="btn btn-blue btn-small" href="${esc(f.link)}" target="_blank" rel="noopener">فتح / تنزيل</a>` : ""}
    <button class="btn btn-danger btn-small" data-del-research="${f.id}">حذف</button></span></li>`).join("")
    : `<li class="empty">لا توجد ملفات بعد في هذا المجال — أضف ملفاتك من هنا</li>`;
  list.querySelectorAll("[data-del-research]").forEach(b => b.addEventListener("click", async () => {
    data.researchFiles = data.researchFiles.filter(x => x.id !== b.dataset.delResearch);
    await saveLibrary(data);
  }));
}
function renderFileList(el, items, kind) {
  el.innerHTML = items.length ? items.map(f => `
    <li><span><span class="title">${esc(f.name)}</span><br><span class="meta">${esc(f.notes || "")}</span></span>
    <span>${f.link ? `<a class="btn btn-blue btn-small" href="${esc(f.link)}" target="_blank" rel="noopener">فتح / تنزيل</a>` : ""}
    <button class="btn btn-danger btn-small" data-del="${f.id}" data-kind="${kind}">حذف</button></span></li>`).join("")
    : `<li class="empty">لا توجد ملفات بعد — أضف ملفاتك من هنا</li>`;
  el.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", async () => {
    if (b.dataset.kind === "file") data.files = data.files.filter(x => x.id !== b.dataset.del);
    else data.cvFiles = data.cvFiles.filter(x => x.id !== b.dataset.del);
    await saveLibrary(data);
  }));
}
function renderFiles() {
  renderFileList($("#general-files"), data.files, "file");
  renderFileList($("#cv-files"), data.cvFiles, "cv");
}
function renderLinks() {
  const el = $("#frequent-links");
  el.innerHTML = data.frequentLinks.length ? data.frequentLinks.map(l => `
    <li><span><span class="title">${esc(l.title)}</span><br><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.url)}</a></span>
    <button class="btn btn-danger btn-small" data-del-link="${l.id}">حذف</button></li>`).join("")
    : `<li class="empty">لا توجد روابط بعد — أضف أول رابط تستخدمه باستمرار من هنا</li>`;
  el.querySelectorAll("[data-del-link]").forEach(b => b.addEventListener("click", async () => {
    data.frequentLinks = data.frequentLinks.filter(x => x.id !== b.dataset.delLink);
    await saveLibrary(data);
  }));
}
function renderTools() {
  $("#helpful-tools").innerHTML = data.helpfulTools.map(t => `
    <li><span><span class="title">${esc(t.name)}</span><br><span class="meta">${esc(t.desc)}</span></span>
    <a class="btn btn-blue btn-small" href="${esc(t.url)}" target="_blank" rel="noopener">فتح الموقع</a></li>`).join("");
}
function renderGuides() {
  $("#guides-list").innerHTML = data.guides.map(g => `
    <article class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">${esc(g.title)}</h3>
      <p>${esc(g.intro)}</p>
      <ol class="steps">${g.steps.map(s => `<li class="${s.placeholder ? "placeholder" : ""}">${esc(s.text)}</li>`).join("")}</ol>
      <form class="add-form" data-guide="${g.id}">
        <input type="text" placeholder="أضف خطوة جديدة…" required>
        <button class="btn btn-blue btn-small" type="submit">إضافة خطوة</button>
      </form>
    </article>`).join("");
  $$("#guides-list form").forEach(f => f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const g = data.guides.find(x => x.id === f.dataset.guide);
    const input = f.querySelector("input");
    if (!g || !input.value.trim()) return;
    g.steps.push({ text: input.value.trim(), placeholder: false });
    await saveLibrary(data);
  }));
}
function renderAll() {
  $("#lib-name-small").textContent = data.library.name;
  renderFields(); renderResearchFiles(); renderFiles(); renderLinks(); renderTools(); renderGuides();
  $("#footer-credit").innerHTML = `برمجة وتصميم ${esc(data.library.creditName)} — <a href="tel:+201026829385">${esc(data.library.creditPhone)}</a>`;
  $("#footer-phone").textContent = data.library.phone;
}

/* ---------- نماذج الإضافة (تكتب في Firebase فوراً) ---------- */
$("#research-file-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#rf-name").value.trim(), link = $("#rf-link").value.trim(), notes = $("#rf-notes").value.trim();
  if (!name || !activeField) return;
  data.researchFiles.push({ id: uid("rf"), fieldId: activeField, name, link, notes });
  await saveLibrary(data); e.target.reset();
});
$("#general-file-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#gf-name").value.trim(), link = $("#gf-link").value.trim(), notes = $("#gf-notes").value.trim();
  if (!name) return;
  data.files.push({ id: uid("gf"), name, link, notes });
  await saveLibrary(data); e.target.reset();
});
$("#cv-file-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#cv-name").value.trim(), link = $("#cv-link").value.trim(), notes = $("#cv-notes").value.trim();
  if (!name) return;
  data.cvFiles.push({ id: uid("cv"), name, link, notes });
  await saveLibrary(data); e.target.reset();
});
$("#link-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("#link-title").value.trim(), url = $("#link-url").value.trim();
  if (!title || !url) return;
  data.frequentLinks.push({ id: uid("lk"), title, url });
  await saveLibrary(data); e.target.reset();
});

checkPasscode();
