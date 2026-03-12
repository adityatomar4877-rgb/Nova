import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export function useSocket(testId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [logs, setLogs] = useState<Array<{ type: string; message: string; timestamp: string }>>([]);
  const [progress, setProgress] = useState<{
    currentStep: number;
    totalSteps: number;
    result: any;
  } | null>(null);
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      if (testId) {
        socket.emit('join-test', testId);
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('test-progress', (data) => {
      setProgress(data);
      setLogs(prev => [...prev, {
        type: 'progress',
        message: `Step ${data.currentStep}/${data.totalSteps}: ${data.result?.description || ''} — ${data.result?.status}`,
        timestamp: new Date().toISOString()
      }]);
    });

    socket.on('test-complete', (data) => {
      setReport(data);
      setLogs(prev => [...prev, {
        type: 'complete',
        message: `✅ Test completed: ${data.status} (${data.summary?.passRate}% pass rate)`,
        timestamp: new Date().toISOString()
      }]);
    });

    socket.on('test-log', (data) => {
      setLogs(prev => [...prev, {
        type: data.type || 'info',
        message: data.message,
        timestamp: new Date().toISOString()
      }]);
    });

    return () => {
      if (testId) socket.emit('leave-test', testId);
      socket.disconnect();
    };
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
