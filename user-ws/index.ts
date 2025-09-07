import { WebSocketServer, WebSocket } from 'ws';

const wss = new WebSocketServer({ port: 8000 }, () => {
    console.log("Websocket server is running on port : 8000")
});

interface Room {
    sockets : WebSocket[]
}

const rooms : Record<string, Room> = {}

wss.on('connection', function connection(ws) {
  ws.on('error', console.error);



  ws.on('message', function message(data: string) {
    // console.log('received: %s', data);
    const parsedData = JSON.parse(data);
    const room = parsedData.room;
    if(!room) ws.send("Please provide the room")
    
    
    // check if it join room request
    if(parsedData.type == "join-room"){
        // check if room exists, if not then create one

        if(!rooms[room]){
            console.log("room does not exists yet : ", room);
            rooms[room] = {
                sockets : []
            }
        }
        rooms[room].sockets.push(ws);
        console.log("rooms :: ", rooms);
    }

    // check if it is chat
    if(parsedData.type == "chat"){
        if (!parsedData.message) return ws.send("No messages provided")
        const room = parsedData.room;
        rooms[room]?.sockets.map(ws => ws.send(JSON.stringify({
            type : "message",
            message : parsedData.message
        }
        )
        ))
    }
    

  });




  // delete on close
    ws.on('close', function close() {
        console.log('disconnected');
        // find and remove the socket from all rooms
        Object.keys(rooms).forEach(roomName => {
            const room = rooms[roomName];
            room.sockets = room.sockets.filter(s => s !== ws);
            // if no sockets left, delete the room
            if(room.sockets.length === 0){
                delete rooms[roomName];
            }
        });
        console.log("rooms after disconnection :: ", rooms);
    });


//   ws.send('something');
});