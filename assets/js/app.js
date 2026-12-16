/* مكتبة التميز — منطق الموقع (Vanilla JS، بدون خادم)
   التعديلات من لوحة التحكم تُحفظ في localStorage في متصفح
   الزائر فقط. لجعلها دائمة على GitHub Pages صدّرها JSON
   من لوحة التحكم والصقها في assets/js/data.js */

const STORE_KEY = "tamayoz_data_v1";

function clone(o){ return JSON.parse(JSON.stringify(o)); }
function loadData(){
  try{
    const saved = localStorage.getItem(STORE_KEY);
    if(saved){ const p = JSON.parse(saved); if(p && p.library) return p; }
  }catch(e){}
  return clone(DEFAULT_DATA);
}
function saveData(){ localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
let data = loadData();
let activeField = data.researchFields[0] ? data.researchFields[0].id : null;

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function uid(p){ return p + Date.now().toString(36) + Math.floor(Math.random()*999); }

/* ---------- التنقل بين الواجهات ---------- */
$$(".tab-btn").forEach(b => b.addEventListener("click", () => {
  $$(".tab-btn").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  $$(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + b.dataset.view).classList.add("active");
  window.scrollTo({top:0, behavior:"smooth"});
}));

/* ---------- واجهة العملاء ---------- */
function renderCustomers(){
  $("#lib-name").textContent = data.library.name;
  $("#lib-slogan").textContent = data.library.slogan;
  $("#lib-manager").textContent = data.library.manager;
  $("#lib-phone").textContent = data.library.phone;
  const call = $("#call-btn"); call.href = "tel:" + data.library.phoneIntl; call.textContent = "اتصال: " + data.library.phone;
  const wa = $("#wa-btn"); wa.href = data.library.whatsapp;

  const wrap = $("#workers-grid");
  wrap.innerHTML = data.workers.map(w => {
    const photo = w.photo
      ? `<img src="${esc(w.photo)}" alt="${esc(w.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
      : "";
    const ph = `<div class="avatar-placeholder" style="display:${w.photo ? "none" : "flex"}">${esc((w.name||"؟").trim().charAt(0))}</div>`;
    return `<article class="card worker-card ${w.head ? "head" : ""}">
      ${photo}${ph}
      <h3>${esc(w.name)}</h3>
      <p>${esc(w.role)}</p>
      ${w.head ? '<span class="badge">على رأس العاملين</span>' : ""}
      ${w.placeholder ? '<span class="badge placeholder">بطاقة فارغة — تُملأ لاحقاً</span>' : ""}
    </article>`;
  }).join("");
}

/* ---------- واجهة العمال: الأبحاث ---------- */
function renderFields(){
  const wrap = $("#field-chips");
  wrap.innerHTML = data.researchFields.map(f =>
    `<button class="chip ${f.id===activeField ? "active" : ""}" data-field="${f.id}">${esc(f.name)}</button>`
  ).join("");
  wrap.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => { activeField = c.dataset.field; renderFields(); renderResearchFiles(); }));
}
function renderResearchFiles(){
  const field = data.researchFields.find(f => f.id === activeField);
  $("#active-field-name").textContent = field ? field.name : "";
  const files = data.researchFiles.filter(f => f.fieldId === activeField);
  const list = $("#research-files");
  list.innerHTML = files.length ? files.map(f => `
    <li><span><span class="title">${esc(f.name)}</span><br><span class="meta">${esc(f.notes||"")}</span></span>
    <span>${f.link ? `<a class="btn btn-blue btn-small" href="${esc(f.link)}" target="_blank" rel="noopener">فتح / تنزيل</a>` : ""}
    <button class="btn btn-danger btn-small" data-del-research="${f.id}">حذف</button></span></li>`).join("")
  : `<li class="empty">لا توجد ملفات بعد في هذا المجال — أضف ملفاتك من هنا</li>`;
  list.querySelectorAll("[data-del-research]").forEach(b => b.addEventListener("click", () => {
    data.researchFiles = data.researchFiles.filter(x => x.id !== b.dataset.delResearch);
    saveData(); renderResearchFiles();
  }));
}
$("#research-file-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#rf-name").value.trim(), link = $("#rf-link").value.trim(), notes = $("#rf-notes").value.trim();
  if(!name || !activeField) return;
  data.researchFiles.push({ id: uid("rf"), fieldId: activeField, name, link, notes });
  saveData(); e.target.reset(); renderResearchFiles();
});

/* ---------- الملفات + CV ---------- */
function renderFileList(el, items, delAttr){
  el.innerHTML = items.length ? items.map(f => `
    <li><span><span class="title">${esc(f.name)}</span><br><span class="meta">${esc(f.notes||"")}</span></span>
    <span>${f.link ? `<a class="btn btn-blue btn-small" href="${esc(f.link)}" target="_blank" rel="noopener">فتح / تنزيل</a>` : ""}
    <button class="btn btn-danger btn-small" data-del="${f.id}" data-kind="${delAttr}">حذف</button></span></li>`).join("")
  : `<li class="empty">لا توجد ملفات بعد — أضف ملفاتك من هنا</li>`;
  el.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => {
    if(b.dataset.kind === "file") data.files = data.files.filter(x => x.id !== b.dataset.del);
    else data.cvFiles = data.cvFiles.filter(x => x.id !== b.dataset.del);
    saveData(); renderFiles();
  }));
}
function renderFiles(){
  renderFileList($("#general-files"), data.files, "file");
  renderFileList($("#cv-files"), data.cvFiles, "cv");
}
$("#general-file-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#gf-name").value.trim(), link = $("#gf-link").value.trim(), notes = $("#gf-notes").value.trim();
  if(!name) return;
  data.files.push({ id: uid("gf"), name, link, notes }); saveData(); e.target.reset(); renderFiles();
});
$("#cv-file-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#cv-name").value.trim(), link = $("#cv-link").value.trim(), notes = $("#cv-notes").value.trim();
  if(!name) return;
  data.cvFiles.push({ id: uid("cv"), name, link, notes }); saveData(); e.target.reset(); renderFiles();
});

/* ---------- روابط مستخدمة باستمرار ---------- */
function renderLinks(){
  const el = $("#frequent-links");
  el.innerHTML = data.frequentLinks.length ? data.frequentLinks.map(l => `
    <li><span><span class="title">${esc(l.title)}</span><br><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.url)}</a></span>
    <button class="btn btn-danger btn-small" data-del-link="${l.id}">حذف</button></li>`).join("")
  : `<li class="empty">لا توجد روابط بعد — أضف أول رابط تستخدمه باستمرار من هنا</li>`;
  el.querySelectorAll("[data-del-link]").forEach(b => b.addEventListener("click", () => {
    data.frequentLinks = data.frequentLinks.filter(x => x.id !== b.dataset.delLink);
    saveData(); renderLinks();
  }));
}
$("#link-form").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#link-title").value.trim(), url = $("#link-url").value.trim();
  if(!title || !url) return;
  data.frequentLinks.push({ id: uid("lk"), title, url }); saveData(); e.target.reset(); renderLinks();
});

/* ---------- مواقع مساعدة ---------- */
function renderTools(){
  $("#helpful-tools").innerHTML = data.helpfulTools.map(t => `
    <li><span><span class="title">${esc(t.name)}</span><br><span class="meta">${esc(t.desc)}</span></span>
    <a class="btn btn-blue btn-small" href="${esc(t.url)}" target="_blank" rel="noopener">فتح الموقع</a></li>`).join("");
}

/* ---------- تعليمات تقنية ---------- */
function renderGuides(){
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
  $$("#guides-list form").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const g = data.guides.find(x => x.id === f.dataset.guide);
    const input = f.querySelector("input");
    if(!g || !input.value.trim()) return;
    g.steps.push({ text: input.value.trim(), placeholder: false });
    saveData(); renderGuides();
  }));
}

/* ---------- لوحة التحكم ---------- */
function renderControl(){
  $("#cp-name").value = data.library.name;
  $("#cp-phone").value = data.library.phone;
  $("#cp-owner").value = data.library.owner;

  $("#cp-workers").innerHTML = data.workers.map(w => `
    <li><span><span class="title">${esc(w.name)}</span> — <span class="meta">${esc(w.role)}${w.placeholder ? " (بطاقة فارغة)" : ""}${w.head ? " — على رأس العاملين" : ""}</span></span>
    <button class="btn btn-danger btn-small" data-del-worker="${w.id}">حذف</button></li>`).join("");
  $("#cp-workers").querySelectorAll("[data-del-worker]").forEach(b => b.addEventListener("click", () => {
    data.workers = data.workers.filter(x => x.id !== b.dataset.delWorker);
    saveData(); renderAll();
  }));

  $("#cp-fields").innerHTML = data.researchFields.map(f => `
    <li><span class="title">${esc(f.name)}</span>
    <button class="btn btn-danger btn-small" data-del-field="${f.id}">حذف</button></li>`).join("");
  $("#cp-fields").querySelectorAll("[data-del-field]").forEach(b => b.addEventListener("click", () => {
    data.researchFields = data.researchFields.filter(x => x.id !== b.dataset.delField);
    if(activeField === b.dataset.delField) activeField = data.researchFields[0]?.id || null;
    saveData(); renderAll();
  }));
}
$("#cp-library-form").addEventListener("submit", e => {
  e.preventDefault();
  data.library.name = $("#cp-name").value.trim() || data.library.name;
  data.library.phone = $("#cp-phone").value.trim() || data.library.phone;
  data.library.phoneIntl = "+2" + data.library.phone.replace(/^0/, "");
  data.library.whatsapp = "https://wa.me/2" + data.library.phone.replace(/^0/, "");
  data.library.owner = $("#cp-owner").value.trim() || data.library.owner;
  saveData(); renderAll(); alert("تم حفظ بيانات المكتبة في هذا المتصفح.");
});
$("#cp-worker-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#cpw-name").value.trim(), role = $("#cpw-role").value.trim(), photo = $("#cpw-photo").value.trim();
  if(!name) return;
  data.workers.push({ id: uid("w"), name, role: role || "عامل بالمكتبة", photo, head: false, placeholder: false });
  saveData(); e.target.reset(); renderAll();
});
$("#cp-field-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#cpf-name").value.trim(); if(!name) return;
  data.researchFields.push({ id: uid("f"), name }); saveData(); e.target.reset(); renderAll();
});
$("#export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "tamayoz-data.json"; a.click();
  URL.revokeObjectURL(a.href);
});
$("#reset-btn").addEventListener("click", () => {
  if(!confirm("سيتم مسح كل التعديلات المحفوظة في هذا المتصفح والعودة لبيانات data.js الأصلية. متأكد؟")) return;
  localStorage.removeItem(STORE_KEY); data = loadData();
  activeField = data.researchFields[0]?.id || null; renderAll();
});

/* ---------- تشغيل أولي ---------- */
function renderAll(){
  renderCustomers(); renderFields(); renderResearchFiles(); renderFiles(); renderLinks(); renderTools(); renderGuides(); renderControl();
  $("#footer-credit").innerHTML = `برمجة وتصميم ${esc(data.library.creditName)} — <a href="tel:+201026829385">${esc(data.library.creditPhone)}</a>`;
  $("#footer-phone").textContent = data.library.phone;
}
renderAll();
