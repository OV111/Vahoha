import { create } from "zustand";
import { getAccessToken } from "@/lib/session";
import { getNotifications } from "@/features/profile/notificationsApi";
import { queryCache } from "@/lib/queryCache";
import { closeSocket, openSocket } from "@/lib/socket";

let ws = null;

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loadNotifications: async ({ force = false } = {}) => {
    const data = await getNotifications({ force });
    if (Array.isArray(data)) get().setNotifications(data);
  },
  connectWs: () => {
    if (!getAccessToken() || ws) return;
    ws = openSocket();
    let connectedBefore = false;
    ws.on("connect", () => {
      if (connectedBefore) get().loadNotifications({ force: true });
      connectedBefore = true;
    });
    ws.on("notification", ({ data }) => {
      if (!data) return;
      queryCache.invalidate("notifications");
      set((state) => {
        if (state.notifications.some((n) => n._id === data._id)) return state;
        return {
          notifications: [data, ...state.notifications],
          unreadCount: state.unreadCount + 1,
        };
      });
    });
  },
  disconnectWs: () => {
    if (ws) closeSocket(ws);
    ws = null;
  },
  setNotifications: (notifications) => {
    const unreadCount = notifications.filter((n) => !n.read).length;
    set({ notifications, unreadCount });
  },
  clearNotifications: () => set({ notifications: [], unreadCount: 0 }),
}));

export default useNotificationStore;
