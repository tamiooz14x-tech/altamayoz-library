// مكتبة التميز — دوال مشتركة بين الصفحات الثلاث
import { db, ref, onValue, set, get, auth, ensureAnonymousAuth } from "./firebase.js";

export { auth, db, ensureAnonymousAuth };

export const LIB_REF = ref(db, "library");
export const SETTINGS_REF = ref(db, "settings");

export function clone(o) { return JSON.parse(JSON.stringify(o)); }
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
export function uid(p) {
  return p + Date.now().toString(36) + Math.floor(Math.random() * 999);
}
export const $ = s => document.querySelector(s);
export const $$ = s => document.querySelectorAll(s);

// دمج بيانات Firebase مع البيانات الأولية حتى لا تكسر الصفحة
// لو حقل ناقص في Firebase.
export function normalizeData(remote) {
  const d = clone(DEFAULT_DATA);
  if (!remote || typeof remote !== "object") return d;
  for (const k of Object.keys(d)) {
    if (remote[k] !== undefined && remote[k] !== null) d[k] = remote[k];
  }
  // Firebase يعيد المصفوفات أحياناً ككائنات بمفاتيح رقمية — أعدها مصفوفات.
  for (const k of ["workers", "researchFields", "researchFiles", "files", "cvFiles", "frequentLinks", "helpfulTools", "guides"]) {
    if (d[k] && !Array.isArray(d[k])) d[k] = Object.values(d[k]);
  }
  if (d.library && typeof d.library === "object") {
    d.library = { ...clone(DEFAULT_DATA.library), ...d.library };
  }
  if (!d.researchFields.length) d.researchFields = clone(DEFAULT_DATA.researchFields);
  return d;
}

// الاستماع اللحظي لبيانات المكتبة — أي تغيير في لوحة التحكم
// يصل هنا فوراً بدون تحديث الصفحة.
export function listenLibrary(onData, onStatus) {
  return onValue(LIB_REF, (snap) => {
    const data = normalizeData(snap.exists() ? snap.val() : null);
    onStatus && onStatus(true, snap.exists());
    onData(data);
  }, (err) => {
    console.error("Firebase listen error:", err);
    onStatus && onStatus(false, false);
  });
}

// حفظ نسخة كاملة من البيانات في Firebase.
export async function saveLibrary(data) {
  await set(LIB_REF, data);
}

// نشر البيانات الأولية من data.js إلى Firebase (مرة واحدة فقط).
export async function seedIfEmpty() {
  const snap = await get(LIB_REF);
  if (snap.exists()) return false;
  await set(LIB_REF, clone(DEFAULT_DATA));
  return true;
}
