import { useState } from 'react';
import {
  Edit3,
  Archive,
  Copy,
  Tag,
  Clock,
  Shield,
  Zap,
  FolderOpen,
  CheckCircle,
} from 'lucide-react';
import { useSkillDetail } from '../hooks/useSkills';
import { api } from '../lib/api';
import type { SkillListItem, ProjectInfo } from '../types/skill';
import { useToast } from '../hooks/useToast';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface SkillDetailPageProps {
  skill: SkillListItem;
  projects: ProjectInfo[];
  onEdit: () => void;
  onDeleted: () => void;
  onProjectChanged: () => void;
}

export function SkillDetailPage({
  skill,
  projects,
  onEdit,
  onDeleted,
  onProjectChanged,
}: SkillDetailPageProps) {
  const { skill: detail, loading } = useSkillDetail(skill.id);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteSkill(skill.id);
      onDeleted();
    } catch (err) {
      toast(`Failed to archive: ${err}`, 'error');
    } finally {
      setDeleting(false);
      setConfirmArchive(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-8 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-3" />
        <div className="h-4 bg-gray-100 rounded w-2/3 mb-6" />
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-lg" />
          ))}
        </div>
        <div className="h-40 bg-gray-100 rounded-lg" />
      </div>
    );
  }
  if (!detail) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="p-8 text-center text-gray-400 border border-dashed border-gray-200 rounded-xl">
          <span className="text-4xl mb-3 block">🔍</span>
          <p className="font-medium text-gray-500">Skill not found</p>
          <p className="text-sm mt-1">It may have been deleted or moved.</p>
        </div>
      </div>
    );
  }

  const fm = detail.frontmatter;

  return (
    <div className="max-w-4xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900">{detail.name}</h1>
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                detail.type === 'command'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {detail.type}
            </span>
            {fm.invocable && (
              <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                invocable
              </span>
            )}
          </div>
          <p className="text-gray-600 text-sm leading-relaxed max-w-2xl">
            {detail.description}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-indigo-600 text-white
                       rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            onClick={() => setConfirmArchive(true)}
            disabled={deleting}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-amber-50 text-amber-700
                       rounded-lg hover:bg-amber-100 transition-colors disabled:opacity-50"
          >
            <Archive className="w-3.5 h-3.5" />
            {deleting ? 'Archiving...' : 'Archive'}
          </button>
        </div>
      </div>

      {/* Metadata cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {fm.version && (
          <MetaCard icon={Shield} label="Version" value={fm.version} />
        )}
        {fm.trust && (
          <MetaCard icon={Shield} label="Trust" value={fm.trust} />
        )}
        {fm.model && (
          <MetaCard icon={Zap} label="Model" value={fm.model} />
        )}
        <MetaCard
          icon={Clock}
          label="Modified"
          value={new Date(detail.lastModified).toLocaleDateString()}
        />
      </div>

      {/* Project Assignment */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <FolderOpen className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-700">Project</span>
        </div>
        <select
          value={detail.source || ''}
          onChange={async (e) => {
            try {
              const projectId = e.target.value;
              if (projectId) {
                await api.assignSkill(skill.id, projectId);
              } else {
                await api.unassignSkill(skill.id);
              }
              onProjectChanged();
            } catch (err) {
              toast(`Failed to update project: ${err}`, 'error');
            }
          }}
          className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg
                     focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">Unassigned</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tags */}
      {detail.tags.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Tag className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">Tags</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {detail.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Triggers */}
      {fm.triggers && fm.triggers.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">
              Triggers
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {fm.triggers.map((trigger) => (
              <code
                key={trigger}
                className="text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded
                           font-mono"
              >
                {trigger}
              </code>
            ))}
          </div>
        </div>
      )}

      {/* Allowed Tools */}
      {fm['allowed-tools'] && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">
              Allowed Tools
            </span>
          </div>
          <code className="text-xs px-3 py-1.5 bg-gray-50 text-gray-700 rounded block font-mono">
            {fm['allowed-tools']}
          </code>
        </div>
      )}

      {/* File path + copy */}
      <div className="border-t border-gray-200 pt-4 flex items-center gap-3">
        <span className="text-xs text-gray-400 font-mono truncate">{detail.filePath}</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(detail.rawContent);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors shrink-0"
        >
          {copied ? (
            <><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />Copied!</>
          ) : (
            <><Copy className="w-3.5 h-3.5" />Copy raw</>
          )}
        </button>
      </div>
      <ConfirmDialog
        open={confirmArchive}
        title={`Archive "${skill.name}"?`}
        message="It will be moved to skills-archive and can be restored later."
        confirmLabel="Archive"
        confirmClass="bg-amber-600 hover:bg-amber-700 text-white"
        onConfirm={handleDelete}
        onCancel={() => setConfirmArchive(false)}
      />
    </div>
  );
}

function MetaCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}
