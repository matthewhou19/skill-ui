import { useState, useCallback } from 'react';
import {
  Sparkles,
  Search,
  Loader2,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  EyeOff,
  Download,
  AlertCircle,
  Zap,
  Terminal,
  User,
  Star,
} from 'lucide-react';
import { useDiscovery, useJobPoller } from '../hooks/useDiscovery';
import { api } from '../lib/api';
import { useToast } from '../hooks/useToast';
import type { Recommendation } from '../types/discovery';

type Tab = 'new' | 'saved' | 'dismissed';

interface DiscoverPageProps {
  onInstalled: () => void;
}

export function DiscoverPage({ onInstalled }: DiscoverPageProps) {
  const [activeTab, setActiveTab] = useState<Tab>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [runningJobId, setRunningJobId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const { recommendations, status, loading, refresh } = useDiscovery(activeTab);
  const runningJob = useJobPoller(runningJobId);

  // When job completes, refresh and clear
  const isJobDone =
    runningJob?.status === 'completed' || runningJob?.status === 'failed';
  if (isJobDone && runningJobId) {
    setRunningJobId(null);
    refresh();
  }

  const isRunning =
    runningJobId !== null ||
    status?.latestJob?.status === 'running';

  const handleRunDiscovery = useCallback(async () => {
    try {
      const res = await api.runDiscovery(searchQuery || undefined);
      if (res.status === 'started') {
        setRunningJobId(res.jobId);
      }
    } catch (err) {
      toast(`Failed to start discovery: ${err}`, 'error');
    }
  }, [searchQuery]);

  const handleAction = useCallback(
    async (skillId: string, action: 'save' | 'dismiss' | 'install') => {
      setActionLoading(skillId);
      try {
        await api.updateRecommendation(skillId, action);
        if (action === 'install') {
          toast('Skill installed successfully!', 'success');
          onInstalled();
        }
        refresh();
      } catch (err) {
        toast(`Action failed: ${err}`, 'error');
      } finally {
        setActionLoading(null);
      }
    },
    [onInstalled, refresh]
  );

  const formatTimeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return 'just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="w-6 h-6 text-purple-500" />
          <h1 className="text-2xl font-bold text-gray-900">Discover Skills</h1>
        </div>
        <p className="text-sm text-gray-500">
          AI-powered skill recommendations based on your workflow
        </p>
      </div>

      {/* Search + Run */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Focus search (e.g. 'testing', 'devops')..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isRunning) handleRunDiscovery();
            }}
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
          />
        </div>
        <button
          onClick={handleRunDiscovery}
          disabled={isRunning}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium
                     bg-gradient-to-r from-purple-500 to-indigo-500 text-white
                     hover:from-purple-600 hover:to-indigo-600
                     disabled:opacity-50 disabled:cursor-not-allowed
                     transition-all"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Discovering...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Run Discovery
            </>
          )}
        </button>
      </div>

      {/* Status bar */}
      {status && (
        <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
          {status.hasProfile && (
            <span>Updated {formatTimeAgo(status.lastUpdated)}</span>
          )}
          {status.isStale && status.hasProfile && (
            <span className="text-amber-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              Results may be outdated
            </span>
          )}
          <span>{status.totalRecommendations} recommendations</span>
        </div>
      )}

      {/* Running job status */}
      {isRunning && runningJob && (
        <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded-lg flex items-center gap-3">
          <Loader2 className="w-4 h-4 text-purple-500 animate-spin" />
          <span className="text-sm text-purple-700">
            {runningJob.status === 'running'
              ? 'Analyzing your skills and searching the web...'
              : 'Starting discovery...'}
          </span>
        </div>
      )}

      {/* Error from last job */}
      {status?.latestJob?.status === 'failed' && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-sm text-red-700">
            Last discovery failed: {status.latestJob.error}
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {(['new', 'saved', 'dismissed'] as Tab[]).map((tab) => {
          const count =
            tab === 'new'
              ? status?.newCount ?? 0
              : tab === 'saved'
                ? status?.savedCount ?? 0
                : 0;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-purple-500 text-purple-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {count > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-xs rounded-full bg-gray-100">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Recommendation cards */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="border border-gray-200 rounded-xl bg-white p-4 animate-pulse">
              <div className="flex justify-between mb-3">
                <div className="h-4 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-100 rounded w-8" />
              </div>
              <div className="h-3 bg-gray-100 rounded w-full mb-2" />
              <div className="h-3 bg-gray-100 rounded w-3/4 mb-4" />
              <div className="flex gap-2">
                <div className="h-6 bg-gray-100 rounded w-16" />
                <div className="h-6 bg-gray-100 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-12 text-center">
          <span className="text-4xl mb-3 block">
            {activeTab === 'new' ? '✨' : activeTab === 'saved' ? '🔖' : '👁️'}
          </span>
          <p className="font-medium text-gray-500 mb-1">
            {activeTab === 'new' && !status?.hasProfile
              ? 'No recommendations yet'
              : `No ${activeTab} skills`}
          </p>
          <p className="text-sm text-gray-400">
            {activeTab === 'new' && !status?.hasProfile
              ? 'Run discovery to get AI-powered recommendations based on your workflow.'
              : activeTab === 'new'
                ? 'All caught up! Run discovery again to find new skills.'
                : activeTab === 'saved'
                  ? 'Save skills from the New tab to review later.'
                  : 'No dismissed skills.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <RecommendationCard
              key={rec.skillId}
              recommendation={rec}
              onAction={(action) => handleAction(rec.skillId, action)}
              loading={actionLoading === rec.skillId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function RecommendationCard({
  recommendation: rec,
  onAction,
  loading,
}: {
  recommendation: Recommendation;
  onAction: (action: 'save' | 'dismiss' | 'install') => void;
  loading: boolean;
}) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-emerald-100 text-emerald-700';
    if (score >= 60) return 'bg-blue-100 text-blue-700';
    if (score >= 40) return 'bg-amber-100 text-amber-700';
    return 'bg-gray-100 text-gray-600';
  };

  return (
    <div className="border border-gray-200 rounded-xl bg-white p-4 hover:shadow-md transition-shadow">
      {/* Header: name + score */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0">
          {rec.skill.type === 'command' ? (
            <Terminal className="w-4 h-4 text-amber-500 shrink-0" />
          ) : (
            <Zap className="w-4 h-4 text-indigo-500 shrink-0" />
          )}
          <h3 className="font-semibold text-gray-900 truncate">
            {rec.skill.name}
          </h3>
          <span
            className={`text-xs px-1.5 py-0.5 rounded ${
              rec.skill.type === 'command'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-indigo-100 text-indigo-700'
            }`}
          >
            {rec.skill.type}
          </span>
        </div>
        <span
          className={`text-xs font-bold px-2 py-1 rounded-lg shrink-0 ${getScoreColor(rec.relevanceScore)}`}
        >
          {rec.relevanceScore}
        </span>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 mb-2 line-clamp-2">
        {rec.skill.description}
      </p>

      {/* AI reasoning */}
      <p className="text-xs text-purple-600 italic mb-3">
        {rec.reason}
      </p>

      {/* Tags */}
      {rec.skill.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {rec.skill.tags.slice(0, 5).map((tag) => (
            <span
              key={tag}
              className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Source + author */}
      <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
        {rec.skill.author && rec.skill.author !== 'unknown' && (
          <span className="flex items-center gap-1">
            <User className="w-3 h-3" />
            {rec.skill.author}
          </span>
        )}
        {rec.skill.popularity && (
          <span className="flex items-center gap-1">
            <Star className="w-3 h-3" />
            {rec.skill.popularity}
          </span>
        )}
        {rec.skill.sourceUrl && (
          <a
            href={rec.skill.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-blue-500 hover:text-blue-700"
          >
            <ExternalLink className="w-3 h-3" />
            Source
          </a>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        {rec.status === 'new' && (
          <>
            <button
              onClick={() => onAction('save')}
              disabled={loading}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg
                         bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
            >
              <Bookmark className="w-3 h-3" />
              Save
            </button>
            <button
              onClick={() => onAction('dismiss')}
              disabled={loading}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg
                         bg-gray-50 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
            >
              <EyeOff className="w-3 h-3" />
              Dismiss
            </button>
          </>
        )}
        {rec.status === 'saved' && (
          <button
            onClick={() => onAction('dismiss')}
            disabled={loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg
                       bg-gray-50 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
          >
            <EyeOff className="w-3 h-3" />
            Dismiss
          </button>
        )}
        {rec.status === 'dismissed' && (
          <button
            onClick={() => onAction('save')}
            disabled={loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg
                       bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
          >
            <BookmarkCheck className="w-3 h-3" />
            Restore
          </button>
        )}
        {rec.status !== 'installed' && (
          <button
            onClick={() => onAction('install')}
            disabled={loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg
                       bg-gradient-to-r from-purple-500 to-indigo-500 text-white
                       hover:from-purple-600 hover:to-indigo-600 disabled:opacity-50
                       ml-auto"
          >
            {loading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Download className="w-3 h-3" />
            )}
            Install
          </button>
        )}
        {rec.status === 'installed' && (
          <span className="flex items-center gap-1 px-3 py-1.5 text-xs text-emerald-600">
            <BookmarkCheck className="w-3 h-3" />
            Installed
          </span>
        )}
      </div>
    </div>
  );
}
