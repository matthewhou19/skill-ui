import { useState, useEffect } from 'react';
import { Save, ArrowLeft, Plus, X } from 'lucide-react';
import MDEditor from '@uiw/react-md-editor';
import { api } from '../lib/api';
import { useSkillDetail } from '../hooks/useSkills';
import { useToast } from '../hooks/useToast';
import type { SkillFrontmatter } from '../types/skill';

interface SkillEditorPageProps {
  editId?: string | null;
  onSaved: () => void;
  onCancel: () => void;
}

const EMPTY_FRONTMATTER: SkillFrontmatter = {
  name: '',
  description: '',
  version: '',
  trust: '',
  triggers: [],
  tags: [],
  invocable: false,
  'allowed-tools': '',
  model: '',
};

export function SkillEditorPage({
  editId,
  onSaved,
  onCancel,
}: SkillEditorPageProps) {
  const { skill: existingSkill } = useSkillDetail(editId ?? null);
  const [skillName, setSkillName] = useState('');
  const [skillType, setSkillType] = useState<'skill' | 'command'>('skill');
  const [frontmatter, setFrontmatter] =
    useState<SkillFrontmatter>(EMPTY_FRONTMATTER);
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [triggerInput, setTriggerInput] = useState('');
  const { toast } = useToast();

  // Load existing skill data when editing
  useEffect(() => {
    if (existingSkill) {
      setSkillName(existingSkill.name);
      setSkillType(existingSkill.type);
      setFrontmatter(existingSkill.frontmatter);
      setBody(existingSkill.body);
    }
  }, [existingSkill]);

  const updateFm = (key: string, value: unknown) => {
    setFrontmatter((prev) => ({ ...prev, [key]: value }));
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !frontmatter.tags?.includes(tag)) {
      updateFm('tags', [...(frontmatter.tags || []), tag]);
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    updateFm(
      'tags',
      (frontmatter.tags || []).filter((t) => t !== tag)
    );
  };

  const addTrigger = () => {
    const trigger = triggerInput.trim();
    if (trigger && !frontmatter.triggers?.includes(trigger)) {
      updateFm('triggers', [...(frontmatter.triggers || []), trigger]);
    }
    setTriggerInput('');
  };

  const removeTrigger = (trigger: string) => {
    updateFm(
      'triggers',
      (frontmatter.triggers || []).filter((t) => t !== trigger)
    );
  };

  const handleSave = async () => {
    if (!skillName.trim()) {
      toast('Skill name is required', 'error'); return;
    }
    if (!frontmatter.description?.trim()) {
      toast('Description is required', 'error'); return;
    }

    setSaving(true);
    try {
      const fm = { ...frontmatter, name: skillName };

      if (editId) {
        await api.updateSkill(editId, { frontmatter: fm, body });
      } else {
        await api.createSkill({
          name: skillName,
          type: skillType,
          frontmatter: fm,
          body,
        });
      }
      onSaved();
    } catch (err) {
      toast(`Failed to save: ${err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-500" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">
            {editId ? 'Edit Skill' : 'Create New Skill'}
          </h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg
                     hover:bg-indigo-700 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {/* Form */}
      <div className="space-y-6">
        {/* Basic Info */}
        <section className="bg-white border border-gray-200 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-700 mb-4">
            Basic Information
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Name *
              </label>
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="my-skill-name"
                disabled={!!editId}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-indigo-500
                           disabled:bg-gray-50 disabled:text-gray-500"
              />
              {!!editId && (
                <p className="text-xs text-gray-400 mt-1">Name cannot be changed after creation.</p>
              )}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Type *
              </label>
              <select
                value={skillType}
                onChange={(e) =>
                  setSkillType(e.target.value as 'skill' | 'command')
                }
                disabled={!!editId}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-indigo-500
                           disabled:bg-gray-50"
              >
                <option value="skill">Skill</option>
                <option value="command">Command</option>
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-xs text-gray-500 mb-1">
              Description *
            </label>
            <textarea
              value={frontmatter.description || ''}
              onChange={(e) => updateFm('description', e.target.value)}
              placeholder="Use when..."
              rows={3}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        </section>

        {/* Metadata */}
        <section className="bg-white border border-gray-200 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-700 mb-4">Metadata</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Version
              </label>
              <input
                type="text"
                value={frontmatter.version || ''}
                onChange={(e) => updateFm('version', e.target.value)}
                placeholder="1.0.0"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Trust</label>
              <select
                value={frontmatter.trust || ''}
                onChange={(e) => updateFm('trust', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Not set</option>
                <option value="trial">Trial</option>
                <option value="stable">Stable</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Model</label>
              <select
                value={frontmatter.model || ''}
                onChange={(e) => updateFm('model', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Not set</option>
                <option value="opus">Opus</option>
                <option value="sonnet">Sonnet</option>
                <option value="haiku">Haiku</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Allowed Tools
              </label>
              <input
                type="text"
                value={frontmatter['allowed-tools'] || ''}
                onChange={(e) => updateFm('allowed-tools', e.target.value)}
                placeholder="Bash(git status:*), Read"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={frontmatter.invocable || false}
                  onChange={(e) => updateFm('invocable', e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-gray-300
                             focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">
                  Invocable (can be called with /)
                </span>
              </label>
            </div>
          </div>
        </section>

        {/* Tags */}
        <section className="bg-white border border-gray-200 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-700 mb-4">Tags</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {(frontmatter.tags || []).map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1 text-xs px-2.5 py-1 bg-gray-100
                           text-gray-600 rounded-full"
              >
                {tag}
                <button
                  onClick={() => removeTag(tag)}
                  className="hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTag()}
              placeholder="Add a tag..."
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={addTag}
              className="px-3 py-2 text-sm bg-gray-100 text-gray-600 rounded-lg
                         hover:bg-gray-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Triggers */}
        <section className="bg-white border border-gray-200 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-700 mb-4">
            Triggers (regex patterns)
          </h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {(frontmatter.triggers || []).map((trigger) => (
              <span
                key={trigger}
                className="flex items-center gap-1 text-xs px-2.5 py-1 bg-purple-50
                           text-purple-700 rounded-full font-mono"
              >
                {trigger}
                <button
                  onClick={() => removeTrigger(trigger)}
                  className="hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={triggerInput}
              onChange={(e) => setTriggerInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTrigger()}
              placeholder="Add a trigger pattern..."
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
            />
            <button
              onClick={addTrigger}
              className="px-3 py-2 text-sm bg-gray-100 text-gray-600 rounded-lg
                         hover:bg-gray-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Body Editor */}
        <section className="bg-white border border-gray-200 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-700 mb-4">
            Content (Markdown)
          </h2>
          <div data-color-mode="light">
            <MDEditor
              value={body}
              onChange={(val) => setBody(val || '')}
              height={400}
              preview="live"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
