import { io } from "socket.io-client";

export const connectWS = () => {
  return io(`${import.meta.env.VITE_BASE_URL}`, {
    autoConnect: false,
  });
};
