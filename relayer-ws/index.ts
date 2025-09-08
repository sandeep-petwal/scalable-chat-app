import { WebSocketServer, WebSocket as WebSocketWSType } from "ws";
const WS_RELAY_PORT = 9000;


let servers : WebSocketWSType[] = []




const relayerWs = new WebSocketServer({ port: WS_RELAY_PORT }, () => {
  console.log(`Websocket relayer is running on port : `, WS_RELAY_PORT);
});

relayerWs.on("error", (err) => {
    console.error("Relayer WS error : ", err);
})





relayerWs.on("connection", function connection(ws) {
  ws.on("error", console.error);

  servers.push(ws);
  console.log("New server connected. Total connected servers: ", servers.length);
    

  ws.on("message", (data: string) => {
    // Broadcast incoming message to all connected servers

    servers.forEach((server) => {
      if (server !== ws && server.readyState === WebSocketWSType.OPEN) {
        server.send(data);
      }
    });
    
  });
});


relayerWs.on("close", () => {
  console.log("A server disconnected from relayer");
  servers = servers.filter((server) => server.readyState === WebSocketWSType.OPEN);
  console.log("Total connected servers: ", servers.length);
});
