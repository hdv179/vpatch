const byId = (id) => document.getElementById(id);

export function initializeTheme() {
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
}
