import http from 'http';
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initSocket } from './config/socket.js';
import { seedDatabase } from './utils/seed.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect to Database
  await connectDB();

  // Seed default accounts & demo complaints in background
  seedDatabase().catch((err) => console.error('[DB Seed Non-blocking Error]', err.message));

  // Create HTTP Server & attach Socket.IO
  const server = http.createServer(app);
  initSocket(server);

  server.listen(PORT, () => {
    const publicUrl = process.env.RENDER_EXTERNAL_URL || 'https://civixfix-backend.onrender.com';
    console.log(`====================================================`);
    console.log(`🚀 CivicFix Backend API Running on port ${PORT} (${publicUrl})`);
    console.log(`📡 Real-time WebSockets Enabled via Socket.IO`);
    console.log(`====================================================`);
  });
};

startServer().catch((err) => {
  console.error('[Server Startup Failure]', err);
});
