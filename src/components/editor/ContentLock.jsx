'use client';

import { useState, useEffect } from 'react';
import { Lock, Unlock, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { eventBus } from '@/lib/socket';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

export default function ContentLock({ nodeId, onLockChange }) {
  const { user } = useAuthStore();
  const [lockStatus, setLockStatus] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isOwnLock, setIsOwnLock] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);

  useEffect(() => {
    checkLockStatus();

    // Subscribe to lock events
    const unsubscribeLocked = eventBus.on('content_locked', ({ nodeId: lockedNodeId, userId, userEmail, expiresAt }) => {
      if (lockedNodeId === nodeId) {
        setLockStatus({ user_id: userId, user_email: userEmail, expires_at: expiresAt });
        setIsLocked(true);
        setIsOwnLock(userId === user?.id);
        onLockChange?.(true);
      }
    });

    const unsubscribeUnlocked = eventBus.on('content_unlocked', ({ nodeId: unlockedNodeId }) => {
      if (unlockedNodeId === nodeId) {
        setLockStatus(null);
        setIsLocked(false);
        setIsOwnLock(false);
        onLockChange?.(false);
      }
    });

    const unsubscribeExpired = eventBus.on('lock_expired', ({ nodeId: expiredNodeId }) => {
      if (expiredNodeId === nodeId) {
        setLockStatus(null);
        setIsLocked(false);
        setIsOwnLock(false);
        onLockChange?.(false);
        toast.info('Content lock expired');
      }
    });

    return () => {
      unsubscribeLocked();
      unsubscribeUnlocked();
      unsubscribeExpired();
    };
  }, [nodeId, user?.id]);

  // Update time remaining
  useEffect(() => {
    if (!lockStatus?.expires_at) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const expiry = new Date(lockStatus.expires_at).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));

      setTimeRemaining(remaining);

      if (remaining === 0) {
        setLockStatus(null);
        setIsLocked(false);
        setIsOwnLock(false);
        onLockChange?.(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockStatus?.expires_at]);

  const checkLockStatus = async () => {
    try {
      const data = await api.getLockStatus(nodeId);
      if (data.locked) {
        setLockStatus(data);
        setIsLocked(true);
        setIsOwnLock(data.user_id === user?.id);
        onLockChange?.(true);
      }
    } catch (error) {
      console.error('Failed to check lock status:', error);
    }
  };

  const acquireLock = async () => {
    try {
      const data = await api.acquireLock(nodeId, 300); // 5 minutes
      setLockStatus(data.lock);
      setIsLocked(true);
      setIsOwnLock(true);
      onLockChange?.(false);
      toast.success('Lock acquired');
    } catch (error) {
      toast.error(error.message || 'Failed to acquire lock');
    }
  };

  const releaseLock = async () => {
    try {
      await api.releaseLock(nodeId);
      setLockStatus(null);
      setIsLocked(false);
      setIsOwnLock(false);
      onLockChange?.(false);
      toast.success('Lock released');
    } catch (error) {
      toast.error('Failed to release lock');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isLocked) {
    return (
      <button
        onClick={acquireLock}
        className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
        title="Acquire edit lock to prevent others from editing"
      >
        <Unlock className="h-4 w-4" />
        Acquire Lock
      </button>
    );
  }

  if (isOwnLock) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-2 bg-green-100 border border-green-500 text-green-800 rounded text-sm">
          <Lock className="h-4 w-4" />
          You have the lock
          {timeRemaining !== null && (
            <span className="ml-2 font-mono">{formatTime(timeRemaining)}</span>
          )}
        </div>
        <button
          onClick={releaseLock}
          className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm"
        >
          Release Lock
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-4 py-3 bg-yellow-50 border border-yellow-400 text-yellow-800 rounded-lg">
      <AlertCircle className="h-5 w-5 flex-shrink-0" />
      <div className="flex-1">
        <p className="font-semibold text-sm">Content is locked</p>
        <p className="text-xs">
          Locked by <strong>{lockStatus?.user_email}</strong>
          {timeRemaining !== null && (
            <span className="ml-2">• Expires in {formatTime(timeRemaining)}</span>
          )}
        </p>
      </div>
    </div>
  );
}
