// مكتبة التميز — تهيئة Firebase (مشتركة بين الصفحات الثلاث)
// هذا ملف إعدادات الويب العامة لمشروع Firebase، وليس كلمة سر.
// لا توجد هنا أي كلمة سر أو بيانات دخول مدير — دخول لوحة التحكم
// يتم عبر Firebase Authentication (إيميل + باسورد) فقط.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase, ref, onValue, set, update, push, remove, get, child
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  getAuth, signInWithEmailAndPassword, signInAnonymously, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCLSygT1mNIiPYXhHfwTae1s8xRWJ4hW-s",
  authDomain: "altamayoz-library.firebaseapp.com",
  databaseURL: "https://altamayoz-library-default-rtdb.firebaseio.com",
  projectId: "altamayoz-library",
  storageBucket: "altamayoz-library.firebasestorage.app",
  messagingSenderId: "572706844716",
  appId: "1:572706844716:web:f186d1fdb1caf52f4d6189"
};

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

// تسجيل دخول مجهول — يستخدم فقط في واجهة العمال.
// يوقع الدخول مجهولاً فقط إن لم يكن هناك مستخدم مسجَّل دخول أصلاً،
// حتى تسمح قواعد قاعدة البيانات (كتابة للمستخدمين المسجلين فقط)
// بقراءة /settings وكتابة /library من واجهة العمال.
// لا يُستخدم في واجهة العملاء (قراءة عامة) ولا في لوحة التحكم
// (دخول المدير بالإيميل والباسورد).
export async function ensureAnonymousAuth() {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export {
  ref, onValue, set, update, push, remove, get, child,
  signInWithEmailAndPassword, signInAnonymously, signOut, onAuthStateChanged
};
