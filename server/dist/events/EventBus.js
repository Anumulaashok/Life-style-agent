import { EventEmitter } from 'node:events';
export class EventBus {
    emitter = new EventEmitter();
    publish(event) {
        this.emitter.emit(event.type, event);
        this.emitter.emit('*', event);
    }
    subscribe(handler) {
        this.emitter.on('*', handler);
        return () => this.emitter.off('*', handler);
    }
}
export const eventBus = new EventBus();
