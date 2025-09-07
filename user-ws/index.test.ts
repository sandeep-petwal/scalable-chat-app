import { describe, test, expect } from "bun:test";
const BACKEND_WS_URL = "ws://localhost:8000";

describe("WebSocket Server", () => {
  test("Message sent from room1 should reach to participent in room1", async () => {
    const ws1 = new WebSocket(BACKEND_WS_URL);
    const ws2 = new WebSocket(BACKEND_WS_URL);

    const p1 = new Promise<void>((resolve) => {
      ws1.onopen = () => {
        console.log("ws1 connected");
        resolve();
      };
    });

    const p2 = new Promise<void>((resolve) => {
      ws2.onopen = () => {
        console.log("ws2 connected");
        resolve();
      };
    });

    await Promise.all([p1, p2]);

    ws1.send(
      JSON.stringify({
        type: "join-room",
        room: "room1",
      })
    );

    ws2.send(
      JSON.stringify({
        type: "join-room",
        room: "room1",
      })
    );

    await new Promise<void>((resolve) => {
        
      ws2.onmessage = ({data}) => {

            console.log("ws2 raw received message: ", data);
            

        // Parse the JSON data first
        const parsedData = JSON.parse(data);
        console.log("ws2 received message: ", parsedData.message);
        console.log("Full received data: ", parsedData);

        const message = parsedData.message;
        const type = parsedData.type;

        expect(message).toBe("Hello from room1");
        expect(type).toBe("message");
        resolve();
      };

      ws1.send(
        JSON.stringify({
          type: "chat",
          room: "room1",
          message: "Hello from room1",
        })
      );
    });





    // close connections
    ws1.close();
    ws2.close();
  });
});
