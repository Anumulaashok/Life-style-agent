import { WebSocketServer, WebSocket } from 'ws';
import { eventBus } from '../events/EventBus.js';
import { authService } from '../services/AuthService.js';
export function attachWebSocketGateway(server) {
    const wss = new WebSocketServer({ server, path: '/ws' });
    const clients = new Map();
    wss.on('connection', (ws, req) => {
        const url = new URL(req.url ?? '', 'http://localhost');
        const token = url.searchParams.get('token') ?? '';
        const session = token ? authService.verifyToken(token) : null;
        const userId = session?.userId ?? 'anonymous';
        if (!clients.has(userId))
            clients.set(userId, new Set());
        clients.get(userId).add(ws);
        ws.send(JSON.stringify({ type: 'connected', userId }));
        ws.on('close', () => {
            clients.get(userId)?.delete(ws);
        });
    });
    eventBus.subscribe(event => {
        const payload = JSON.stringify({ type: 'event', event });
        clients.forEach(set => {
            set.forEach(ws => {
                if (ws.readyState === WebSocket.OPEN)
                    ws.send(payload);
            });
        });
    });
}
