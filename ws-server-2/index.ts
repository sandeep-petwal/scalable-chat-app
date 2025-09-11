import { WebSocketServer, WebSocket as WebSocketWSType } from "ws";

const WS_SERVER_1_PORT = 8002;
const WS_RELAY_PORT = 9000;

const wss_1 = new WebSocketServer({ port: WS_SERVER_1_PORT }, () => {
  console.log(`🚀 [Server 2] WebSocket Server running on port ${WS_SERVER_1_PORT}`);
});

interface Room {
  sockets: WebSocketWSType[];
}
const rooms: Record<string, Room> = {};

const relayerWS = new WebSocket(`ws://localhost:${WS_RELAY_PORT}`);

relayerWS.onopen = () => {
  console.log(`✅ [Server 2] Connected to relayer at ws://localhost:${WS_RELAY_PORT}`);
};

relayerWS.onerror = (err) => {
  console.error(`🚨 [Server 2] Relayer connection error:`, err);
};

relayerWS.onmessage = ({ data }) => {
  try {
    const parsedData = JSON.parse(data.toString());
    const { room, type, message } = parsedData;
    if (!room || !type || type !== "chat") return;

    console.log(`📥 [Server 2] Received chat message from relayer for room "${room}":`, message);

    const roomSockets = rooms[room]?.sockets;
    if (roomSockets) {
      roomSockets.forEach((ws) => {
        if (ws.readyState === WebSocketWSType.OPEN) {
          ws.send(
            JSON.stringify({
              type: "chat",
              message,
            })
          );
          console.log(`🔔 [Server 2] Forwarded message to client in room "${room}"`);
        }
      });
    } else {
      console.log(`⚠️ [Server 2] No clients connected in room "${room}" to forward message`);
    }
  } catch (error) {
    console.error(`🚨 [Server 2] Failed to parse/process message from relayer:`, error);
  }
};

// WebSocket Server connection handler
wss_1.on("connection", function connection(ws) {
  console.log(`🔗 [Server 2] New client connected`);

  ws.on("error", (err) => console.error(`🚨 [Server 2] Client connection error:`, err));

  ws.on("message", (data: string) => {
    try {
      const parsedData = JSON.parse(data.toString());
      console.log(`📨 [Server 2] Message from client:`, parsedData);

      const room = parsedData.room;
      if (!room) {
        const msg = { error: "Please provide a room" };
        ws.send(JSON.stringify(msg));
        console.warn(`⚠️ [Server 2] Client sent invalid data without room`);
        return;
      }

      if (parsedData.type === "join-room") {
        if (!rooms[room]) {
          console.log(`[Server 2] Creating new room: "${room}"`);
          rooms[room] = { sockets: [] };
        }

        rooms[room].sockets.push(ws);
        console.log(`[Server 2] Client joined room "${room}", total clients: ${rooms[room].sockets.length}`);
      }

      if (parsedData.type === "chat") {
        if (relayerWS.readyState === WebSocket.OPEN) {
          relayerWS.send(data.toString());
          console.log(`[Server 2] Relayed chat message to relayer`);
        } else {
          console.error(`[Server 2] Cannot relay message, relayer not connected`);
        }
      }
    } catch (error) {
      console.error(`[Server 2] Failed to process client message:`, error);
      ws.send(JSON.stringify({ error: "Invalid message format" }));
    }
  });

  ws.on("close", () => {
    console.log(`❌ [Server 2] Client disconnected`);
    cleanupRooms();
  });

  function cleanupRooms() {
    console.log(`[Server 2] Running cleanup of rooms...`);
    for (const room in rooms) {
      const before = rooms[room].sockets.length;
      rooms[room].sockets = rooms[room].sockets.filter(
        (socket) => socket.readyState === WebSocketWSType.OPEN
      );
      const after = rooms[room].sockets.length;

      if (after === 0) {
        delete rooms[room];
        console.log(`🧹 [Server 2] Room "${room}" deleted (was ${before}, now empty)`);
      } else if (before !== after) {
        console.log(`🧹 [Server 2] Cleaned disconnected sockets in room "${room}": before=${before}, after=${after}`);
      }
    }
  }
});
