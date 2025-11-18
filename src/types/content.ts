export interface ContentItem {
    id: string;
    title: string;
    url: string;
    created_at: string;
    updated_at: string;
    meta?: Record<string, any>;
  }

  export interface ContentListResponse {
    content: ContentItem[];
  }

  export interface ContentDetailsResponse {
    content: {
      id: string;
      title: string;
      url: string;
      team_id: string;
      meta: Record<string, any>;
      tree: {
        id: string;
        title: string;
        type: string;
        level: number;
        children: Array<any>;
      };
      created_at: string;
      updated_at: string;
    };
  }

  export interface NodeContentResponse {
    node: {
      id: string;
      title: string;
      content: string;
      type: string;
      level: number;
    };
  }

  // v3.0 Feature Types

  export interface ContentEdit {
    id: string;
    content_id: string;
    node_id: string;
    user_id: string;
    old_content: string;
    new_content: string;
    created_at: string;
  }

  export interface ContentLock {
    id: string;
    node_id: string;
    user_id: string;
    user_email: string;
    acquired_at: string;
    expires_at: string;
  }

  export interface Comment {
    id: string;
    node_id: string;
    user_id: string;
    user_email: string;
    content: string;
    parent_comment_id?: string;
    position?: number;
    resolved: boolean;
    resolved_by?: string;
    resolved_at?: string;
    created_at: string;
    updated_at: string;
    replies?: Comment[];
  }

  export interface ContentTemplate {
    id: string;
    team_id: string;
    creator_id: string;
    creator_email?: string;
    name: string;
    description: string;
    structure: Record<string, any>;
    is_public: boolean;
    usage_count: number;
    created_at: string;
    updated_at: string;
  }

  export interface ActivityLog {
    id: string;
    team_id: string;
    user_id: string;
    user_email: string;
    action_type: string;
    resource_type: string;
    resource_id: string;
    metadata: Record<string, any>;
    created_at: string;
  }

  export interface ApprovalRequest {
    id: string;
    edit_id: string;
    requester_id: string;
    requester_email: string;
    reviewer_id?: string;
    reviewer_email?: string;
    status: 'pending' | 'approved' | 'rejected';
    comment?: string;
    created_at: string;
    reviewed_at?: string;
  }

  export interface DiffResult {
    edit1: ContentEdit;
    edit2: ContentEdit;
    differences: Array<{
      added?: boolean;
      removed?: boolean;
      value: string;
    }>;
    additions: number;
    deletions: number;
    format: 'json' | 'html' | 'unified';
  }

  export interface ActivityStats {
    total_actions: number;
    action_counts: Record<string, number>;
    most_active_users: Array<{
      user_email: string;
      action_count: number;
    }>;
    recent_activity: ActivityLog[];
  }