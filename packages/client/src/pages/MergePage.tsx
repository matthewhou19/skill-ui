import { useState } from 'react';
import { ArrowLeft, GitMerge, Eye } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api } from '../lib/api';
import { useToast } from '../hooks/useToast';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { SkillListItem, MergePreview } from '../types/skill';

interface MergePageProps {
  skills: SkillListItem[];
  onMerged: () => void;
  onCancel: () => void;
}

export function MergePage({ skills, onMerged, onCancel }: MergePageProps) {
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [strategy, setStrategy] = useState<'append' | 'interleave' | 'replace'>(
    'append'
  );
  const [newName, setNewName] = useState('');
  const [preview, setPreview] = useState<MergePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [merging, setMerging] = useState(false);
  const { toast } = useToast();
  const [confirmMerge, setConfirmMerge] = useState(false);

  const handlePreview = async () => {
    if (!sourceId || !targetId || !newName.trim()) {
      toast('Please select both skills and provide a name', 'error'); return;
    }
    setLoading(true);
    try {
      const result = await api.previewMerge({
        sourceId,
        targetId,
        strategy,
        newName: newName.trim(),
      });
      setPreview(result);
    } catch (err) {
      toast(`Preview failed: ${err}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMerge = async () => {
    setMerging(true);
    try {
      await api.executeMerge({ sourceId, targetId, strategy, newName: newName.trim() });
      toast(`Merged skill "${newName}" created!`, 'success');
      onMerged();
    } catch (err) {
      toast(`Merge failed: ${err}`, 'error');
    } finally {
      setMerging(false);
      setConfirmMerge(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={onCancel}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-500" />
        </button>
        <GitMerge className="w-5 h-5 text-purple-600" />
        <h1 className="text-xl font-bold text-gray-900">Merge Skills</h1>
      </div>

      {/* Configuration */}
      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-6">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Source Skill
            </label>
            <select
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select a skill...</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === targetId}>
                  {s.name} ({s.type})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Target Skill
            </label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select a skill...</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === sourceId}>
                  {s.name} ({s.type})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              New Skill Name
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="merged-skill-name"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Merge Strategy
            </label>
            <select
              value={strategy}
              onChange={(e) =>
                setStrategy(
                  e.target.value as 'append' | 'interleave' | 'replace'
                )
              }
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="append">
                Append (source body + separator + target body)
              </option>
              <option value="interleave">
                Interleave (merge matching headings)
              </option>
              <option value="replace">
                Replace (use source body only, merge metadata)
              </option>
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handlePreview}
            disabled={loading || !sourceId || !targetId || !newName.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg
                       hover:bg-gray-200 transition-colors disabled:opacity-50 text-sm"
          >
            <Eye className="w-4 h-4" />
            {loading ? 'Loading...' : 'Preview'}
          </button>
          {preview && (
            <button
              onClick={() => setConfirmMerge(true)}
              disabled={merging}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg
                         hover:bg-purple-700 transition-colors disabled:opacity-50 text-sm"
            >
              <GitMerge className="w-4 h-4" />
              {merging ? 'Merging...' : 'Create Merged Skill'}
            </button>
          )}
        </div>
      </div>

      {/* Preview */}
      {preview && (
        <div className="space-y-4">
          {/* Conflicts */}
          {preview.conflicts.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-amber-800 mb-2">
                Merge Notes
              </h3>
              <ul className="text-xs text-amber-700 space-y-1">
                {preview.conflicts.map((c, i) => (
                  <li key={i}>- {c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Merged Frontmatter */}
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Merged Metadata
            </h3>
            <pre className="bg-gray-50 p-3 rounded text-xs font-mono text-gray-700 overflow-auto">
              {JSON.stringify(preview.frontmatter, null, 2)}
            </pre>
          </div>

          {/* Merged Body */}
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Merged Content
            </h3>
            <div className="prose prose-sm max-w-none border border-gray-100 rounded-lg p-4">
              <Markdown remarkPlugins={[remarkGfm]}>{preview.body}</Markdown>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmMerge}
        title={`Create "${newName}"?`}
        message="The original skills will not be deleted."
        confirmLabel="Create Merged Skill"
        confirmClass="bg-purple-600 hover:bg-purple-700 text-white"
        onConfirm={handleMerge}
        onCancel={() => setConfirmMerge(false)}
      />
    </div>
  );
}
