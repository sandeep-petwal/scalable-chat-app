import { WebSocketServer, WebSocket as WebSocketWSType } from "ws";

const WS_RELAY_PORT = 9000;

const servers = new Set<WebSocketWSType>();

const relayerWs = new WebSocketServer({ port: WS_RELAY_PORT }, () => {
  console.log(`🟢 Relayer running on port ${WS_RELAY_PORT}`);
});

relayerWs.on("error", (err) => {
  console.error("🚨 Relayer WS server error:", err);
});

relayerWs.on("connection", (ws) => {
  console.log("🔗 New server connected to relayer");
  servers.add(ws);
  console.log(`📊 Total connected servers: ${servers.size}`);

  ws.on("message", (data: string) => {
    console.log("📤 Relayer received data:", data);

    servers.forEach((server) => {
      if (server.readyState === WebSocketWSType.OPEN) {
        server.send(data);
      }
    });
  });

  ws.on("close", () => {
    console.log("❌ Server disconnected from relayer");
    servers.delete(ws);
    console.log(`📉 Total connected servers: ${servers.size}`);
  });

  ws.on("error", (err) => {
    console.error("🚨 Relayer connected server error:", err);
    servers.delete(ws);
    console.log(`📉 Total connected servers after error cleanup: ${servers.size}`);
  });
});
