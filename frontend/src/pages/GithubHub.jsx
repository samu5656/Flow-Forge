import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  Github,
  ExternalLink,
  Link2,
  CheckCircle2,
  Unlink,
  RefreshCw,
  Plus,
  Loader2,
  AlertCircle,
  FolderGit2,
  Check,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useSocket } from '../context/SocketContext';
import { githubApi } from '../api/client';

const formatRelativeTime = (dateStr) => {
  if (!dateStr) return 'Just now';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const diffInSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffInSec < 60) return `${Math.max(1, diffInSec)}s ago`;
  const diffInMin = Math.floor(diffInSec / 60);
  if (diffInMin < 60) return `${diffInMin}m ago`;
  const diffInHours = Math.floor(diffInMin / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

const getPayloadDetails = (d) => {
  let p = d.payload;
  if (typeof p === 'string') {
    try { p = JSON.parse(p); } catch (e) { p = {}; }
  } else if (!p) {
    p = {};
  }

  const event = d.eventType || d.event;
  if (event === 'ping') {
    return `Repository connection verified (${d.repositoryFullName || p.repository?.full_name || 'repository'})`;
  }
  if (event === 'push') {
    const commitCount = p.commits?.length || 0;
    const author = p.pusher?.name || p.sender?.login || 'team member';
    const branch = p.ref ? p.ref.replace('refs/heads/', '') : 'main';
    return `Pushed ${commitCount} commit${commitCount === 1 ? '' : 's'} to ${branch} by ${author}`;
  }
  if (event === 'issues') {
    return `Issue ${d.action || 'updated'}: "${p.issue?.title || 'Untitled'}"`;
  }
  if (event === 'pull_request') {
    return `Pull Request #${p.pull_request?.number || ''} ${d.action || 'updated'}: "${p.pull_request?.title || 'Untitled'}"`;
  }
  return d.details || `Repository activity recorded for ${d.repositoryFullName || p.repository?.full_name || 'repository'}`;
};

const EVENT_STATUS_LABELS = {
  PROCESSED: 'Synced',
  PENDING: 'Pending',
  FAILED: 'Attention Needed',
};

export const GithubHub = () => {
  const { currentOrg, currentProject } = useWorkspace();

  const [projectRepos, setProjectRepos] = useState([]);
  const [userRepos, setUserRepos] = useState([]);
  const [loadingProjectRepos, setLoadingProjectRepos] = useState(false);
  const [loadingUserRepos, setLoadingUserRepos] = useState(false);
  const [isGithubConnected, setIsGithubConnected] = useState(false);
  const [connectingOAuth, setConnectingOAuth] = useState(false);
  const [disconnectingAccount, setDisconnectingAccount] = useState(false);
  const [activeTab, setActiveTab] = useState('repositories');
  const [statusMessage, setStatusMessage] = useState(null);

  // Link Repo Modal
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [selectedRepoId, setSelectedRepoId] = useState('');
  const [linkingRepo, setLinkingRepo] = useState(false);
  const [linkError, setLinkError] = useState('');

  const { socket } = useSocket();
  const [webhookDeliveries, setWebhookDeliveries] = useState([]);
  const [loadingWebhooks, setLoadingWebhooks] = useState(false);

  const fetchWebhookDeliveries = async () => {
    setLoadingWebhooks(true);
    try {
      const res = await githubApi.getWebhooks();
      const list = res.data?.data || [];
      setWebhookDeliveries(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn('Could not fetch repository activity:', err);
    } finally {
      setLoadingWebhooks(false);
    }
  };

  useEffect(() => {
    fetchWebhookDeliveries();
  }, [activeTab]);

  useEffect(() => {
    if (!socket) return;
    const handleNewDelivery = (event) => {
      setWebhookDeliveries((prev) => {
        const id = event.deliveryId || event.id;
        const exists = prev.some((d) => (d.deliveryId || d.id) === id);
        if (exists) {
          return prev.map((d) => ((d.deliveryId || d.id) === id ? { ...d, ...event } : d));
        }
        return [event, ...prev];
      });
    };

    socket.on('webhook:delivered', handleNewDelivery);
    socket.on('webhook:queued', handleNewDelivery);

    return () => {
      socket.off('webhook:delivered', handleNewDelivery);
      socket.off('webhook:queued', handleNewDelivery);
    };
  }, [socket]);

  const fetchProjectRepos = async () => {
    if (!currentOrg?.id || !currentProject?.id) {
      setProjectRepos([]);
      return;
    }
    setLoadingProjectRepos(true);
    try {
      const res = await githubApi.getProjectRepos(currentOrg.id, currentProject.id);
      const list = res.data?.data || [];
      setProjectRepos(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn('Could not fetch project repositories:', err);
      setProjectRepos([]);
    } finally {
      setLoadingProjectRepos(false);
    }
  };

  const checkGithubConnection = async () => {
    setLoadingUserRepos(true);
    try {
      const res = await githubApi.getRepositories();
      const list = res.data?.data || [];
      setUserRepos(Array.isArray(list) ? list : []);
      setIsGithubConnected(true);
    } catch (err) {
      if (err.response?.status === 404) {
        setIsGithubConnected(false);
      } else {
        console.warn('Error querying GitHub repos:', err);
      }
      setUserRepos([]);
    } finally {
      setLoadingUserRepos(false);
    }
  };

  useEffect(() => {
    fetchProjectRepos();
    checkGithubConnection();
  }, [currentOrg?.id, currentProject?.id]);

  const handleConnectGithub = async () => {
    setConnectingOAuth(true);
    setStatusMessage(null);
    try {
      const res = await githubApi.getConnectUrl();
      const url = res.data?.data?.url;
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      console.error('Failed to get GitHub auth URL:', err);
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Unable to start GitHub connection.',
      });
      setConnectingOAuth(false);
    }
  };

  const handleDisconnectGithub = async () => {
    if (!window.confirm('Disconnect your GitHub account from FlowForge?')) return;
    setDisconnectingAccount(true);
    setStatusMessage(null);
    try {
      await githubApi.disconnect();
      setIsGithubConnected(false);
      setUserRepos([]);
      setStatusMessage({
        type: 'success',
        text: 'GitHub account disconnected.',
      });
    } catch (err) {
      console.error('Failed to disconnect GitHub:', err);
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to disconnect GitHub account.',
      });
    } finally {
      setDisconnectingAccount(false);
    }
  };

  const handleOpenLinkModal = () => {
    setIsLinkModalOpen(true);
    setLinkError('');
    checkGithubConnection();
  };

  const handleLinkRepository = async (e) => {
    e.preventDefault();
    if (!selectedRepoId || !currentOrg?.id || !currentProject?.id) return;
    setLinkingRepo(true);
    setLinkError('');

    try {
      const res = await githubApi.connectProjectRepo(currentOrg.id, currentProject.id, {
        githubRepoId: selectedRepoId,
      });
      if (res.data?.success) {
        setIsLinkModalOpen(false);
        setSelectedRepoId('');
        await fetchProjectRepos();
      }
    } catch (err) {
      console.error('Failed to link repo:', err);
      setLinkError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to link GitHub repository.'
      );
    } finally {
      setLinkingRepo(false);
    }
  };

  const handleUnlinkRepository = async (repoId) => {
    if (!window.confirm('Unlink this repository from the project?')) return;
    try {
      await githubApi.disconnectProjectRepo(currentOrg.id, currentProject.id, repoId);
      setProjectRepos((prev) => prev.filter((r) => r.id !== repoId));
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to unlink repository.',
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            GitHub Integration
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Connect your GitHub account, link repositories to <span className="text-brand-300 font-semibold">{currentProject?.name || 'your project'}</span>, and monitor repository updates.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {isGithubConnected ? (
            <button
              onClick={handleDisconnectGithub}
              disabled={disconnectingAccount}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-500/10 text-rose-300 hover:text-rose-200 text-xs font-semibold border border-rose-500/30 flex items-center space-x-2 transition-all disabled:opacity-50"
            >
              <Unlink className="w-3.5 h-3.5" />
              <span>Disconnect GitHub</span>
            </button>
          ) : (
            <button
              onClick={handleConnectGithub}
              disabled={connectingOAuth}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 flex items-center space-x-2 transition-colors shadow-md"
            >
              <Github className="w-4 h-4 text-white" />
              <span>{connectingOAuth ? 'Connecting to GitHub...' : 'Connect GitHub Account'}</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="p-0.5 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Account Status Card */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-white shrink-0">
            <Github className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-white">GitHub Account</h3>
              <span
                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  isGithubConnected
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                }`}
              >
                {isGithubConnected ? 'Connected' : 'Not Connected'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isGithubConnected
                ? `Connected and authorized. ${userRepos.length} repositories available to link.`
                : 'Connect your GitHub account to link repositories directly to this project.'}
            </p>
          </div>
        </div>

        {isGithubConnected && (
          <button
            onClick={handleOpenLinkModal}
            disabled={!currentProject}
            className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center space-x-1.5 shadow-md shadow-brand-500/20 disabled:opacity-50 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Link Repository</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('repositories')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'repositories'
              ? 'bg-brand-600/15 text-brand-300 border border-brand-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Linked Repositories ({projectRepos.length})
        </button>
        <button
          onClick={() => setActiveTab('webhooks')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'webhooks'
              ? 'bg-brand-600/15 text-brand-300 border border-brand-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Repository Activity
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'activity'
              ? 'bg-brand-600/15 text-brand-300 border border-brand-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Sync Status
        </button>
      </div>

      {/* Tab 1: Linked Repositories */}
      {activeTab === 'repositories' && (
        <div className="space-y-4">
          {loadingProjectRepos ? (
            <div className="py-16 text-center text-slate-500 flex flex-col items-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
              <span className="text-xs">Loading linked repositories...</span>
            </div>
          ) : projectRepos.length === 0 ? (
            <div className="glass-panel p-12 rounded-2xl border border-slate-800 text-center text-slate-500">
              <FolderGit2 className="w-10 h-10 mx-auto mb-3 opacity-40 text-brand-400" />
              <h3 className="text-sm font-semibold text-slate-300">No Repositories Linked</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Link a GitHub repository to keep commits, pull requests, and project updates synchronized.
              </p>
              {isGithubConnected && (
                <button
                  onClick={handleOpenLinkModal}
                  className="mt-4 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold inline-flex items-center space-x-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Link a Repository</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projectRepos.map((repo) => (
                <div
                  key={repo.id}
                  className="glass-panel p-5 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2.5 truncate">
                        <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400 shrink-0">
                          <FolderGit2 className="w-4 h-4" />
                        </div>
                        <div className="truncate">
                          <h4 className="text-xs font-bold text-white truncate">
                            {repo.fullName || `${repo.owner}/${repo.name}`}
                          </h4>
                          <span className="text-[11px] text-slate-500">
                            Default branch: {repo.defaultBranch || 'main'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1">
                        {repo.htmlUrl && (
                          <a
                            href={repo.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => handleUnlinkRepository(repo.id)}
                          title="Unlink repository"
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center space-x-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Automatic Sync Active</span>
                    </span>
                    <span className="text-slate-500">Connected</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Repository Activity */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Recent Repository Activity
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Commits, pull requests, and updates received from your connected repositories.
                </p>
              </div>

              <button
                onClick={fetchWebhookDeliveries}
                disabled={loadingWebhooks}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingWebhooks ? 'animate-spin text-brand-400' : 'text-slate-400'}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              {loadingWebhooks && webhookDeliveries.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                  <span>Loading recent activity...</span>
                </div>
              ) : webhookDeliveries.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 space-y-1">
                  <p className="font-medium text-slate-400">No repository activity recorded yet.</p>
                  <p className="text-[11px] text-slate-500">
                    Activity will appear here automatically when updates occur in your linked GitHub repositories.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-6">Event</th>
                      <th className="py-3 px-6">Summary</th>
                      <th className="py-3 px-6">Status</th>
                      <th className="py-3 px-6">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {webhookDeliveries.map((d) => {
                      const eventName = (d.eventType || d.event || 'update').replace('_', ' ');
                      const deliveryUuid = d.deliveryId || d.id || 'unknown';
                      const statusVal = d.status || 'PROCESSED';
                      const timeStr = formatRelativeTime(d.createdAt || d.processedAt || d.timestamp);
                      const summary = getPayloadDetails(d);

                      return (
                        <tr key={d.id || deliveryUuid} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-6 text-[11px]">
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 capitalize font-medium">
                              {eventName} {d.action ? `(${d.action})` : ''}
                            </span>
                          </td>
                          <td className="py-3 px-6 text-slate-300 max-w-md truncate" title={summary}>
                            {summary}
                          </td>
                          <td className="py-3 px-6 text-[10px]">
                            <span
                              className={`px-2.5 py-0.5 rounded-full border font-medium ${
                                statusVal === 'PROCESSED'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                  : statusVal === 'PENDING'
                                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              }`}
                            >
                              {EVENT_STATUS_LABELS[statusVal] || statusVal}
                            </span>
                          </td>
                          <td className="py-3 px-6 text-slate-400 text-[11px]">
                            {timeStr}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Sync Status */}
      {activeTab === 'activity' && (
        <div className="glass-panel p-8 rounded-2xl border border-slate-800 text-center space-y-3">
          <GitBranch className="w-10 h-10 mx-auto text-brand-400 opacity-60" />
          <h3 className="text-sm font-bold text-white">Automatic Repository Synchronization</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            When pull requests and code updates occur in your connected repositories, FlowForge automatically keeps your team&apos;s issue status and project timeline up to date.
          </p>
          <div className="pt-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[11px] font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>Automatic Sync Active</span>
            </span>
          </div>
        </div>
      )}

      {/* Link Repository Modal */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-slate-800 shadow-2xl p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FolderGit2 className="w-4 h-4 text-brand-400" />
                <h3 className="text-sm font-bold text-white">Link GitHub Repository</h3>
              </div>
              <button
                onClick={() => setIsLinkModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {linkError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{linkError}</span>
              </div>
            )}

            <form onSubmit={handleLinkRepository} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select GitHub Repository
                </label>
                {loadingUserRepos ? (
                  <div className="py-4 text-center text-xs text-slate-500 flex items-center justify-center space-x-2">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                    <span>Loading your repositories...</span>
                  </div>
                ) : userRepos.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-500 text-center">
                    No repositories found in your connected GitHub account.
                  </div>
                ) : (
                  <select
                    value={selectedRepoId}
                    onChange={(e) => setSelectedRepoId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:border-brand-500 focus:outline-none"
                  >
                    <option value="">Choose a repository</option>
                    {userRepos.map((r) => (
                      <option key={r.githubRepoId} value={r.githubRepoId}>
                        {r.fullName} ({r.defaultBranch || 'main'})
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-[10px] text-slate-500 mt-1">
                  Showing repositories accessible from your connected GitHub account.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsLinkModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={linkingRepo || !selectedRepoId}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center space-x-1.5 shadow-md disabled:opacity-50 transition-all"
                >
                  {linkingRepo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Connect to Project</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
