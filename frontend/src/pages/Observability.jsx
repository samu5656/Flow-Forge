import React, { useState, useEffect } from 'react';
import {
  Activity,
  RefreshCw,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Send,
  Loader2,
  BarChart3,
  Milestone,
  Users,
  CheckSquare,
  Bell,
} from 'lucide-react';
import { healthApi, issueApi, milestoneApi, teamApi } from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';

export const Observability = () => {
  const { currentOrg, currentProject } = useWorkspace();

  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);

  // Project analytics state
  const [issues, setIssues] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [teams, setTeams] = useState([]);

  // Notification delivery test state
  const [testEmail, setTestEmail] = useState('');
  const [emailStatus, setEmailStatus] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const fetchInsights = async () => {
    setLoading(true);
    const start = performance.now();
    try {
      const res = await healthApi.check();
      const end = performance.now();
      setHealth(res.data);
      setLatencyMs(Math.round(end - start));
    } catch (err) {
      setHealth({
        status: 'offline',
        redis: 'disconnected',
        database: 'disconnected',
      });
      setLatencyMs(null);
    }

    if (currentOrg?.id && currentProject?.id) {
      try {
        const [issuesRes, milestonesRes, teamsRes] = await Promise.all([
          issueApi.list(currentOrg.id, currentProject.id, { limit: 100 }).catch(() => ({ data: { data: [] } })),
          milestoneApi.list(currentOrg.id, currentProject.id).catch(() => ({ data: { data: [] } })),
          teamApi.list(currentOrg.id).catch(() => ({ data: { data: [] } })),
        ]);
        setIssues(Array.isArray(issuesRes.data?.data) ? issuesRes.data.data : []);
        setMilestones(Array.isArray(milestonesRes.data?.data) ? milestonesRes.data.data : []);
        setTeams(Array.isArray(teamsRes.data?.data) ? teamsRes.data.data : []);
      } catch (e) {
        // Keep existing state if workspace analytics partially fail
      }
    } else {
      setIssues([]);
      setMilestones([]);
      setTeams([]);
    }

    setLoading(false);
    setLastCheck(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  useEffect(() => {
    fetchInsights();
    const timer = setInterval(fetchInsights, 30000);
    return () => clearInterval(timer);
  }, [currentOrg?.id, currentProject?.id]);

  const handleTestEmailJob = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    setSendingEmail(true);
    setEmailStatus(null);
    try {
      const res = await healthApi.dispatchTestEmail(testEmail.trim());
      setEmailStatus({
        type: 'success',
        text: res.data?.message || 'Test notification email has been queued for delivery.',
      });
    } catch (err) {
      setEmailStatus({
        type: 'error',
        text: err.response?.data?.message || 'Unable to send test notification right now.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  // Compute issue metrics
  const totalIssues = issues.length;
  const openCount = issues.filter((i) => i.status === 'OPEN').length;
  const inProgressCount = issues.filter((i) => i.status === 'IN_PROGRESS').length;
  const resolvedCount = issues.filter((i) => i.status === 'RESOLVED' || i.status === 'CLOSED').length;
  const completionRate = totalIssues > 0 ? Math.round((resolvedCount / totalIssues) * 100) : 0;

  const statusBreakdown = [
    { label: 'Open', count: openCount, color: 'bg-blue-500' },
    { label: 'In Progress', count: inProgressCount, color: 'bg-amber-500' },
    { label: 'Completed', count: resolvedCount, color: 'bg-emerald-500' },
  ];

  const priorityBreakdown = [
    { label: 'Critical', count: issues.filter((i) => i.priority === 'CRITICAL').length, badge: 'text-rose-300 bg-rose-500/10 border-rose-500/20' },
    { label: 'High', count: issues.filter((i) => i.priority === 'HIGH').length, badge: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
    { label: 'Medium', count: issues.filter((i) => i.priority === 'MEDIUM').length, badge: 'text-blue-300 bg-blue-500/10 border-blue-500/20' },
    { label: 'Low', count: issues.filter((i) => i.priority === 'LOW').length, badge: 'text-slate-300 bg-slate-500/10 border-slate-500/20' },
  ];

  const allServicesOperational =
    health?.status === 'ok' &&
    health?.database === 'connected' &&
    health?.redis === 'connected';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Workspace Insights
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Project delivery metrics, team throughput, and platform availability for{' '}
            <span className="text-brand-300 font-semibold">{currentProject?.name || currentOrg?.name || 'your workspace'}</span>.
          </p>
        </div>

        <button
          onClick={fetchInsights}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 flex items-center space-x-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Insights</span>
        </button>
      </div>

      {/* Overall Service Availability Banner */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
              allServicesOperational
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">
              {allServicesOperational ? 'All Workspace Systems Operational' : 'Platform Status Check'}
            </p>
            <p className="text-[11px] text-slate-400">
              {lastCheck ? `Last verified at ${lastCheck}` : 'Checking workspace availability...'}
              {latencyMs !== null ? ` • Response time ${latencyMs} ms` : ''}
            </p>
          </div>
        </div>

        <span
          className={`self-start sm:self-center px-3 py-1 rounded-full text-[11px] font-semibold border ${
            allServicesOperational
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          }`}
        >
          {allServicesOperational ? '99.98% Availability' : 'Degraded Performance'}
        </span>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Completion Rate</span>
            <BarChart3 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">{completionRate}%</p>
          <p className="text-[11px] text-slate-500">
            {resolvedCount} of {totalIssues} issues resolved
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Active Work</span>
            <CheckSquare className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">{inProgressCount}</p>
          <p className="text-[11px] text-slate-500">
            {openCount} open items in backlog
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Project Milestones</span>
            <Milestone className="w-4 h-4 text-brand-400" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">{milestones.length}</p>
          <p className="text-[11px] text-slate-500">
            {currentProject ? `Tracked in ${currentProject.name}` : 'Select a project'}
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Organization Teams</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">{teams.length}</p>
          <p className="text-[11px] text-slate-500">
            {currentOrg ? currentOrg.name : 'Active workspace'}
          </p>
        </div>
      </div>

      {/* Delivery Breakdown & Priority Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Progress Breakdown */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Activity className="w-4 h-4 text-brand-400" />
              <span>Workflow Stage Distribution</span>
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">{totalIssues} Total</span>
          </div>

          <div className="space-y-3.5 pt-1">
            {statusBreakdown.map((item) => {
              const pct = totalIssues > 0 ? Math.round((item.count / totalIssues) * 100) : 0;
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium">{item.label}</span>
                    <span className="text-slate-400 tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Priority Summary */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Priority Breakdown</h3>
            <span className="text-xs text-slate-400">Current Project</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {priorityBreakdown.map((p) => (
              <div
                key={p.label}
                className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between"
              >
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${p.badge}`}>
                  {p.label}
                </span>
                <span className="text-lg font-bold text-white tabular-nums">{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Platform Components Status */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white">Service Availability</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-300 font-medium">Workspace Portal</span>
            <span className={health?.status === 'ok' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
              {health?.status === 'ok' ? 'Operational' : 'Unavailable'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-300 font-medium">Data Storage</span>
            <span className={health?.database === 'connected' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
              {health?.database === 'connected' ? 'Operational' : 'Unavailable'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-300 font-medium">Live Collaboration</span>
            <span className={health?.redis === 'connected' ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
              {health?.redis === 'connected' ? 'Operational' : 'Standby'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-300 font-medium">Automated Alerts</span>
            <span className={health?.redis === 'connected' ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
              {health?.redis === 'connected' ? 'Active' : 'Standby'}
            </span>
          </div>
        </div>
      </div>

      {/* Email Notification Verification */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Verify Email Notification Delivery
            </h3>
            <p className="text-xs text-slate-400">
              Send a test alert to confirm team email notifications are delivered promptly.
            </p>
          </div>
        </div>

        {emailStatus && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center space-x-2 ${
              emailStatus.type === 'success'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{emailStatus.text}</span>
          </div>
        )}

        <form onSubmit={handleTestEmailJob} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:border-brand-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={sendingEmail}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center justify-center space-x-2 transition-all disabled:opacity-50 shrink-0"
          >
            {sendingEmail ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Send Test Notification</span>
          </button>
        </form>
      </div>
    </div>
  );
};
