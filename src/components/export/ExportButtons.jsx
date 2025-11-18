'use client';

import { useState } from 'react';
import { Download, FileText, Code, FileJson } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function ExportButtons({ contentId, contentTitle }) {
  const [showMenu, setShowMenu] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const exportContent = async (format) => {
    setIsExporting(true);
    setShowMenu(false);

    try {
      let blob;
      let extension;

      switch (format) {
        case 'markdown':
          blob = await api.exportContentMarkdown(contentId);
          extension = 'md';
          break;
        case 'html':
          blob = await api.exportContentHtml(contentId);
          extension = 'html';
          break;
        case 'json':
          blob = await api.exportContentJson(contentId);
          extension = 'json';
          break;
        default:
          throw new Error('Invalid format');
      }

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${contentTitle || 'content'}.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        disabled={isExporting}
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
      >
        <Download className="h-4 w-4" />
        {isExporting ? 'Exporting...' : 'Export'}
      </button>

      {showMenu && !isExporting && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowMenu(false)}
          />

          {/* Menu */}
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border z-20">
            <button
              onClick={() => exportContent('markdown')}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left rounded-t-lg"
            >
              <FileText className="h-4 w-4 text-gray-600" />
              <div>
                <div className="font-medium text-sm">Export as Markdown</div>
                <div className="text-xs text-gray-500">.md file</div>
              </div>
            </button>

            <button
              onClick={() => exportContent('html')}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left border-t"
            >
              <Code className="h-4 w-4 text-gray-600" />
              <div>
                <div className="font-medium text-sm">Export as HTML</div>
                <div className="text-xs text-gray-500">.html file with styling</div>
              </div>
            </button>

            <button
              onClick={() => exportContent('json')}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left border-t rounded-b-lg"
            >
              <FileJson className="h-4 w-4 text-gray-600" />
              <div>
                <div className="font-medium text-sm">Export as JSON</div>
                <div className="text-xs text-gray-500">.json structured data</div>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
