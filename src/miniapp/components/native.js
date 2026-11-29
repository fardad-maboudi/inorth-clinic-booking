import { useTelegram } from "@/miniapp/runtime/hooks";

/** True only inside a real Telegram client. */
export function useNative() {
  const app = useTelegram();
  return Boolean(app?.initData);
}
