/**
 * Socket Service
 * Handles WebSocket connections for real-time test execution streaming.
 */
function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    socket.on('join-test', (testId) => {
      socket.join(`test-${testId}`);
      console.log(`👁️  Client ${socket.id} watching test: ${testId}`);
    });

    socket.on('leave-test', (testId) => {
      socket.leave(`test-${testId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });
}

/**
 * Emit test progress to all clients watching a specific test
 */
function emitTestProgress(io, testId, data) {
  io.to(`test-${testId}`).emit('test-progress', data);
}

/**
 * Emit test completion
 */
function emitTestComplete(io, testId, report) {
  io.to(`test-${testId}`).emit('test-complete', report);
}

/**
 * Emit test log
 */
function emitTestLog(io, testId, log) {
  io.to(`test-${testId}`).emit('test-log', log);
}

module.exports = {
  setupSocketHandlers,
  emitTestProgress,
  emitTestComplete,
  emitTestLog
};
