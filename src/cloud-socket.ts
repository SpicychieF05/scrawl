// The room code determines the WebSocket endpoint. Rejoin using the last
// confirmed room code so a retry can never create a second room.
export class CloudSocket {
  private ws?: WebSocket;
  private retry?: number;
  private events = new EventTarget();
  private delay = 500;
  connected = false;
  on<T extends unknown[]>(name: string, handler: (...args: T) => void) {
    this.events.addEventListener(name, (e) =>
      handler(...(e as CustomEvent<T>).detail),
    );
  }
  private dispatch(name: string, ...detail: unknown[]) {
    this.events.dispatchEvent(new CustomEvent(name, { detail }));
  }
  disconnect() {
    clearTimeout(this.retry);
    this.connected = false;
    this.ws?.close();
    this.ws = undefined;
  }
  emit(event: string, ...args: unknown[]) {
    if (event !== "join") {
      if (this.connected && this.ws?.readyState === WebSocket.OPEN)
        this.ws.send(JSON.stringify([event, ...args]));
      return;
    }
    this.disconnect();
    const profile = args[0] as { code: string };
    const url = new URL(
      "/api/room/" + encodeURIComponent(profile.code || "new"),
      location.origin,
    );
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = (this.ws = new WebSocket(url));
    const timeout = window.setTimeout(() => ws.close(), 12000);
    ws.onopen = () => ws.send(JSON.stringify(["join", profile]));
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      const [name, ...values] = JSON.parse(e.data);
      if (name === "view") {
        clearTimeout(timeout);
        this.connected = true;
        this.delay = 500;
      }
      if (name === "notice" && !this.connected) this.disconnect();
      this.dispatch(name, ...values);
    };
    ws.onclose = () => {
      clearTimeout(timeout);
      if (this.ws !== ws) return;
      const joined = this.connected;
      this.connected = false;
      this.dispatch(joined ? "disconnect" : "connect_error");
      if (this.ws === ws) {
        this.retry = window.setTimeout(
          () => this.dispatch("connect"),
          this.delay,
        );
        this.delay = Math.min(8000, this.delay * 2);
      }
    };
  }
}
