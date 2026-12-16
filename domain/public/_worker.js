// Keep the public origin intact for room links and WebSocket validation.
export default {
  fetch(request, env) {
    return env.GAME.fetch(request);
  },
};
