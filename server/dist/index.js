import http from 'node:http';
import { createApp } from './app.js';
import { config } from './config.js';
import { attachWebSocketGateway } from './websocket/gateway.js';
const app = createApp();
const server = http.createServer(app);
attachWebSocketGateway(server);
server.listen(config.PORT, () => {
    console.log(`LifePilot API listening on http://localhost:${config.PORT}`);
    console.log(`WebSocket: ws://localhost:${config.PORT}/ws?token=<jwt>`);
});
