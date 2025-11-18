'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Activity, TrendingUp, Users, FileText, MessageSquare, Settings } from 'lucide-react';
import api from '@/lib/api';
import { eventBus } from '@/lib/socket';
import toast from 'react-hot-toast';

const ACTION_ICONS = {
  content_created: <FileText className="h-4 w-4" />,
  content_edited: <Settings className="h-4 w-4" />,
  comment_added: <MessageSquare className="h-4 w-4" />,
  member_added: <Users className="h-4 w-4" />,
  template_created: <FileText className="h-4 w-4" />,
  approval_requested: <Activity className="h-4 w-4" />,
  approval_approved: <Activity className="h-4 w-4" />,
  approval_rejected: <Activity className="h-4 w-4" />,
};

function StatCard({ title, value, icon, color = 'blue' }) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className="bg-white rounded-lg border p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function ActivityItem({ activity }) {
  const icon = ACTION_ICONS[activity.action_type] || <Activity className="h-4 w-4" />;

  return (
    <div className="flex items-start gap-4 p-4 bg-white border rounded-lg hover:shadow-md transition-shadow">
      <div className="p-2 bg-blue-50 rounded-full text-blue-600">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm">
          <strong className="font-semibold">{activity.user_email}</strong>{' '}
          <span className="text-gray-600">
            {activity.action_type.replace(/_/g, ' ')}
          </span>
        </p>
        {activity.metadata?.resource_name && (
          <p className="text-sm text-gray-600 mt-1">
            {activity.metadata.resource_name}
          </p>
        )}
        <p className="text-xs text-gray-400 mt-1">
          {new Date(activity.created_at).toLocaleString()}
        </p>
      </div>
    </div>
  );
}

export default function ActivityPage() {
  const params = useParams();
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchActivityData();

    // Subscribe to new activity events
    const unsubscribe = eventBus.on('new_activity', (activity) => {
      if (activity.team_id === params.teamId) {
        setActivities((prev) => [activity, ...prev]);
      }
    });

    return () => unsubscribe();
  }, [params.teamId, filter]);

  const fetchActivityData = async () => {
    setIsLoading(true);
    try {
      const [activityData, statsData] = await Promise.all([
        api.getTeamActivity(params.teamId, filter !== 'all' ? filter : null),
        api.getActivityStats(params.teamId),
      ]);

      setActivities(activityData.activities || []);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch activity:', error);
      toast.error('Failed to load activity');
    } finally {
      setIsLoading(false);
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Activity className="h-8 w-8" />
            Team Activity
          </h1>
          <p className="text-gray-600 mt-1">
            Track what's happening in your team
          </p>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total Actions"
              value={stats.total_actions}
              icon={<TrendingUp className="h-6 w-6" />}
              color="blue"
            />
            <StatCard
              title="Content Created"
              value={stats.action_counts?.content_created || 0}
              icon={<FileText className="h-6 w-6" />}
              color="green"
            />
            <StatCard
              title="Edits Made"
              value={stats.action_counts?.content_edited || 0}
              icon={<Settings className="h-6 w-6" />}
              color="purple"
            />
            <StatCard
              title="Comments"
              value={stats.action_counts?.comment_added || 0}
              icon={<MessageSquare className="h-6 w-6" />}
              color="orange"
            />
          </div>
        )}

        {/* Most Active Users */}
        {stats?.most_active_users && stats.most_active_users.length > 0 && (
          <div className="bg-white rounded-lg border p-6 mb-8">
            <h2 className="text-lg font-semibold mb-4">Most Active Users</h2>
            <div className="space-y-3">
              {stats.most_active_users.slice(0, 5).map((user, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{user.user_email}</span>
                  <span className="text-sm text-gray-600">{user.action_count} actions</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter */}
        <div className="bg-white rounded-lg border p-4 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filter by Action Type
          </label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border rounded px-4 py-2 w-full md:w-auto"
          >
            <option value="all">All Activities</option>
            <option value="content_created">Content Created</option>
            <option value="content_edited">Content Edited</option>
            <option value="comment_added">Comments</option>
            <option value="member_added">Members Added</option>
            <option value="template_created">Templates Created</option>
          </select>
        </div>

        {/* Activity Timeline */}
        <div className="space-y-3">
          {activities.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No activity found</p>
            </div>
          ) : (
            activities.map((activity) => (
              <ActivityItem key={activity.id} activity={activity} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
