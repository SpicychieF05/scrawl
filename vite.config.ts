export default {
  server: {
    proxy: { "/socket.io": { target: "http://127.0.0.1:4173", ws: true } },
  },
};
