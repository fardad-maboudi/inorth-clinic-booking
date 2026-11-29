export function telegramWebApp() {
  return typeof window === "undefined" ? null : window.Telegram?.WebApp ?? null;
}

function setCss(name, value) {
  if (value != null && value !== "") document.documentElement.style.setProperty(name, String(value));
}

function resolvedColor(variable, fallback) {
  const probe = document.createElement("span");
  probe.style.color = `var(${variable})`;
  probe.hidden = true;
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color || fallback;
}

export function applyTelegramTheme(app = telegramWebApp()) {
  if (!app) return;
  for (const [key, value] of Object.entries(app.themeParams ?? {})) {
    setCss(`--tg-theme-${key.replaceAll("_", "-")}`, value);
  }
  setCss("--tg-viewport-height", `${app.viewportHeight || window.innerHeight}px`);
  setCss("--tg-viewport-stable-height", `${app.viewportStableHeight || app.viewportHeight || window.innerHeight}px`);
  const background = resolvedColor("--background", app.themeParams?.bg_color);
  const card = resolvedColor("--card", app.themeParams?.secondary_bg_color ?? background);
  app.setHeaderColor?.(background);
  app.setBackgroundColor?.(background);
  if (!app.isVersionAtLeast || app.isVersionAtLeast("7.10")) {
    app.setBottomBarColor?.(card);
  }
}

export function subscribeTelegramRuntime(app, onActivity) {
  if (!app?.onEvent) return () => {};
  const handlers = {
    themeChanged: () => applyTelegramTheme(app),
    viewportChanged: () => applyTelegramTheme(app),
    safeAreaChanged: () => applyTelegramTheme(app),
    contentSafeAreaChanged: () => applyTelegramTheme(app),
    activated: () => onActivity?.(true),
    deactivated: () => onActivity?.(false),
  };
  for (const [event, handler] of Object.entries(handlers)) app.onEvent(event, handler);
  return () => {
    for (const [event, handler] of Object.entries(handlers)) app.offEvent?.(event, handler);
  };
}
