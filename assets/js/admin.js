// لوحة التحكم — دخول إجباري عبر Firebase Authentication (إيميل + باسورد).
// لا يوجد أي يوزرنيم أو باسورد مكتوب في أي ملف من ملفات المشروع.
// حساب المدير يُنشأ من Firebase Console > Authentication > Add user.
// إن لم يوجد حساب بعد، تظهر رسالة واضحة بذلك.
import {
  auth, db, ref, get, set,
  signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "./firebase.js";
import { listenLibrary, saveLibrary, seedIfEmpty, esc, uid, $, $$ } from "./common.js";

let data = null;
let activeField = null;

const loginBox = $("#login-box");
const panel = $("#admin-panel");
const loginMsg = $("#login-msg");

onAuthStateChanged(auth, (user) => {
  if (user) {
    $("#admin-email-label").textContent = "مسجَّل دخولك باسم: " + user.email;
    loginBox.style.display = "none";
    panel.style.display = "block";
    startListening();
  } else {
    loginBox.style.display = "block";
    panel.style.display = "none";
  }
});

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("#login-email").value.trim();
  const password = $("#login-password").value;
  loginMsg.textContent = "جارٍ تسجيل الدخول…";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    loginMsg.textContent = "";
  } catch (err) {
    console.error(err);
    if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
      loginMsg.textContent = "لم يتم إنشاء حساب المدير بعد — أنشئه من Firebase Console > Authentication > Add user، أو من لوحة التحكم بعد إنشاء أول حساب. (تأكد أيضاً من صحة الإيميل وكلمة السر).";
    } else if (err.code === "auth/invalid-email") {
      loginMsg.textContent = "صيغة الإيميل غير صحيحة.";
    } else if (err.code === "auth/too-many-requests") {
      loginMsg.textContent = "محاولات كثيرة فاشلة — انتظر قليلاً ثم حاول مجدداً.";
    } else {
      loginMsg.textContent = "تعذر تسجيل الدخول — تحقق من الإنترنت ومن بيانات الدخول ثم حاول مجدداً.";
    }
  }
});

$("#logout-btn").addEventListener("click", async () => {
  await signOut(auth);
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
      ? (hasData ? "● متصل — تحديث لحظي" : "● متصل — لا توجد بيانات بعد في Firebase، استخدم زر النشر بالأسفل")
      : "● غير متصل — تحقق من الإنترنت";
    el.className = "live-dot " + (connected ? "ok" : "bad");
  });
  loadPasscode();
}

async function loadPasscode() {
  try {
    const snap = await get(ref(db, "settings/workersPasscode"));
    $("#workers-passcode").value = snap.exists() ? String(snap.val() || "") : "";
    $("#passcode-state").textContent = snap.exists() && snap.val()
      ? "كلمة سر العمال مضبوطة حالياً."
      : "لم تُضبط كلمة سر العمال بعد — حددها هنا ليستطيع العمال الدخول.";
  } catch (e) { console.error(e); }
}

$("#passcode-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = $("#workers-passcode").value.trim();
  if (!v) { $("#passcode-state").textContent = "اكتب كلمة سر أولاً."; return; }
  await set(ref(db, "settings/workersPasscode"), v);
  $("#passcode-state").textContent = "تم حفظ كلمة سر العمال — أخبر بها العمال فقط.";
});

$("#seed-btn").addEventListener("click", async () => {
  const created = await seedIfEmpty();
  $("#seed-msg").textContent = created
    ? "تم نشر البيانات الأولية إلى Firebase."
    : "توجد بيانات بالفعل في Firebase — لم يتم استبدالها.";
});

/* ---------- العرض والتحرير (كل حفظ يكتب في Firebase فوراً) ---------- */
function renderAll() {
  $("#cp-name").value = data.library.name;
  $("#cp-phone").value = data.library.phone;
  $("#cp-owner").value = data.library.owner;

  $("#cp-workers").innerHTML = data.workers.map(w => `
    <li><span><span class="title">${esc(w.name)}</span> — <span class="meta">${esc(w.role)}${w.placeholder ? " (بطاقة فارغة)" : ""}${w.head ? " — على رأس العاملين" : ""}</span></span>
    <button class="btn btn-danger btn-small" data-del-worker="${w.id}">حذف</button></li>`).join("");
  $("#cp-workers").querySelectorAll("[data-del-worker]").forEach(b => b.addEventListener("click", async () => {
    data.workers = data.workers.filter(x => x.id !== b.dataset.delWorker);
    await saveLibrary(data);
  }));

  $("#cp-fields").innerHTML = data.researchFields.map(f => `
    <li><span class="title">${esc(f.name)}</span>
    <button class="btn btn-danger btn-small" data-del-field="${f.id}">حذف</button></li>`).join("");
  $("#cp-fields").querySelectorAll("[data-del-field]").forEach(b => b.addEventListener("click", async () => {
    data.researchFields = data.researchFields.filter(x => x.id !== b.dataset.delField);
    if (activeField === b.dataset.delField) activeField = data.researchFields[0]?.id || null;
    await saveLibrary(data);
  }));

  $("#cp-tools").innerHTML = data.helpfulTools.map((t, i) => `
    <li><span><span class="title">${esc(t.name)}</span><br><a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.url)}</a></span>
    <button class="btn btn-danger btn-small" data-del-tool="${i}">حذف</button></li>`).join("");
  $("#cp-tools").querySelectorAll("[data-del-tool]").forEach(b => b.addEventListener("click", async () => {
    data.helpfulTools.splice(Number(b.dataset.delTool), 1);
    await saveLibrary(data);
  }));

  $("#cp-links").innerHTML = data.frequentLinks.length ? data.frequentLinks.map(l => `
    <li><span><span class="title">${esc(l.title)}</span><br><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.url)}</a></span>
    <button class="btn btn-danger btn-small" data-del-link="${l.id}">حذف</button></li>`).join("")
    : `<li class="empty">لا توجد روابط بعد</li>`;
  $("#cp-links").querySelectorAll("[data-del-link]").forEach(b => b.addEventListener("click", async () => {
    data.frequentLinks = data.frequentLinks.filter(x => x.id !== b.dataset.delLink);
    await saveLibrary(data);
  }));

  $("#cp-guides").innerHTML = data.guides.map(g => `
    <li><span><span class="title">${esc(g.title)}</span><br><span class="meta">${g.steps.length} خطوة</span></span>
    <button class="btn btn-danger btn-small" data-del-guide="${g.id}">حذف</button></li>`).join("");
  $("#cp-guides").querySelectorAll("[data-del-guide]").forEach(b => b.addEventListener("click", async () => {
    data.guides = data.guides.filter(x => x.id !== b.dataset.delGuide);
    await saveLibrary(data);
  }));

  $("#cp-research-count").textContent = `ملفات أبحاث: ${data.researchFiles.length} — ملفات عامة: ${data.files.length} — ملفات CV: ${data.cvFiles.length}`;
  $("#footer-credit").innerHTML = `برمجة وتصميم ${esc(data.library.creditName)} — <a href="tel:+201026829385">${esc(data.library.creditPhone)}</a>`;
  $("#footer-phone").textContent = data.library.phone;
}

$("#cp-library-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  data.library.name = $("#cp-name").value.trim() || data.library.name;
  data.library.phone = $("#cp-phone").value.trim() || data.library.phone;
  data.library.phoneIntl = "+2" + data.library.phone.replace(/^0/, "");
  data.library.whatsapp = "https://wa.me/2" + data.library.phone.replace(/^0/, "");
  data.library.owner = $("#cp-owner").value.trim() || data.library.owner;
  await saveLibrary(data);
  alert("تم حفظ بيانات المكتبة في Firebase — وستظهر لحظياً للعملاء والعمال.");
});
$("#cp-worker-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#cpw-name").value.trim(), role = $("#cpw-role").value.trim(), photo = $("#cpw-photo").value.trim();
  if (!name) return;
  data.workers.push({ id: uid("w"), name, role: role || "عامل بالمكتبة", photo, head: false, placeholder: false });
  await saveLibrary(data); e.target.reset();
});
$("#cp-field-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#cpf-name").value.trim(); if (!name) return;
  data.researchFields.push({ id: uid("f"), name });
  await saveLibrary(data); e.target.reset();
});
$("#cp-link-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("#cpl-title").value.trim(), url = $("#cpl-url").value.trim();
  if (!title || !url) return;
  data.frequentLinks.push({ id: uid("lk"), title, url });
  await saveLibrary(data); e.target.reset();
});
$("#cp-tool-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#cpt-name").value.trim(), url = $("#cpt-url").value.trim(), desc = $("#cpt-desc").value.trim();
  if (!name || !url) return;
  data.helpfulTools.push({ name, desc, url });
  await saveLibrary(data); e.target.reset();
});
$("#cp-guide-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("#cpg-title").value.trim(), intro = $("#cpg-intro").value.trim(), firstStep = $("#cpg-step").value.trim();
  if (!title) return;
  data.guides.push({ id: uid("g"), title, intro: intro || "", steps: firstStep ? [{ text: firstStep, placeholder: false }] : [] });
  await saveLibrary(data); e.target.reset();
});
$("#export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "tamayoz-data.json"; a.click();
  URL.revokeObjectURL(a.href);
});
