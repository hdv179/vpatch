import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const byId = (id) => document.getElementById(id);
const state = {
  auth: null,
  user: null,
  accounts: [],
  patches: [],
  editingKey: null,
  loading: false
};

const loginView = byId("loginView");
const appView = byId("appView");
const loginForm = byId("loginForm");
const loginMessage = byId("loginMessage");
const loginButton = byId("loginButton");
const accountDialog = byId("accountDialog");
const accountForm = byId("accountForm");
const appMessage = byId("appMessage");

function applyTheme(theme, persist = false) {
  const selectedTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = selectedTheme;
  if (persist) {
    window.localStorage.setItem("vpatch-theme", selectedTheme);
  }

  const nextTheme = selectedTheme === "dark" ? "light" : "dark";
  const label = nextTheme === "dark" ? "Bật giao diện tối" : "Bật giao diện sáng";
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.setAttribute("aria-label", label);
    button.title = label;
  });
  byId("themeColor").content = selectedTheme === "dark" ? "#0d1422" : "#f5f7fb";
}

document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme, true);
  });
});
applyTheme(document.documentElement.dataset.theme);

function showLoginMessage(message, isError = true) {
  loginMessage.textContent = message;
  loginMessage.classList.toggle("success", !isError && Boolean(message));
}

function showAppMessage(message, isError = false) {
  appMessage.textContent = message;
  appMessage.classList.toggle("error", isError);
}

function configIsReady() {
  return Boolean(
    firebaseConfig.apiKey
    && firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY"
    && firebaseConfig.appId
    && firebaseConfig.appId !== "YOUR_FIREBASE_APP_ID"
    && firebaseConfig.authDomain
    && firebaseConfig.databaseURL
  );
}

function firebaseErrorMessage(error) {
  const messages = {
    "auth/invalid-credential": "Email hoặc mật khẩu không chính xác.",
    "auth/user-disabled": "Tài khoản này đã bị vô hiệu hóa.",
    "auth/too-many-requests": "Đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.",
    "auth/network-request-failed": "Không thể kết nối. Kiểm tra mạng và thử lại.",
    "auth/operation-not-allowed": "Firebase Authentication chưa bật phương thức Email/Mật khẩu."
  };
  return messages[error.code] || "Đăng nhập thất bại. Kiểm tra cấu hình Firebase và thông tin đăng nhập.";
}

function databaseUrl() {
  const parts = [byId("gameSelect").value];
  if (byId("versionSelect").value !== "None") {
    parts.push(byId("versionSelect").value);
  }
  return `${firebaseConfig.databaseURL.replace(/\/+$/, "")}/${parts.map(encodeURIComponent).join("/")}`;
}

async function databaseRequest(path, options = {}) {
  const response = await fetch(`${databaseUrl()}/${path}.json`, options);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Firebase trả về lỗi ${response.status}${body ? `: ${body}` : ""}`);
  }
  return response.status === 204 ? null : response.json();
}

async function loadData() {
  if (!state.user || state.loading) return;
  state.loading = true;
  byId("syncStatus").textContent = "Đang tải...";
  byId("reloadButton").disabled = true;
  try {
    const [accountData, patchData] = await Promise.all([
      databaseRequest("user"),
      databaseRequest("patch")
    ]);

    state.accounts = Object.entries(accountData || {}).map(([firebaseKey, account]) => {
      if (!account || typeof account !== "object" || Array.isArray(account)) {
        throw new Error(`Dữ liệu tài khoản "${firebaseKey}" không hợp lệ.`);
      }
      return { ...account, FirebaseKey: firebaseKey, Patches: Array.isArray(account.Patches) ? account.Patches : [] };
    });
    state.patches = Object.entries(patchData || {})
      .filter(([, patch]) => patch && typeof patch === "object")
      .map(([key, patch]) => ({
        folder: patch.PatchFolder || key,
        name: patch.PatchName || key
      }))
      .filter((patch) => patch.folder);

    byId("syncStatus").textContent = "Đã đồng bộ";
    byId("patchCount").textContent = `${state.patches.length} patch`;
    showAppMessage(`Đã tải ${state.accounts.length} tài khoản.`);
    renderAccounts();
  } catch (error) {
    byId("syncStatus").textContent = "Lỗi đồng bộ";
    showAppMessage(error.message || "Không thể tải dữ liệu.", true);
    state.accounts = [];
    state.patches = [];
    renderAccounts();
  } finally {
    state.loading = false;
    byId("reloadButton").disabled = false;
  }
}

function filteredAccounts() {
  const query = byId("searchInput").value.trim().toLocaleLowerCase();
  return state.accounts.filter((account) => !query || String(account.Email || "").toLocaleLowerCase().includes(query));
}

function createBadge(text, variant = "") {
  const badge = document.createElement("span");
  badge.className = `badge${variant ? ` badge-${variant}` : ""}`;
  badge.textContent = text;
  return badge;
}

function renderAccounts() {
  const rows = byId("accountRows");
  rows.replaceChildren();
  const accounts = filteredAccounts();
  byId("accountCount").textContent = String(state.accounts.length);
  byId("playingCount").textContent = String(state.accounts.filter((account) => account.Playing).length);
  byId("premiumCount").textContent = String(state.accounts.filter((account) => account.Premium).length);
  byId("resultCount").textContent = `${accounts.length}${accounts.length !== state.accounts.length ? ` / ${state.accounts.length}` : ""} tài khoản`;
  byId("emptyState").hidden = accounts.length > 0;

  for (const account of accounts) {
    const row = document.createElement("tr");
    const accountCell = document.createElement("td");
    const identity = document.createElement("div");
    identity.className = "account-cell";
    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.textContent = String(account.Email || "?").trim().charAt(0) || "?";
    const labels = document.createElement("div");
    const email = document.createElement("span");
    email.className = "account-email";
    email.textContent = account.Email || "(chưa có email)";
    const facebook = document.createElement("span");
    facebook.className = "account-subtitle";
    facebook.textContent = account.Facebook || "Chưa liên kết Facebook";
    labels.append(email, facebook);
    identity.append(avatar, labels);
    accountCell.append(identity);

    const infoCell = document.createElement("td");
    infoCell.className = "account-meta";
    const serial = document.createElement("span");
    serial.textContent = `Serial: ${account.Serial || "—"}`;
    const plays = document.createElement("span");
    plays.textContent = `Lượt chơi: ${Number(account.PlayTimes) || 0}`;
    infoCell.append(serial, plays);

    const statusCell = document.createElement("td");
    const badges = document.createElement("div");
    badges.className = "badges";
    if (account.Playing) badges.append(createBadge("Đang chơi", "green"));
    if (account.Block) badges.append(createBadge("Đã khóa", "red"));
    if (account.Premium) badges.append(createBadge("Premium", "violet"));
    if (!badges.childElementCount) badges.append(createBadge("Bình thường"));
    statusCell.append(badges);

    const patchCell = document.createElement("td");
    patchCell.className = "patch-list";
    patchCell.textContent = account.Patches.length ? account.Patches.join(", ") : "Chưa gán patch";

    const actionCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "row-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "small-action";
    editButton.textContent = "Sửa";
    editButton.addEventListener("click", () => openEditor(account));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "small-action delete";
    deleteButton.textContent = "Xóa";
    deleteButton.addEventListener("click", () => deleteAccount(account));
    actions.append(editButton, deleteButton);
    actionCell.append(actions);

    row.append(accountCell, infoCell, statusCell, patchCell, actionCell);
    rows.append(row);
  }
}

function renderPatchChoices(selected = []) {
  const container = byId("patchChoices");
  container.replaceChildren();
  if (!state.patches.length) {
    const note = document.createElement("span");
    note.className = "muted";
    note.textContent = "Chưa có danh sách patch.";
    container.append(note);
    return;
  }

  for (const patch of state.patches) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "Patches";
    input.value = patch.folder;
    input.checked = selected.includes(patch.folder);
    const text = document.createElement("span");
    text.textContent = patch.name;
    label.append(input, text);
    container.append(label);
  }
}

function openEditor(account = null) {
  state.editingKey = account?.FirebaseKey || null;
  accountForm.reset();
  accountForm.elements.PlayTimes.value = account?.PlayTimes ?? 0;
  for (const field of ["Email", "Password", "Facebook", "Serial", "MacIdA", "MacIdB", "LastTimePlaying"]) {
    accountForm.elements[field].value = account?.[field] || "";
  }
  for (const field of ["Playing", "Block", "Premium"]) {
    accountForm.elements[field].checked = Boolean(account?.[field]);
  }
  byId("dialogTitle").textContent = account ? "Chỉnh sửa tài khoản" : "Thêm tài khoản";
  byId("dialogMessage").textContent = "";
  byId("saveAccountButton").textContent = "Lưu tài khoản";
  renderPatchChoices(account?.Patches || []);
  accountDialog.showModal();
  accountForm.elements.Email.focus();
}

function accountFromForm() {
  const playTimes = Number(accountForm.elements.PlayTimes.value);
  if (!Number.isSafeInteger(playTimes) || playTimes < 0) {
    throw new Error("Số lượt chơi phải là số nguyên không âm.");
  }
  const email = accountForm.elements.Email.value.trim();
  if (!email) throw new Error("Vui lòng nhập email tài khoản.");
  const patches = Array.from(accountForm.querySelectorAll('input[name="Patches"]:checked'), (input) => input.value);
  const preservedPatches = state.accounts.find((account) => account.FirebaseKey === state.editingKey)?.Patches || [];
  for (const patch of preservedPatches) {
    if (!state.patches.some((item) => item.folder === patch) && !patches.includes(patch)) patches.push(patch);
  }
  return {
    Email: email,
    Password: accountForm.elements.Password.value,
    Facebook: accountForm.elements.Facebook.value,
    Serial: accountForm.elements.Serial.value,
    MacIdA: accountForm.elements.MacIdA.value,
    MacIdB: accountForm.elements.MacIdB.value,
    PlayTimes: playTimes,
    LastTimePlaying: accountForm.elements.LastTimePlaying.value,
    Playing: accountForm.elements.Playing.checked,
    Block: accountForm.elements.Block.checked,
    Premium: accountForm.elements.Premium.checked,
    Patches: [...new Set(patches)]
  };
}

function keyForEmail(email) {
  const key = email.trim().replace(/\./g, "_");
  if (!key || ["#", "$", "[", "]", "/"].some((character) => key.includes(character))) {
    throw new Error("Email chứa ký tự không hợp lệ để tạo khóa cơ sở dữ liệu.");
  }
  return key;
}

async function writeAccount(account, key) {
  await databaseRequest(`user/${encodeURIComponent(key)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(account)
  });
}

async function saveAccount(event) {
  event.preventDefault();
  const saveButton = byId("saveAccountButton");
  saveButton.disabled = true;
  byId("dialogMessage").textContent = "";
  try {
    const account = accountFromForm();
    const emailKey = keyForEmail(account.Email).toLocaleLowerCase();
    const duplicate = state.accounts.find((item) =>
      item.FirebaseKey !== state.editingKey
      && String(item.Email || "").trim().replace(/\./g, "_").toLocaleLowerCase() === emailKey
    );
    if (duplicate) throw new Error("Một tài khoản khác đang sử dụng email này.");

    const key = state.editingKey || keyForEmail(account.Email);
    await writeAccount(account, key);
    accountDialog.close();
    showAppMessage("Đã lưu tài khoản.");
    await loadData();
  } catch (error) {
    byId("dialogMessage").textContent = error.message || "Không thể lưu tài khoản.";
  } finally {
    saveButton.disabled = false;
  }
}

async function deleteAccount(account) {
  if (!window.confirm(`Bạn có chắc muốn xóa ${account.Email}?`)) return;
  try {
    await databaseRequest(`user/${encodeURIComponent(account.FirebaseKey)}`, { method: "DELETE" });
    showAppMessage("Đã xóa tài khoản.");
    await loadData();
  } catch (error) {
    showAppMessage(error.message || "Không thể xóa tài khoản.", true);
  }
}

function parseCsv(text) {
  const records = [];
  let record = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"' && value.length === 0) {
      quoted = true;
    } else if (character === ",") {
      record.push(value);
      value = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      record.push(value);
      if (record.some((field) => field.length > 0)) records.push(record);
      record = [];
      value = "";
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error("Tệp CSV có dấu ngoặc kép chưa đóng.");
  record.push(value);
  if (record.some((field) => field.length > 0)) records.push(record);
  if (records.length < 2) throw new Error("Tệp CSV không có dữ liệu.");

  const headers = records[0].map((header) => header.replace(/^\uFEFF/, "").trim().toLocaleLowerCase());
  return records.slice(1).map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] || ""])));
}

function csvBoolean(value) {
  return ["true", "1", "yes", "y", "đúng"].includes(String(value).trim().toLocaleLowerCase());
}

async function importCsv(file) {
  const records = parseCsv(await file.text());
  let imported = 0;
  for (const record of records) {
    const email = record.email?.trim();
    if (!email) continue;
    const existing = state.accounts.find((account) => String(account.Email || "").toLocaleLowerCase() === email.toLocaleLowerCase());
    const rawPatches = record.patches || "";
    const account = {
      Email: email,
      Password: record.password || "",
      Playing: csvBoolean(record.playing),
      Block: csvBoolean(record.block),
      Serial: record.serial || "",
      MacIdA: record.macida || "",
      MacIdB: record.macidb || "",
      PlayTimes: Number.parseInt(record.playtimes || "0", 10),
      LastTimePlaying: record.lasttimeplaying || "",
      Facebook: record.facebook || "",
      Premium: csvBoolean(record.premium),
      Patches: rawPatches ? rawPatches.split(/[|;]/).map((patch) => patch.trim()).filter(Boolean) : existing?.Patches || []
    };
    if (!Number.isSafeInteger(account.PlayTimes) || account.PlayTimes < 0) {
      throw new Error(`Số lượt chơi không hợp lệ cho ${email}.`);
    }
    await writeAccount(account, existing?.FirebaseKey || keyForEmail(email));
    imported += 1;
  }
  await loadData();
  showAppMessage(`Đã nhập ${imported} tài khoản từ CSV.`);
}

function csvEscape(value) {
  const text = Array.isArray(value) ? value.join("|") : String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const fields = ["Email", "Password", "Playing", "Block", "Serial", "MacIdA", "MacIdB", "PlayTimes", "LastTimePlaying", "Facebook", "Premium", "Patches"];
  const lines = [
    fields.map(csvEscape).join(","),
    ...state.accounts.map((account) => fields.map((field) => csvEscape(account[field])).join(","))
  ];
  const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "accounts.csv";
  link.click();
  URL.revokeObjectURL(url);
  showAppMessage(`Đã xuất ${state.accounts.length} tài khoản.`);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.auth) return;
  loginButton.disabled = true;
  showLoginMessage("");
  try {
    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;
    await signInWithEmailAndPassword(state.auth, email, password);
    loginForm.reset();
  } catch (error) {
    showLoginMessage(firebaseErrorMessage(error));
  } finally {
    loginButton.disabled = false;
  }
});

byId("signOutButton").addEventListener("click", async () => {
  try {
    await signOut(state.auth);
  } catch (error) {
    showAppMessage(error.message || "Không thể đăng xuất.", true);
  }
});
byId("reloadButton").addEventListener("click", loadData);
byId("searchInput").addEventListener("input", renderAccounts);
byId("gameSelect").addEventListener("change", loadData);
byId("versionSelect").addEventListener("change", loadData);
byId("addAccountButton").addEventListener("click", () => openEditor());
byId("exportButton").addEventListener("click", exportCsv);
byId("csvInput").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    await importCsv(file);
  } catch (error) {
    showAppMessage(error.message || "Không thể nhập CSV.", true);
  } finally {
    event.target.value = "";
  }
});
accountForm.addEventListener("submit", saveAccount);
byId("closeDialogButton").addEventListener("click", () => accountDialog.close());
byId("cancelDialogButton").addEventListener("click", () => accountDialog.close());
byId("resetAccountButton").addEventListener("click", async () => {
  if (!window.confirm("Xóa Serial, Mac ID và đặt số lượt chơi về 0?")) return;
  accountForm.elements.Serial.value = "";
  accountForm.elements.MacIdA.value = "";
  accountForm.elements.MacIdB.value = "";
  accountForm.elements.PlayTimes.value = "0";
  accountForm.requestSubmit();
});

if (!configIsReady()) {
  showLoginMessage("Cần điền apiKey và appId trong web/firebase-config.js trước khi đăng nhập.", true);
  loginButton.disabled = true;
} else {
  const firebaseApp = initializeApp(firebaseConfig);
  state.auth = getAuth(firebaseApp);
  onAuthStateChanged(state.auth, async (user) => {
    state.user = user;
    loginView.hidden = Boolean(user);
    appView.hidden = !user;
    if (user) {
      byId("signedInEmail").textContent = user.email || "";
      await loadData();
    } else {
      state.accounts = [];
      state.patches = [];
    }
  });
}
