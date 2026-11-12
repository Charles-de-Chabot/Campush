const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const connectDB = require('./src/config/db');
const app = require('./src/app');
const setupSockets = require('./src/sockets/socket.handler');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    },
  });

  // Rendre l'instance Socket.io accessible dans les contrôleurs Express
  app.set('io', io);
  setupSockets(io);

  server.listen(PORT, () => {
    console.log(`🚀 Serveur Campush (API + Socket.io) lancé sur http://localhost:${PORT}`);
  });
};

startServer();

