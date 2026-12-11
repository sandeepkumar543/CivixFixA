import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { corsOriginValidator } from './cors.js';

let io = null;

const extractTokenFromHandshake = (socket) => {
  // 1. Check Socket.IO auth payload or Authorization header
  const authToken = socket.handshake.auth?.token;
  if (authToken && typeof authToken === 'string') {
    return authToken.startsWith('Bearer ') ? authToken.split(' ')[1] : authToken;
  }

  const authHeader = socket.handshake.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  // 2. Check HTTP-only cookies
  const cookieHeader = socket.handshake.headers.cookie;
  if (cookieHeader) {
    const cookies = Object.fromEntries(
      cookieHeader.split(';').map((c) => {
        const [k, ...rest] = c.trim().split('=');
        return [k, decodeURIComponent(rest.join('=') || '')];
      })
    );
    if (cookies.civicfix_token) return cookies.civicfix_token;
  }
  return null;
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: corsOriginValidator,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token = extractTokenFromHandshake(socket);
      if (token) {
        const secret = process.env.JWT_SECRET || 'civicfix_super_secret_jwt_key_2026_production_grade';
        const decoded = jwt.verify(token, secret);
        const userId = decoded.userId || decoded.id || decoded._id;
        if (userId) {
          const user = await User.findById(userId).select('-password');
          if (user && user.isActive) {
            socket.user = user;
          }
        }
      }
      next();
    } catch (err) {
      // Continue connection as unauthenticated socket, room permissions will check socket.user
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id} (User: ${socket.user ? socket.user.name : 'Guest'})`);

    // Automatically join authenticated user's private rooms
    if (socket.user) {
      const userIdStr = socket.user._id.toString();
      socket.join(`user:${userIdStr}`);
      socket.join(`user_${userIdStr}`);

      if (String(socket.user.role).toLowerCase() === 'admin') {
        socket.join('admin_dashboard');
        socket.join('role:admin');
      }
    }

    const handleJoinComplaintRoom = async (complaintId) => {
      try {
        if (!complaintId) return;

        if (!socket.user) {
          return socket.emit('error', { message: 'Authentication required' });
        }

        const role = String(socket.user.role || '').toLowerCase();
        const userIdStr = socket.user._id.toString();

        if (role !== 'admin') {
          const complaint = await Complaint.findById(complaintId).lean();
          if (!complaint) return;

          const createdByStr = complaint.createdBy ? complaint.createdBy.toString() : '';
          const assignedToStr = complaint.assignedTo ? complaint.assignedTo.toString() : '';

          if (role === 'citizen' && createdByStr !== userIdStr) {
            console.warn(`[Socket Security] Citizen ${userIdStr} unauthorized to join complaint room ${complaintId}`);
            return socket.emit('error', { message: 'Unauthorized complaint room access' });
          }
          if (role === 'worker' && assignedToStr !== userIdStr) {
            console.warn(`[Socket Security] Worker ${userIdStr} unauthorized to join complaint room ${complaintId}`);
            return socket.emit('error', { message: 'Unauthorized complaint room access' });
          }
        }

        socket.join(`complaint:${complaintId}`);
        socket.join(`complaint_${complaintId}`);
      } catch (err) {
        console.error('[Socket Join Complaint Room Error]', err.message);
      }
    };

    socket.on('join_complaint_room', handleJoinComplaintRoom);
    socket.on('complaint:join', handleJoinComplaintRoom);

    // Secure join user room (rejects attempts to join another user's room)
    socket.on('join_user_room', (targetUserId) => {
      if (!socket.user) {
        return socket.emit('error', { message: 'Authentication required' });
      }
      const authenticatedUserId = socket.user._id.toString();
      if (targetUserId && targetUserId.toString() !== authenticatedUserId) {
        console.warn(`[Socket Security Violation] Socket ${socket.id} (user ${authenticatedUserId}) attempted to join room for user ${targetUserId}`);
        return socket.emit('error', { message: 'Unauthorized room access' });
      }
      socket.join(`user:${authenticatedUserId}`);
      socket.join(`user_${authenticatedUserId}`);
    });

    socket.on('join_admin_room', () => {
      if (socket.user && String(socket.user.role).toLowerCase() === 'admin') {
        socket.join('admin_dashboard');
        socket.join('role:admin');
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized!');
  }
  return io;
};

export const emitToUser = (userId, event, data) => {
  if (io) {
    const idStr = userId.toString();
    io.to(`user:${idStr}`).to(`user_${idStr}`).emit(event, data);
  }
};

export const emitToComplaintRoom = (complaintId, event, data) => {
  if (io) {
    const idStr = complaintId.toString();
    io.to(`complaint:${idStr}`).to(`complaint_${idStr}`).emit(event, data);
  }
};

export const emitToAdminRoom = (event, data) => {
  if (io) {
    io.to('admin_dashboard').to('role:admin').emit(event, data);
  }
};
