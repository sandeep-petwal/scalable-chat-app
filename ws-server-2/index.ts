import { WebSocketServer, WebSocket as WebSocketWSType } from "ws";
const WS_SERVER_2_PORT = 8002;
const WS_RELAY_PORT = 9000;

const wss_2 = new WebSocketServer({ port: WS_SERVER_2_PORT }, () => {
  console.log(`Websocket server 2 is running on port : ${WS_SERVER_2_PORT}`);
});

interface Room {
  sockets: WebSocketWSType[];
}
const rooms: Record<string, Room> = {};



// relayer
const relayerWS = new WebSocket(`ws://localhost:${WS_RELAY_PORT}`);
relayerWS.onopen = () => {
  console.log("Connected to relayer from server 2");
};

relayerWS.onerror = (err) => {
  console.error("Relayer WS error on server 2 : ", err);
};

relayerWS.onmessage = ({ data }) => {
  const parsedData = JSON.parse(data.toString());
  const { room, type } = parsedData;
  if (!room || !type || type !== "chat") return;

  // brodcast to all clients in the room in the server 2
  rooms[room]?.sockets.map((ws) =>
    ws.send(
      JSON.stringify({
        type: "message",
        message: parsedData.message,
      })
    )
  );
};



// The Websocker server 2
wss_2.on("connection", function connection(ws) {
  ws.on("error", console.error);

  ws.on("message", (data: string) => {
    const parsedData = JSON.parse(data);
    const room = parsedData.room;
    if (!room) ws.send("Please provide the room");

    // check if it join room request
    if (parsedData.type == "join-room") {
      if (!rooms[room]) {
        console.log("room does not exists yet : ", room);
        rooms[room] = {
          sockets: [],
        };
      }

      console.log("room joined : ", room, "on server 2");
      rooms[room].sockets.push(ws);
    }

    // if it is chat then send it to relayer
    if (parsedData.type == "chat") {
        relayerWS.send(data)    
    }
  });

});


wss_2.on("close", () => {
    console.log("A client disconnected from server 1");
    // Clean up rooms by removing closed sockets
    for (const room in rooms) {
      rooms[room].sockets = rooms[room].sockets.filter(
        (socket) => socket.readyState === WebSocketWSType.OPEN
      );
      // If the room is empty, delete it
      if (rooms[room].sockets.length === 0) {
        delete rooms[room];
        console.log(`Room ${room} deleted as it became empty`);
      }
    }
  })
  