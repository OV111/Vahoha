import { Toaster } from "sonner";
import useThemeStore from "@/stores/useThemeStore";

const DARK_STYLE = {
  "--normal-bg": "#0d0d0d",
  "--normal-text": "#e5e5e5",
  "--normal-border": "#262626",
  "--border-radius": "10px",
};
const LIGHT_STYLE = {
  "--normal-bg": "#ffffff",
  "--normal-text": "#18181b",
  "--normal-border": "#e4e4e7",
  "--border-radius": "10px",
};

const TOAST_OPTIONS = {
  classNames: {
    toast: "!text-[13px] !shadow-lg !shadow-black/30",
    title: "!font-medium",
  },
};

export default function AppToaster() {
  const isDark = useThemeStore((s) => s.theme) !== "light";

  return (
    <Toaster
      position="bottom-right"
      theme={isDark ? "dark" : "light"}
      closeButton
      gap={8}
      offset={{ bottom: "max(1rem, env(safe-area-inset-bottom))", right: "1rem" }}
      style={isDark ? DARK_STYLE : LIGHT_STYLE}
      toastOptions={TOAST_OPTIONS}
    />
  );
}
