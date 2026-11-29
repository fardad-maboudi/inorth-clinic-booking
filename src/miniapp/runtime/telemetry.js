export function reportMiniAppOpen({ actor, platform, version }) {
  window.__joorchinTelemetry?.report?.({
    type: "miniapp_open",
    message: "Telegram Mini App opened",
    meta: { surface: "miniapp", actor: actor ?? "user", platform: platform ?? "unknown", version: version ?? "unknown" },
  });
}
