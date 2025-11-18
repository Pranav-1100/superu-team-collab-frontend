const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

if (!API_BASE_URL) {
  throw new Error('NEXT_PUBLIC_API_URL environment variable is not set');
}
class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  getHeaders(includeAuth = true) {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (includeAuth) {
      const token = localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  async handleResponse(response) {
    const data = await response.json();
    
    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/auth/login';
      }
      throw new Error(data.message || 'API request failed');
    }
    
    return data;
  }

  // Auth endpoints
  async login(email, password) {
    const response = await fetch(`${this.baseUrl}/login`, {
      method: 'POST',
      headers: this.getHeaders(false),
      body: JSON.stringify({ email, password }),
    });
    return this.handleResponse(response);
  }

  async register(userData) {
    const response = await fetch(`${this.baseUrl}/register`, {
      method: 'POST',
      headers: this.getHeaders(false),
      body: JSON.stringify(userData),
    });
    return this.handleResponse(response);
  }

  async getCurrentUser() {
    const response = await fetch(`${this.baseUrl}/auth/user`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Team endpoints
  async createTeam(name) {
    const response = await fetch(`${this.baseUrl}/team/create`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name }),
    });
    return this.handleResponse(response);
  }

  async inviteTeamMember(teamId, email, role) {
    const response = await fetch(`${this.baseUrl}/team/invite`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ team_id: teamId, email, role }),
    });
    return this.handleResponse(response);
  }

  async getTeamMembers(teamId) {
    const response = await fetch(`${this.baseUrl}/team/members/${teamId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Content endpoints
  async scrapeContent(url, teamId) {
    const response = await fetch(`${this.baseUrl}/content/scrape`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ url, team_id: teamId }),
    });
    return this.handleResponse(response);
  }

  async getContent(contentId) {
    const response = await fetch(`${this.baseUrl}/content/${contentId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async updateNodeContent(nodeId, content) {
    const response = await fetch(`${this.baseUrl}/content/node/${nodeId}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ content }),
    });
    return this.handleResponse(response);
  }

  async getTeamContent(teamId) {
    const response = await fetch(`${this.baseUrl}/content/team/${teamId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Additional Auth endpoints
  async refreshToken() {
    const response = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async changePassword(currentPassword, newPassword) {
    const response = await fetch(`${this.baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    return this.handleResponse(response);
  }

  async getUserInfo() {
    const response = await fetch(`${this.baseUrl}/user/info`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Additional Team endpoints
  async getTeams() {
    const response = await fetch(`${this.baseUrl}/user/teams`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getTeam(teamId) {
    const response = await fetch(`${this.baseUrl}/team/${teamId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async updateTeam(teamId, name) {
    const response = await fetch(`${this.baseUrl}/team/${teamId}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ name }),
    });
    return this.handleResponse(response);
  }

  async deleteTeam(teamId) {
    const response = await fetch(`${this.baseUrl}/team/${teamId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async acceptInvite(code) {
    const response = await fetch(`${this.baseUrl}/team/invite/accept/${code}`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async updateTeamMemberRole(teamId, userId, role) {
    const response = await fetch(`${this.baseUrl}/team/member/role`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ team_id: teamId, user_id: userId, role }),
    });
    return this.handleResponse(response);
  }

  async removeTeamMember(teamId, userId) {
    const response = await fetch(`${this.baseUrl}/team/member/${userId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ team_id: teamId }),
    });
    return this.handleResponse(response);
  }

  async leaveTeam(teamId) {
    const response = await fetch(`${this.baseUrl}/team/leave/${teamId}`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Additional Content endpoints
  async searchContent(teamId, query) {
    const response = await fetch(`${this.baseUrl}/content/search?team_id=${teamId}&query=${encodeURIComponent(query)}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async deleteContent(contentId) {
    const response = await fetch(`${this.baseUrl}/content/${contentId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getNodeContent(nodeId) {
    const response = await fetch(`${this.baseUrl}/content/node/${nodeId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Content Locking endpoints (v3.0)
  async acquireLock(nodeId, duration = 300) {
    const response = await fetch(`${this.baseUrl}/locks/acquire/${nodeId}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ duration }),
    });
    return this.handleResponse(response);
  }

  async releaseLock(nodeId) {
    const response = await fetch(`${this.baseUrl}/locks/release/${nodeId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getLockStatus(nodeId) {
    const response = await fetch(`${this.baseUrl}/locks/status/${nodeId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async cleanupLocks() {
    const response = await fetch(`${this.baseUrl}/locks/cleanup`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Comments endpoints (v3.0)
  async addComment(nodeId, content, parentCommentId = null, position = null) {
    const response = await fetch(`${this.baseUrl}/comments/${nodeId}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ content, parent_comment_id: parentCommentId, position }),
    });
    return this.handleResponse(response);
  }

  async getComments(nodeId) {
    const response = await fetch(`${this.baseUrl}/comments/${nodeId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async updateComment(commentId, content) {
    const response = await fetch(`${this.baseUrl}/comments/${commentId}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ content }),
    });
    return this.handleResponse(response);
  }

  async resolveComment(commentId) {
    const response = await fetch(`${this.baseUrl}/comments/${commentId}/resolve`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async deleteComment(commentId) {
    const response = await fetch(`${this.baseUrl}/comments/${commentId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Templates endpoints (v3.0)
  async createTemplate(teamId, name, description, structure, isPublic = false) {
    const response = await fetch(`${this.baseUrl}/templates/create`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ team_id: teamId, name, description, structure, is_public: isPublic }),
    });
    return this.handleResponse(response);
  }

  async getTeamTemplates(teamId) {
    const response = await fetch(`${this.baseUrl}/templates/team/${teamId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getTemplate(templateId) {
    const response = await fetch(`${this.baseUrl}/templates/${templateId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async useTemplate(templateId, title) {
    const response = await fetch(`${this.baseUrl}/templates/use/${templateId}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ title }),
    });
    return this.handleResponse(response);
  }

  async updateTemplate(templateId, updates) {
    const response = await fetch(`${this.baseUrl}/templates/${templateId}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });
    return this.handleResponse(response);
  }

  async deleteTemplate(templateId) {
    const response = await fetch(`${this.baseUrl}/templates/${templateId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Diff/Version Comparison endpoints (v3.0)
  async compareEdits(edit1Id, edit2Id, format = 'json') {
    const response = await fetch(`${this.baseUrl}/diff/compare/${edit1Id}/${edit2Id}?format=${format}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async compareWithCurrent(nodeId, editId, format = 'json') {
    const response = await fetch(`${this.baseUrl}/diff/compare-current/${nodeId}/${editId}?format=${format}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getDiffStats(nodeId) {
    const response = await fetch(`${this.baseUrl}/diff/stats/${nodeId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Export endpoints (v3.0)
  async exportContentMarkdown(contentId) {
    const response = await fetch(`${this.baseUrl}/export/${contentId}/markdown`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) {
      throw new Error('Export failed');
    }
    return response.blob();
  }

  async exportContentHtml(contentId) {
    const response = await fetch(`${this.baseUrl}/export/${contentId}/html`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) {
      throw new Error('Export failed');
    }
    return response.blob();
  }

  async exportContentJson(contentId) {
    const response = await fetch(`${this.baseUrl}/export/${contentId}/json`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) {
      throw new Error('Export failed');
    }
    return response.blob();
  }

  // Activity Feed endpoints (v3.0)
  async getTeamActivity(teamId, actionType = null) {
    const url = actionType
      ? `${this.baseUrl}/activity/team/${teamId}?action_type=${actionType}`
      : `${this.baseUrl}/activity/team/${teamId}`;
    const response = await fetch(url, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getUserActivity(teamId, userId) {
    const response = await fetch(`${this.baseUrl}/activity/team/${teamId}/user/${userId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async getActivityStats(teamId) {
    const response = await fetch(`${this.baseUrl}/activity/team/${teamId}/stats`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  // Approval Workflow endpoints (v3.0)
  async requestApproval(editId, message = null) {
    const response = await fetch(`${this.baseUrl}/approvals/request/${editId}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ message }),
    });
    return this.handleResponse(response);
  }

  async getPendingApprovals(teamId) {
    const response = await fetch(`${this.baseUrl}/approvals/pending/${teamId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }

  async approveEdit(approvalId, comment = null) {
    const response = await fetch(`${this.baseUrl}/approvals/${approvalId}/approve`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ comment }),
    });
    return this.handleResponse(response);
  }

  async rejectEdit(approvalId, comment = null) {
    const response = await fetch(`${this.baseUrl}/approvals/${approvalId}/reject`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ comment }),
    });
    return this.handleResponse(response);
  }

  async getApprovalHistory(contentId) {
    const response = await fetch(`${this.baseUrl}/approvals/history/${contentId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(response);
  }
}

export const api = new ApiService();
export default api;