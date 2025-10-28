const WebSocket = require('ws');
const WS_PORT = process.env.PORT || 8081;

const wss = new WebSocket.Server({ port: WS_PORT });
console.log(`WebSocket Signaling Server running on ws://localhost:${WS_PORT}`);

let peer1 = null;
let peer2 = null;

wss.on('connection', function connection(ws) {
    console.log('Client connected.');

    // 1. Assign Peer Roles
    if (!peer1) {
        peer1 = ws;
        ws.id = 'peer1';
        ws.send(JSON.stringify({ type: 'status', message: 'You are Peer 1. Waiting for Peer 2...' }));
    } else if (!peer2) {
        peer2 = ws;
        ws.id = 'peer2';
        ws.send(JSON.stringify({ type: 'status', message: 'You are Peer 2. Ready to receive Offer.' }));
        
        // 2. Notify Peer 1 that Peer 2 has joined to prompt the call
        peer1.send(JSON.stringify({ type: 'peer_joined', message: 'Another peer joined. Click "Start Call" to initiate.' }));
    } else {
        // Room full
        ws.send(JSON.stringify({ type: 'error', message: 'The room is full.' }));
        ws.close();
        return;
    }

    // 3. Relay Messages
    ws.on('message', function incoming(message) {
        const data = JSON.parse(message);
        console.log(`Received ${data.type} from ${ws.id}`);

        // Determine the recipient (the other peer)
        const otherPeer = (ws.id === 'peer1' ? peer2 : peer1);

        // Relay the message
        if (otherPeer && otherPeer.readyState === WebSocket.OPEN) {
            otherPeer.send(message.toString());
        }
    });

    // 4. Handle Disconnection
    ws.on('close', () => {
        console.log(`Client ${ws.id} disconnected.`);
        
        if (ws.id === 'peer1') {
            peer1 = null;
            if (peer2) peer2.send(JSON.stringify({ type: 'disconnection', message: 'The other peer disconnected.' }));
        } else if (ws.id === 'peer2') {
            peer2 = null;
            if (peer1) peer1.send(JSON.stringify({ type: 'disconnection', message: 'The other peer disconnected.' }));
        }
    });

});
