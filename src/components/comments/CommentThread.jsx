'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, Reply, Check, Trash2, Edit2 } from 'lucide-react';
import api from '@/lib/api';
import { eventBus } from '@/lib/socket';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';
import { sanitizeText } from '@/lib/sanitizer';

function Comment({ comment, onResolve, onDelete, onReply, depth = 0 }) {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyContent, setReplyContent] = useState('');

  const isAuthor = user?.id === comment.user_id;

  const handleEdit = async () => {
    try {
      await api.updateComment(comment.id, sanitizeText(editContent));
      setIsEditing(false);
      toast.success('Comment updated');
    } catch (error) {
      toast.error('Failed to update comment');
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim()) return;
    try {
      await onReply(comment.id, replyContent);
      setReplyContent('');
      setShowReplyBox(false);
    } catch (error) {
      toast.error('Failed to add reply');
    }
  };

  return (
    <div className={`border-l-2 ${comment.resolved ? 'border-green-500' : 'border-gray-300'} pl-4 mb-3 ${depth > 0 ? 'ml-6' : ''}`}>
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <div className="flex items-start justify-between mb-2">
          <div>
            <strong className="text-sm font-semibold">{comment.user_email}</strong>
            <span className="text-gray-500 text-xs ml-2">
              {new Date(comment.created_at).toLocaleString()}
            </span>
            {comment.resolved && (
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                ✓ Resolved
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!comment.resolved && (
              <button
                onClick={() => onResolve(comment.id)}
                className="text-gray-600 hover:text-green-600 p-1"
                title="Resolve comment"
              >
                <Check className="h-4 w-4" />
              </button>
            )}
            {isAuthor && (
              <>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="text-gray-600 hover:text-blue-600 p-1"
                  title="Edit comment"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onDelete(comment.id)}
                  className="text-gray-600 hover:text-red-600 p-1"
                  title="Delete comment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              onClick={() => setShowReplyBox(!showReplyBox)}
              className="text-gray-600 hover:text-blue-600 p-1"
              title="Reply"
            >
              <Reply className="h-4 w-4" />
            </button>
          </div>
        </div>

        {isEditing ? (
          <div className="mt-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full border rounded p-2 text-sm"
              rows="3"
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleEdit}
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
              >
                Save
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
        )}

        {showReplyBox && (
          <div className="mt-3 border-t pt-3">
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Write a reply..."
              className="w-full border rounded p-2 text-sm"
              rows="2"
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleReply}
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
              >
                Reply
              </button>
              <button
                onClick={() => setShowReplyBox(false)}
                className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {comment.resolved && comment.resolved_by && (
          <p className="mt-2 text-xs text-gray-500">
            Resolved by {comment.resolved_by} on {new Date(comment.resolved_at).toLocaleString()}
          </p>
        )}
      </div>

      {/* Render replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-2">
          {comment.replies.map((reply) => (
            <Comment
              key={reply.id}
              comment={reply}
              onResolve={onResolve}
              onDelete={onDelete}
              onReply={onReply}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentThread({ nodeId }) {
  const { user } = useAuthStore();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showOnlyUnresolved, setShowOnlyUnresolved] = useState(false);

  useEffect(() => {
    fetchComments();

    // Subscribe to real-time comment events
    const unsubscribeNew = eventBus.on('new_comment', (comment) => {
      if (comment.node_id === nodeId) {
        setComments((prev) => [...prev, comment]);
      }
    });

    const unsubscribeResolved = eventBus.on('comment_resolved', ({ commentId }) => {
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, resolved: true } : c))
      );
    });

    const unsubscribeDeleted = eventBus.on('comment_deleted', ({ commentId }) => {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    });

    return () => {
      unsubscribeNew();
      unsubscribeResolved();
      unsubscribeDeleted();
    };
  }, [nodeId]);

  const fetchComments = async () => {
    setIsLoading(true);
    try {
      const data = await api.getComments(nodeId);
      setComments(data.comments || []);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
      toast.error('Failed to load comments');
    } finally {
      setIsLoading(false);
    }
  };

  const addComment = async () => {
    if (!newComment.trim()) return;

    try {
      const sanitized = sanitizeText(newComment);
      await api.addComment(nodeId, sanitized);
      setNewComment('');
      toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    }
  };

  const handleResolve = async (commentId) => {
    try {
      await api.resolveComment(commentId);
      toast.success('Comment resolved');
    } catch (error) {
      toast.error('Failed to resolve comment');
    }
  };

  const handleDelete = async (commentId) => {
    if (!confirm('Delete this comment?')) return;

    try {
      await api.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success('Comment deleted');
    } catch (error) {
      toast.error('Failed to delete comment');
    }
  };

  const handleReply = async (parentCommentId, content) => {
    const sanitized = sanitizeText(content);
    await api.addComment(nodeId, sanitized, parentCommentId);
    toast.success('Reply added');
  };

  const filteredComments = showOnlyUnresolved
    ? comments.filter((c) => !c.resolved)
    : comments;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="comments-section bg-gray-50 rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Comments ({comments.length})
        </h3>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showOnlyUnresolved}
            onChange={(e) => setShowOnlyUnresolved(e.target.checked)}
            className="rounded"
          />
          Show only unresolved
        </label>
      </div>

      {/* New comment input */}
      <div className="mb-6 bg-white rounded-lg p-4 shadow-sm">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          className="w-full border rounded p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows="3"
        />
        <button
          onClick={addComment}
          disabled={!newComment.trim()}
          className="mt-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Add Comment
        </button>
      </div>

      {/* Comments list */}
      <div className="space-y-3">
        {filteredComments.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            {showOnlyUnresolved ? 'No unresolved comments' : 'No comments yet'}
          </p>
        ) : (
          filteredComments.map((comment) => (
            <Comment
              key={comment.id}
              comment={comment}
              onResolve={handleResolve}
              onDelete={handleDelete}
              onReply={handleReply}
            />
          ))
        )}
      </div>
    </div>
  );
}
