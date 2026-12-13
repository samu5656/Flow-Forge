import React, { useState } from 'react';
import {
  Rocket,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Layers,
  ShieldCheck,
  X,
  Globe,
  Check,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

const ENV_LABELS = {
  ALL: 'All Environments',
  PRODUCTION: 'Production',
  STAGING: 'Staging',
  PREVIEW: 'Preview',
};

export const Deployments = () => {
  const { currentProject } = useWorkspace();

  const [activeEnv, setActiveEnv] = useState('ALL');
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [bannerMessage, setBannerMessage] = useState(null);

  const [releases, setReleases] = useState([
    {
      id: 'rel_prod_9482',
      version: 'v1.4.2',
      environment: 'Production',
      branch: 'main',
      summary: 'Improved team notification delivery and activity reliability',
      status: 'PUBLISHED',
      time: '12m ago',
      duration: '42s',
      url: 'https://app.flowforge.io',
      author: 'Alex Mercer',
      notes: [
        'Release package verified and signed',
        'Automated quality & security checks passed',
        'Zero-downtime rollout completed across primary region',
        'Post-release availability checks healthy',
      ],
    },
    {
      id: 'rel_stag_1029',
      version: 'v1.4.3-rc1',
      environment: 'Staging',
      branch: 'release/q4-updates',
      summary: 'Updated workspace dashboard and executive insights layout',
      status: 'IN_PROGRESS',
      time: 'Just now',
      duration: '18s',
      url: 'https://staging.flowforge.io',
      author: 'Product Team',
      notes: [
        'Preparing release bundle for staging review',
        'Running automated regression suite...',
        'Verifying environment configuration...',
      ],
    },
    {
      id: 'rel_prev_3321',
      version: 'Preview #12',
      environment: 'Preview',
      branch: 'feature/onboarding-flow',
      summary: 'Refined organization onboarding and team role permissions',
      status: 'PUBLISHED',
      time: '2h ago',
      duration: '35s',
      url: 'https://preview-12.flowforge.io',
      author: 'Samira Patel',
      notes: [
        'Created isolated preview environment for stakeholder review',
        'All integration checks passed (14/14)',
        'Preview link ready for internal testing',
      ],
    },
  ]);

  const handlePublishRelease = () => {
    setIsPublishing(true);
    setBannerMessage(null);
    setTimeout(() => {
      const nextNum = releases.length + 1;
      const newRelease = {
        id: `rel_stag_${Date.now().toString(36)}`,
        version: `v1.4.${nextNum}`,
        environment: 'Staging',
        branch: 'release/q4-updates',
        summary: 'Scheduled workspace release from dashboard',
        status: 'PUBLISHED',
        time: 'Just now',
        duration: '22s',
        url: 'https://staging.flowforge.io',
        author: 'Workspace Admin',
        notes: [
          'Release triggered manually by workspace administrator',
          'Automated verification checks passed',
          'Published cleanly to Staging environment',
        ],
      };
      setReleases((prev) => [newRelease, ...prev]);
      setIsPublishing(false);
      setBannerMessage({
        type: 'success',
        text: `Release ${newRelease.version} has been published to Staging.`,
      });
    }, 1000);
  };

  const handleRollback = (release) => {
    if (!window.confirm(`Restore ${release.environment} to ${release.version}?`)) return;
    setBannerMessage({
      type: 'success',
      text: `Rollback to ${release.version} initiated for ${release.environment}.`,
    });
  };

  const filteredReleases = releases.filter((r) => {
    if (activeEnv === 'ALL') return true;
    return r.environment.toUpperCase() === activeEnv;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Release Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitor release history, active environments, and rollouts for <span className="text-emerald-300 font-semibold">{currentProject?.name || 'your project'}</span>.
          </p>
        </div>

        <button
          onClick={handlePublishRelease}
          disabled={isPublishing}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 flex items-center space-x-2 transition-all disabled:opacity-50"
        >
          {isPublishing ? (
            <Clock className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          <span>{isPublishing ? 'Publishing Release...' : 'Publish New Release'}</span>
        </button>
      </div>

      {bannerMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerMessage.text}</span>
          </div>
          <button onClick={() => setBannerMessage(null)} className="p-0.5 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Environment Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>Production</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400" />
          </div>
          <p className="text-base font-bold text-white">v1.4.2 Live</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <span>Primary Release</span>
            <span className="text-emerald-400 font-medium">99.98% Uptime</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              <span>Staging</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-blue-400 shadow-sm shadow-blue-400" />
          </div>
          <p className="text-base font-bold text-white">Pre-Release Active</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <span>Quality Assurance</span>
            <span className="text-blue-400 font-medium">All Checks Passing</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>Review Previews</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-purple-400" />
          </div>
          <p className="text-base font-bold text-white">Ready for Review</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <span>Stakeholder Sandbox</span>
            <span className="text-purple-300 font-medium">Healthy</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        {['ALL', 'PRODUCTION', 'STAGING', 'PREVIEW'].map((env) => (
          <button
            key={env}
            onClick={() => setActiveEnv(env)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeEnv === env
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {ENV_LABELS[env]}
          </button>
        ))}
      </div>

      {/* Releases History Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Release History
          </h2>
          <span className="text-[11px] text-slate-500">
            Select a release to view verification details
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-6">Environment</th>
                <th className="py-3 px-6">Version &amp; Summary</th>
                <th className="py-3 px-6">Published By</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Duration</th>
                <th className="py-3 px-6">Time</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredReleases.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelectedRelease(r)}
                  className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-6 font-semibold text-white">
                    <span className="flex items-center space-x-2">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          r.environment === 'Production'
                            ? 'bg-emerald-400'
                            : r.environment === 'Staging'
                            ? 'bg-blue-400'
                            : 'bg-purple-400'
                        }`}
                      />
                      <span>{r.environment}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-6">
                    <div className="flex items-center space-x-2">
                      <span className="text-brand-300 font-semibold text-[11px] bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20 shrink-0">
                        {r.version}
                      </span>
                      <span className="truncate max-w-xs">{r.summary}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-6 text-slate-300">{r.author}</td>
                  <td className="py-3.5 px-6">
                    <span
                      className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${
                        r.status === 'PUBLISHED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                      }`}
                    >
                      {r.status === 'PUBLISHED' ? (
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                      ) : (
                        <Clock className="w-3 h-3 mr-1 animate-spin" />
                      )}
                      <span>{r.status === 'PUBLISHED' ? 'Published' : 'In Progress'}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-slate-400 tabular-nums">{r.duration}</td>
                  <td className="py-3.5 px-6 text-slate-400 text-[11px]">{r.time}</td>
                  <td className="py-3.5 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleRollback(r)}
                      title="Restore this release"
                      className="text-xs text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Release Details Modal */}
      {selectedRelease && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl border border-slate-800 shadow-2xl p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Rocket className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Release Summary — {selectedRelease.environment} ({selectedRelease.version})
                </h3>
              </div>
              <button
                onClick={() => setSelectedRelease(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
                <p className="text-slate-400">Summary</p>
                <p className="text-slate-100 font-medium">{selectedRelease.summary}</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Verification Checklist</p>
                <div className="space-y-2">
                  {selectedRelease.notes.map((step, index) => (
                    <div
                      key={index}
                      className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 text-xs text-slate-200 flex items-center space-x-2.5"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Published by {selectedRelease.author}</span>
              <button
                onClick={() => setSelectedRelease(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
