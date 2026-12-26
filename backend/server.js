const config = require('./config/env'); // Must load first: validates the environment
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/error');
const { startCronJobs } = require('./utils/cronJobs');

const app = express();
const server = http.createServer(app);

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

// Only our own frontend(s) may call the API from a browser
const corsOptions = {
  origin(origin, callback) {
    // Allow same-origin / server-to-server requests (no Origin header)
    if (!origin || config.clientOrigins.includes(origin)) return callback(null, true);
    return callback(Object.assign(new Error('Origin not allowed by CORS'), { status: 403, expose: true }));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
};

// Socket.io shares the same origin allow-list
const io = new Server(server, {
  cors: { origin: config.clientOrigins, methods: ['GET', 'POST'] },
  maxHttpBufferSize: 1e4, // Clients only send tiny "join room" messages
});

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(cors(corsOptions));
app.use('/api', apiLimiter);

// Check-in carries a compressed selfie, so it gets a larger body allowance.
// Everything else is capped tightly to blunt payload-flooding attacks.
app.use('/api/officers/check-in', express.json({ limit: '600kb' }));
app.use(express.json({ limit: '50kb' }));

// Make the io instance available to controllers for real-time broadcasts
app.use((req, res, next) => {
  req.io = io;
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'up' : 'down', time: new Date().toISOString() });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/public', require('./routes/publicRoutes'));
app.use('/api/officers', require('./routes/officerRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

// Real-time: clients subscribe only to the office(s) they are viewing, so
// status updates are delivered to interested viewers instead of everyone.
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
io.on('connection', (socket) => {
  socket.on('office:join', (officeId) => {
    if (typeof officeId !== 'string' || !OBJECT_ID_RE.test(officeId)) return;
    // A viewer watches one office at a time
    for (const room of socket.rooms) {
      if (room.startsWith('office:')) socket.leave(room);
    }
    socket.join(`office:${officeId}`);
  });

  socket.on('office:leave', (officeId) => {
    if (typeof officeId === 'string') socket.leave(`office:${officeId}`);
  });
});

const start = async () => {
  await connectDB(config.mongoUri);
  startCronJobs(io);
  server.listen(config.port, () => {
    console.log(`🚀 Server running on port ${config.port}`);
  });
};

const shutdown = (signal) => {
  console.log(`\n${signal} received, shutting down gracefully...`);
  io.close();
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  start();
}

module.exports = { app, server, io, start };
