import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirebaseAuth, isFirebaseConfigured } from "./firebase.js";
import { initializeTheme } from "./theme.js";

const byId = (id) => document.getElementById(id);
const loginView = byId("loginView");
const loginForm = byId("loginForm");
const loginMessage = byId("loginMessage");
const loginButton = byId("loginButton");
const rememberEmail = byId("rememberEmail");
const rememberedEmailKey = "vpatch-admin-email";
const rememberedEmail = window.localStorage.getItem(rememberedEmailKey);
if (rememberedEmail) {
  loginForm.elements.email.value = rememberedEmail;
  rememberEmail.checked = true;
}

initializeTheme();

function firebaseErrorMessage(error) {
  const messages = {
    "auth/invalid-credential": "Email hoặc mật khẩu không chính xác.",
    "auth/invalid-login-credentials": "Email hoặc mật khẩu không chính xác.",
    "auth/user-disabled": "Tài khoản này đã bị vô hiệu hóa.",
    "auth/too-many-requests": "Đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.",
    "auth/network-request-failed": "Không thể kết nối. Kiểm tra mạng và thử lại.",
    "auth/operation-not-allowed": "Firebase Authentication chưa bật phương thức Email/Mật khẩu."
  };
  return messages[error.code] || "Đăng nhập thất bại. Kiểm tra cấu hình Firebase và thông tin đăng nhập.";
}

function showLoginMessage(message) {
  loginMessage.textContent = message;
}

function startupErrorMessage(errorCode) {
  const messages = {
    timeout: "Firebase chưa phản hồi. Kiểm tra kết nối mạng, sau đó thử đăng nhập lại.",
    restore: "Không thể khôi phục phiên đăng nhập. Hãy đăng nhập lại và kiểm tra cấu hình Firebase.",
    setup: "Cấu hình Firebase chưa hợp lệ. Kiểm tra firebase-config.js."
  };
  return messages[errorCode] || "";
}

function firebaseErrorCode(error) {
  return error && typeof error.code === "string" ? error.code : "unknown-error";
}

function showLogin() {
  loginView.hidden = false;
  document.body.classList.remove("auth-pending");
}

if (!isFirebaseConfigured()) {
  showLoginMessage("Cần điền apiKey và appId trong firebase-config.js trước khi đăng nhập.");
  loginButton.disabled = true;
  showLogin();
} else {
  let auth;
  let authResolved = false;
  let authTimedOut = false;
  const search = new URLSearchParams(window.location.search);
  const authError = search.get("authError");
  const authCode = search.get("authCode");
  const timeoutId = window.setTimeout(() => {
    if (authResolved) return;
    authTimedOut = true;
    showLogin(startupErrorMessage("timeout"));
  }, 10000);

  try {
    auth = getFirebaseAuth();
    onAuthStateChanged(auth, (user) => {
      authResolved = true;
      window.clearTimeout(timeoutId);
      if (user) {
        window.location.replace("./dashboard.html");
        return;
      }

      showLogin();
      const message = authTimedOut ? startupErrorMessage("timeout") : startupErrorMessage(authError);
      showLoginMessage(authCode && message ? `${message} Mã lỗi: ${authCode}.` : message);
    }, (error) => {
      authResolved = true;
      window.clearTimeout(timeoutId);
      showLogin();
      showLoginMessage(`${startupErrorMessage("restore")} Mã lỗi: ${firebaseErrorCode(error)}.`);
    });
  } catch (error) {
    authResolved = true;
    window.clearTimeout(timeoutId);
    loginButton.disabled = true;
    showLogin();
    showLoginMessage(`${startupErrorMessage("restore")} Mã lỗi: ${firebaseErrorCode(error)}.`);
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!auth) return;
    loginButton.disabled = true;
    showLoginMessage("");
    try {
      const email = loginForm.elements.email.value.trim();
      await setPersistence(auth, browserLocalPersistence);
      await signInWithEmailAndPassword(
        auth,
        email,
        loginForm.elements.password.value
      );
      if (rememberEmail.checked) {
        window.localStorage.setItem(rememberedEmailKey, email);
      } else {
        window.localStorage.removeItem(rememberedEmailKey);
      }
      loginForm.reset();
      window.location.replace("./dashboard.html");
    } catch (error) {
      showLoginMessage(firebaseErrorMessage(error));
    } finally {
      loginButton.disabled = false;
    }
  });
}
