'use client';

import { useState, useEffect } from 'react';
import { diffWords } from 'diff';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function DiffViewer({ edit1Id, edit2Id, nodeId }) {
  const [diffData, setDiffData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState('inline'); // 'inline' or 'split'

  useEffect(() => {
    fetchDiff();
  }, [edit1Id, edit2Id]);

  const fetchDiff = async () => {
    setIsLoading(true);
    try {
      const data = await api.compareEdits(edit1Id, edit2Id, 'json');
      setDiffData(data);
    } catch (error) {
      console.error('Failed to fetch diff:', error);
      toast.error('Failed to load version comparison');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!diffData) {
    return (
      <div className="text-center p-8 text-gray-500">
        Failed to load diff data
      </div>
    );
  }

  return (
    <div className="diff-viewer bg-white rounded-lg border p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Version Comparison</h3>
        <div className="flex items-center gap-3">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
          >
            <option value="inline">Inline View</option>
            <option value="split">Split View</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-6 mb-6 p-4 bg-gray-50 rounded">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-green-500 rounded"></span>
          <span className="text-sm">
            <strong>{diffData.additions}</strong> additions
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-red-500 rounded"></span>
          <span className="text-sm">
            <strong>{diffData.deletions}</strong> deletions
          </span>
        </div>
      </div>

      {/* Diff Content */}
      {viewMode === 'inline' ? (
        <InlineDiff differences={diffData.differences} />
      ) : (
        <SplitDiff
          oldContent={diffData.edit1?.new_content || ''}
          newContent={diffData.edit2?.new_content || ''}
        />
      )}

      {/* Edit Info */}
      <div className="mt-6 pt-6 border-t grid grid-cols-2 gap-4 text-sm">
        <div>
          <h4 className="font-semibold mb-2">Version 1</h4>
          <p className="text-gray-600">
            {new Date(diffData.edit1?.created_at).toLocaleString()}
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Version 2</h4>
          <p className="text-gray-600">
            {new Date(diffData.edit2?.created_at).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
}

function InlineDiff({ differences }) {
  return (
    <div className="diff-content border rounded p-4 bg-gray-50 font-mono text-sm overflow-x-auto">
      {differences.map((part, index) => (
        <span
          key={index}
          className={
            part.added
              ? 'bg-green-100 text-green-800 px-1'
              : part.removed
              ? 'bg-red-100 text-red-800 px-1 line-through'
              : ''
          }
        >
          {part.value}
        </span>
      ))}
    </div>
  );
}

function SplitDiff({ oldContent, newContent }) {
  const differences = diffWords(oldContent, newContent);

  const oldParts = [];
  const newParts = [];

  differences.forEach((part) => {
    if (part.removed) {
      oldParts.push({ text: part.value, type: 'removed' });
    } else if (part.added) {
      newParts.push({ text: part.value, type: 'added' });
    } else {
      oldParts.push({ text: part.value, type: 'unchanged' });
      newParts.push({ text: part.value, type: 'unchanged' });
    }
  });

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="border rounded">
        <div className="bg-gray-100 px-4 py-2 border-b font-semibold text-sm">
          Old Version
        </div>
        <div className="p-4 bg-gray-50 font-mono text-sm overflow-x-auto max-h-96 overflow-y-auto">
          {oldParts.map((part, index) => (
            <span
              key={index}
              className={
                part.type === 'removed'
                  ? 'bg-red-100 text-red-800 px-1 line-through'
                  : ''
              }
            >
              {part.text}
            </span>
          ))}
        </div>
      </div>

      <div className="border rounded">
        <div className="bg-gray-100 px-4 py-2 border-b font-semibold text-sm">
          New Version
        </div>
        <div className="p-4 bg-gray-50 font-mono text-sm overflow-x-auto max-h-96 overflow-y-auto">
          {newParts.map((part, index) => (
            <span
              key={index}
              className={
                part.type === 'added' ? 'bg-green-100 text-green-800 px-1' : ''
              }
            >
              {part.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
