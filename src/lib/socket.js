import { io } from 'socket.io-client';

// Event emitter for cross-component communication
class EventEmitter {
  constructor() {
    this.events = {};
  }

  on(event, listener) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(listener);
    return () => this.off(event, listener);
  }

  off(event, listener) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(l => l !== listener);
  }

  emit(event, data) {
    if (!this.events[event]) return;
    this.events[event].forEach(listener => listener(data));
  }

  removeAllListeners(event) {
    if (event) {
      delete this.events[event];
    } else {
      this.events = {};
    }
  }
}

export const eventBus = new EventEmitter();

class SocketService {
  constructor() {
    this.socket = null;
    this.currentUserId = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  connect(token, userId) {
    if (this.socket) {
      return this.socket;
    }

    this.currentUserId = userId;
    this.socket = io(process.env.NEXT_PUBLIC_API_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.setupEventListeners();
    return this.socket;
  }

  setupEventListeners() {
    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected');
      this.reconnectAttempts = 0;
      eventBus.emit('socket_connected', { connected: true });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      eventBus.emit('socket_disconnected', { reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;
      eventBus.emit('socket_error', { error, attempts: this.reconnectAttempts });
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
      eventBus.emit('socket_error', { error });
    });

    // Content update events
    this.socket.on('content_updated', ({ node_id, content, user_id, user_email }) => {
      // Only update if the change was made by another user
      if (user_id !== this.currentUserId) {
        eventBus.emit('external_content_update', {
          nodeId: node_id,
          content,
          userId: user_id,
          userEmail: user_email
        });
      }
    });

    // Comment events
    this.socket.on('new_comment', (comment) => {
      eventBus.emit('new_comment', comment);
    });

    this.socket.on('comment_updated', (comment) => {
      eventBus.emit('comment_updated', comment);
    });

    this.socket.on('comment_resolved', ({ comment_id, resolved_by, resolved_at }) => {
      eventBus.emit('comment_resolved', {
        commentId: comment_id,
        resolvedBy: resolved_by,
        resolvedAt: resolved_at
      });
    });

    this.socket.on('comment_deleted', ({ comment_id }) => {
      eventBus.emit('comment_deleted', { commentId: comment_id });
    });

    // Lock events
    this.socket.on('lock_acquired', ({ node_id, user_id, user_email, expires_at }) => {
      if (user_id !== this.currentUserId) {
        eventBus.emit('content_locked', {
          nodeId: node_id,
          userId: user_id,
          userEmail: user_email,
          expiresAt: expires_at
        });
      }
    });

    this.socket.on('lock_released', ({ node_id, user_id }) => {
      eventBus.emit('content_unlocked', { nodeId: node_id, userId: user_id });
    });

    this.socket.on('lock_expired', ({ node_id }) => {
      eventBus.emit('lock_expired', { nodeId: node_id });
    });

    // Presence events
    this.socket.on('user_joined', ({ user_id, user_email, document_id }) => {
      if (user_id !== this.currentUserId) {
        eventBus.emit('user_joined', {
          userId: user_id,
          userEmail: user_email,
          documentId: document_id
        });
      }
    });

    this.socket.on('user_left', ({ user_id, user_email, document_id }) => {
      eventBus.emit('user_left', {
        userId: user_id,
        userEmail: user_email,
        documentId: document_id
      });
    });

    this.socket.on('active_users', ({ document_id, users }) => {
      eventBus.emit('active_users_update', { documentId: document_id, users });
    });

    // Approval events
    this.socket.on('approval_requested', (approval) => {
      eventBus.emit('approval_requested', approval);
    });

    this.socket.on('approval_responded', ({ approval_id, status, reviewer_email, comment }) => {
      eventBus.emit('approval_responded', {
        approvalId: approval_id,
        status,
        reviewerEmail: reviewer_email,
        comment
      });
    });

    // Activity events
    this.socket.on('new_activity', (activity) => {
      eventBus.emit('new_activity', activity);
    });

    // Template events
    this.socket.on('template_created', (template) => {
      eventBus.emit('template_created', template);
    });

    this.socket.on('template_updated', (template) => {
      eventBus.emit('template_updated', template);
    });
  }

  // Document/room management
  joinDocument(documentId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('join_document', { document_id: documentId });
    }
  }

  leaveDocument(documentId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('leave_document', { document_id: documentId });
    }
  }

  // Content update
  emitContentUpdate(nodeId, content) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('content_update', {
        node_id: nodeId,
        content,
        user_id: this.currentUserId
      });
    }
  }

  // Cursor position (for collaborative editing)
  emitCursorPosition(documentId, position) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('cursor_position', {
        document_id: documentId,
        position,
        user_id: this.currentUserId
      });
    }
  }

  // Typing indicator
  emitTypingStart(nodeId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('typing_start', {
        node_id: nodeId,
        user_id: this.currentUserId
      });
    }
  }

  emitTypingStop(nodeId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('typing_stop', {
        node_id: nodeId,
        user_id: this.currentUserId
      });
    }
  }

  // Get connection status
  isConnected() {
    return this.socket && this.socket.connected;
  }

  // Get socket ID
  getSocketId() {
    return this.socket?.id || null;
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.currentUserId = null;
      eventBus.removeAllListeners();
    }
  }

  // Reconnect
  reconnect() {
    if (this.socket) {
      this.socket.connect();
    }
  }
}

export const socketService = new SocketService();
export default socketService;