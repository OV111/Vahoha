import { io } from "socket.io-client";
import { ensureFreshToken, getAccessToken } from "./session";

export const RECONNECT_BASE_MS = 3000;
export const RECONNECT_MAX_MS = 60_000;
const REFUSED_RETRY_MS = 10_000;

const closed = new WeakSet();

export const openSocket = () => {
  const socket = io(import.meta.env.VITE_WS_URL, {
    transports: ["websocket"],
    auth: (send) => send({ token: getAccessToken() }),
    reconnectionDelay: RECONNECT_BASE_MS,
    reconnectionDelayMax: RECONNECT_MAX_MS,
    randomizationFactor: 0.25,
  });

  socket.on("connect_error", async (err) => {
    if (socket.active || err.message !== "unauthorized") return;
    await ensureFreshToken();
    setTimeout(() => {
      if (!closed.has(socket) && getAccessToken()) socket.connect();
    }, REFUSED_RETRY_MS);
  });

  return socket;
};

export const closeSocket = (socket) => {
  closed.add(socket);
  socket.disconnect();
};
