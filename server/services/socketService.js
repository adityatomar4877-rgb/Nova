/**
 * Socket Service
 * Handles WebSocket connections for real-time test execution streaming.
 *
 * Buffers all events per testId so clients that join late (due to the
 * navigate → connect → join-test round trip) still get every event
 * replayed immediately on join.
 */

// testId -> array of buffered events
const eventBuffer = new Map();

// Clean up buffers for completed tests after 5 minutes
const BUFFER_TTL_MS = 5 * 60 * 1000;

function getBuffer(testId) {
  if (!eventBuffer.has(testId)) {
    eventBuffer.set(testId, { events: [], timer: null });
  }
  return eventBuffer.get(testId);
}

function bufferEvent(testId, type, data) {
  const buf = getBuffer(testId);
  buf.events.push({ type, data, ts: Date.now() });
}

function scheduleCleanup(testId) {
  const buf = eventBuffer.get(testId);
  if (!buf) return;
  if (buf.timer) clearTimeout(buf.timer);
  buf.timer = setTimeout(() => {
    eventBuffer.delete(testId);
  }, BUFFER_TTL_MS);
}

function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    socket.on('join-test', (testId) => {
      // Guard against React StrictMode double-invoking effects
      if (socket.rooms.has(`test-${testId}`)) {
        console.log(`👁️  Client ${socket.id} already watching test: ${testId}, skipping replay`);
        return;
      }
      socket.join(`test-${testId}`);
      console.log(`👁️  Client ${socket.id} watching test: ${testId}`);

      // Replay all buffered events so the client catches up immediately
      const buf = eventBuffer.get(testId);
      if (buf && buf.events.length > 0) {
        console.log(`📼 Replaying ${buf.events.length} buffered event(s) for test: ${testId}`);
        for (const ev of buf.events) {
          socket.emit(ev.type, ev.data);
        }
      }
    });

    socket.on('leave-test', (testId) => {
      socket.leave(`test-${testId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });
}

function emitTestProgress(io, testId, data) {
  bufferEvent(testId, 'test-progress', data);
  io.to(`test-${testId}`).emit('test-progress', data);
}

function emitTestComplete(io, testId, report) {
  bufferEvent(testId, 'test-complete', report);
  io.to(`test-${testId}`).emit('test-complete', report);
  // Schedule buffer cleanup after completion
  scheduleCleanup(testId);
}

function emitTestLog(io, testId, log) {
  bufferEvent(testId, 'test-log', log);
  io.to(`test-${testId}`).emit('test-log', log);
}

module.exports = {
  setupSocketHandlers,
  emitTestProgress,
  emitTestComplete,
  emitTestLog
};