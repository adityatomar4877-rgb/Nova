import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

// Single shared socket for the lifetime of the page
let sharedSocket: Socket | null = null;

function getSharedSocket(): Socket {
  if (!sharedSocket || !sharedSocket.connected) {
    sharedSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });
  }
  return sharedSocket;
}

export function useSocket(testId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const currentTestIdRef = useRef<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [logs, setLogs] = useState<Array<{ type: string; message: string; timestamp: string }>>([]);
  const [progress, setProgress] = useState<{
    currentStep: number;
    totalSteps: number;
    result: any;
  } | null>(null);
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    const socket = getSharedSocket();
    socketRef.current = socket;

    const onConnect = () => {
      setIsConnected(true);
      // Re-join the room after a reconnect
      if (currentTestIdRef.current) {
        socket.emit('join-test', currentTestIdRef.current);
      }
    };

    const onDisconnect = () => setIsConnected(false);

    const onProgress = (data: any) => {
      setProgress(data);
      setLogs(prev => [...prev, {
        type: 'progress',
        message: `Step ${data.currentStep}/${data.totalSteps}: ${data.result?.description || ''} — ${data.result?.status}`,
        timestamp: new Date().toISOString()
      }]);
    };

    const onComplete = (data: any) => {
      setReport(data);
      setLogs(prev => [...prev, {
        type: 'complete',
        message: `✅ Test completed: ${data.status} (${data.summary?.passRate}% pass rate)`,
        timestamp: new Date().toISOString()
      }]);
    };

    const onLog = (data: any) => {
      setLogs(prev => [...prev, {
        type: data.type || 'info',
        message: data.message,
        timestamp: new Date().toISOString()
      }]);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('test-progress', onProgress);
    socket.on('test-complete', onComplete);
    socket.on('test-log', onLog);

    if (socket.connected) setIsConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('test-progress', onProgress);
      socket.off('test-complete', onComplete);
      socket.off('test-log', onLog);
    };
  }, []);

  // Handle testId changes — leave old room, join new one, reset state
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    if (currentTestIdRef.current && currentTestIdRef.current !== testId) {
      socket.emit('leave-test', currentTestIdRef.current);
    }

    currentTestIdRef.current = testId;

    if (testId) {
      // Reset state for the new test
      setLogs([]);
      setProgress(null);
      setReport(null);
      socket.emit('join-test', testId);
    }
  }, [testId]);

  const joinTest = useCallback((id: string) => {
    socketRef.current?.emit('join-test', id);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
    setProgress(null);
    setReport(null);
  }, []);

  return { isConnected, logs, progress, report, joinTest, clearLogs };
}