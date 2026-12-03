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

if (!isFirebaseConfigured()) {
  showLoginMessage("Cần điền apiKey và appId trong firebase-config.js trước khi đăng nhập.");
  loginButton.disabled = true;
  loginView.hidden = false;
  document.body.classList.remove("auth-pending");
} else {
  const auth = getFirebaseAuth();
  onAuthStateChanged(auth, (user) => {
    if (user) {
      window.location.replace("./dashboard.html");
      return;
    }

    loginView.hidden = false;
    document.body.classList.remove("auth-pending");
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginButton.disabled = true;
    showLoginMessage("");
    try {
      await setPersistence(auth, browserLocalPersistence);
      await signInWithEmailAndPassword(
        auth,
        loginForm.elements.email.value.trim(),
        loginForm.elements.password.value
      );
      loginForm.reset();
      window.location.replace("./dashboard.html");
    } catch (error) {
      showLoginMessage(firebaseErrorMessage(error));
    } finally {
      loginButton.disabled = false;
    }
  });
}
