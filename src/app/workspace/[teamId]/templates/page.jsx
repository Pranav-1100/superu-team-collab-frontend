'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FileText, Plus, Globe, Lock, Trash2, Edit2, Download } from 'lucide-react';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';
import { eventBus } from '@/lib/socket';

export default function TemplatesPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    is_public: false,
  });

  useEffect(() => {
    fetchTemplates();

    // Subscribe to template events
    const unsubscribeCreated = eventBus.on('template_created', (template) => {
      if (template.team_id === params.teamId) {
        setTemplates((prev) => [template, ...prev]);
      }
    });

    const unsubscribeUpdated = eventBus.on('template_updated', (template) => {
      setTemplates((prev) =>
        prev.map((t) => (t.id === template.id ? template : t))
      );
    });

    return () => {
      unsubscribeCreated();
      unsubscribeUpdated();
    };
  }, [params.teamId]);

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const data = await api.getTeamTemplates(params.teamId);
      setTemplates(data.templates || []);
    } catch (error) {
      console.error('Failed to fetch templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTemplate = async () => {
    if (!newTemplate.name.trim()) {
      toast.error('Please enter a template name');
      return;
    }

    try {
      const structure = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Template Title' }],
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Start writing your template content here...' }],
          },
        ],
      };

      await api.createTemplate(
        params.teamId,
        newTemplate.name,
        newTemplate.description,
        structure,
        newTemplate.is_public
      );

      setShowCreateModal(false);
      setNewTemplate({ name: '', description: '', is_public: false });
      toast.success('Template created successfully');
      fetchTemplates();
    } catch (error) {
      toast.error('Failed to create template');
    }
  };

  const handleUseTemplate = async (templateId, templateName) => {
    const title = prompt(`Enter a title for the new content:`, `Copy of ${templateName}`);
    if (!title) return;

    try {
      const data = await api.useTemplate(templateId, title);
      toast.success('Content created from template');
      router.push(`/workspace/${params.teamId}/edit/${data.content_id}`);
    } catch (error) {
      toast.error('Failed to create content from template');
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      await api.deleteTemplate(templateId);
      setTemplates((prev) => prev.filter((t) => t.id !== templateId));
      toast.success('Template deleted');
    } catch (error) {
      toast.error('Failed to delete template');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Content Templates</h1>
            <p className="text-gray-600 mt-1">
              Create reusable templates for your team
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5" />
            Create Template
          </button>
        </div>

        {/* Templates Grid */}
        {templates.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No templates yet</h3>
            <p className="text-gray-500 mb-6">Create your first template to get started</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create Template
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className="bg-white rounded-lg border border-gray-200 hover:shadow-lg transition-shadow p-6"
              >
                <div className="flex items-start justify-between mb-3">
                  <FileText className="h-8 w-8 text-blue-600" />
                  <div className="flex gap-1">
                    {template.creator_id === user?.id && (
                      <button
                        onClick={() => handleDeleteTemplate(template.id)}
                        className="p-1 text-gray-400 hover:text-red-600"
                        title="Delete template"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-semibold text-lg text-gray-900 mb-2">
                  {template.name}
                </h3>
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {template.description || 'No description'}
                </p>

                <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                  <div className="flex items-center gap-1">
                    {template.is_public ? (
                      <>
                        <Globe className="h-3 w-3" />
                        Public
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        Private
                      </>
                    )}
                  </div>
                  <span>Used {template.usage_count || 0} times</span>
                </div>

                <button
                  onClick={() => handleUseTemplate(template.id, template.name)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Use Template
                </button>

                <div className="mt-3 text-xs text-gray-400">
                  Created {new Date(template.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Template Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h2 className="text-xl font-bold mb-4">Create New Template</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    value={newTemplate.name}
                    onChange={(e) =>
                      setNewTemplate({ ...newTemplate, name: e.target.value })
                    }
                    className="w-full border rounded px-3 py-2"
                    placeholder="e.g., Blog Post Template"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={newTemplate.description}
                    onChange={(e) =>
                      setNewTemplate({ ...newTemplate, description: e.target.value })
                    }
                    className="w-full border rounded px-3 py-2"
                    rows="3"
                    placeholder="Describe what this template is for..."
                  />
                </div>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newTemplate.is_public}
                    onChange={(e) =>
                      setNewTemplate({ ...newTemplate, is_public: e.target.checked })
                    }
                    className="rounded"
                  />
                  <span className="text-sm">Make this template public</span>
                </label>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleCreateTemplate}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Create
                </button>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewTemplate({ name: '', description: '', is_public: false });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
