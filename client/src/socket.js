import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

// By default Socket.IO keeps trying to reconnect, every 5 seconds at most. A phone that was
// locked through a whole quest has to find its way back by itself, so don't limit the attempts.
const socket = io(SERVER_URL);

export default socket;
