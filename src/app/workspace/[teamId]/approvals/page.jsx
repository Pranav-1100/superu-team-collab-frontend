'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { eventBus } from '@/lib/socket';
import toast from 'react-hot-toast';
import DiffViewer from '@/components/diff/DiffViewer';

function ApprovalCard({ approval, onApprove, onReject }) {
  const [showDiff, setShowDiff] = useState(false);
  const [comment, setComment] = useState('');
  const [showCommentBox, setShowCommentBox] = useState(false);

  const handleApprove = async () => {
    if (showCommentBox) {
      await onApprove(approval.id, comment);
      setComment('');
      setShowCommentBox(false);
    } else {
      setShowCommentBox(true);
    }
  };

  const handleReject = async () => {
    const reason = prompt('Please provide a reason for rejection:');
    if (reason) {
      await onReject(approval.id, reason);
    }
  };

  return (
    <div className="bg-white rounded-lg border p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg text-gray-900">
            Edit Request from {approval.requester_email}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {new Date(approval.created_at).toLocaleString()}
          </p>
        </div>
        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
          <Clock className="h-3 w-3 inline mr-1" />
          Pending
        </span>
      </div>

      {approval.comment && (
        <div className="mb-4 p-3 bg-gray-50 rounded border-l-4 border-blue-500">
          <p className="text-sm text-gray-700">{approval.comment}</p>
        </div>
      )}

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setShowDiff(!showDiff)}
          className="text-sm text-blue-600 hover:text-blue-700 underline"
        >
          {showDiff ? 'Hide Changes' : 'View Changes'}
        </button>
      </div>

      {showDiff && approval.edit_id && (
        <div className="mb-4">
          <DiffViewer edit1Id={approval.edit_id} edit2Id={approval.edit_id} />
        </div>
      )}

      {showCommentBox && (
        <div className="mb-4">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add an optional comment with your approval..."
            className="w-full border rounded p-3 text-sm"
            rows="2"
          />
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={handleApprove}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          <CheckCircle className="h-4 w-4" />
          {showCommentBox ? 'Confirm Approval' : 'Approve'}
        </button>
        <button
          onClick={handleReject}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          <XCircle className="h-4 w-4" />
          Reject
        </button>
        {showCommentBox && (
          <button
            onClick={() => {
              setShowCommentBox(false);
              setComment('');
            }}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

export default function ApprovalsPage() {
  const params = useParams();
  const { user } = useAuthStore();
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const isAdmin = user?.role === 'admin' || user?.role === 'owner';

  useEffect(() => {
    if (isAdmin) {
      fetchPendingApprovals();

      // Subscribe to approval events
      const unsubscribeRequested = eventBus.on('approval_requested', (approval) => {
        if (approval.team_id === params.teamId) {
          setPendingApprovals((prev) => [approval, ...prev]);
        }
      });

      const unsubscribeResponded = eventBus.on('approval_responded', ({ approvalId }) => {
        setPendingApprovals((prev) => prev.filter((a) => a.id !== approvalId));
      });

      return () => {
        unsubscribeRequested();
        unsubscribeResponded();
      };
    } else {
      setIsLoading(false);
    }
  }, [params.teamId, isAdmin]);

  const fetchPendingApprovals = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPendingApprovals(params.teamId);
      setPendingApprovals(data.approvals || []);
    } catch (error) {
      console.error('Failed to fetch approvals:', error);
      toast.error('Failed to load pending approvals');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (approvalId, comment) => {
    try {
      await api.approveEdit(approvalId, comment);
      setPendingApprovals((prev) => prev.filter((a) => a.id !== approvalId));
      toast.success('Edit approved successfully');
    } catch (error) {
      toast.error('Failed to approve edit');
    }
  };

  const handleReject = async (approvalId, comment) => {
    try {
      await api.rejectEdit(approvalId, comment);
      setPendingApprovals((prev) => prev.filter((a) => a.id !== approvalId));
      toast.success('Edit rejected');
    } catch (error) {
      toast.error('Failed to reject edit');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Access Restricted
          </h2>
          <p className="text-gray-600">
            Only team admins and owners can access the approval dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <CheckCircle className="h-8 w-8" />
            Pending Approvals
          </h1>
          <p className="text-gray-600 mt-1">
            Review and approve edit requests from your team members
          </p>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <span className="font-semibold">{pendingApprovals.length}</span>
            <span className="text-gray-600">pending approval{pendingApprovals.length !== 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* Approvals List */}
        {pendingApprovals.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg border">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              All caught up!
            </h3>
            <p className="text-gray-500">No pending approvals at the moment</p>
          </div>
        ) : (
          <div className="space-y-6">
            {pendingApprovals.map((approval) => (
              <ApprovalCard
                key={approval.id}
                approval={approval}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
