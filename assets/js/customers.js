// واجهة العملاء — قراءة فقط، وتحديث لحظي من Firebase.
import { listenLibrary, esc, $ } from "./common.js";

function renderCustomers(data) {
  $("#lib-name").textContent = data.library.name;
  $("#lib-slogan").textContent = data.library.slogan;
  $("#lib-manager").textContent = data.library.manager;
  $("#lib-phone").textContent = data.library.phone;
  const call = $("#call-btn");
  call.href = "tel:" + data.library.phoneIntl;
  call.textContent = "اتصال: " + data.library.phone;
  $("#wa-btn").href = data.library.whatsapp;

  const wrap = $("#workers-grid");
  wrap.innerHTML = data.workers.map(w => {
    const photo = w.photo
      ? `<img src="${esc(w.photo)}" alt="${esc(w.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
      : "";
    const ph = `<div class="avatar-placeholder" style="display:${w.photo ? "none" : "flex"}">${esc((w.name || "؟").trim().charAt(0))}</div>`;
    return `<article class="card worker-card ${w.head ? "head" : ""}">
      ${photo}${ph}
      <h3>${esc(w.name)}</h3>
      <p>${esc(w.role)}</p>
      ${w.head ? '<span class="badge">على رأس العاملين</span>' : ""}
      ${w.placeholder ? '<span class="badge placeholder">بطاقة فارغة — تُملأ لاحقاً</span>' : ""}
    </article>`;
  }).join("");

  $("#footer-credit").innerHTML = `برمجة وتصميم ${esc(data.library.creditName)} — <a href="tel:+201026829385">${esc(data.library.creditPhone)}</a>`;
  $("#footer-phone").textContent = data.library.phone;
}

function setLive(connected, hasData) {
  const el = $("#live-status");
  if (!el) return;
  if (connected) {
    el.textContent = hasData ? "● متصل — تحديث لحظي" : "● متصل — لا توجد بيانات بعد في Firebase";
    el.className = "live-dot ok";
  } else {
    el.textContent = "● غير متصل — تحقق من الإنترنت";
    el.className = "live-dot bad";
  }
}

listenLibrary(renderCustomers, setLive);
