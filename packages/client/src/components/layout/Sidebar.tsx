import { useState, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  GitMerge,
  Zap,
  Terminal,
  ChevronDown,
  FolderPlus,
  Briefcase,
  Code,
  Bot,
  Network,
  Share2,
  Cog,
  Building2,
  FileText,
  Archive,
  Globe,
  Shield,
  BookOpen,
  Folder,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { SkillListItem, ProjectInfo } from '../../types/skill';
import { api } from '../../lib/api';

/* ── project theme mapping ── */

interface ProjectTheme {
  icon: LucideIcon;
  gradient: string;   // tailwind gradient classes for card cover
  accent: string;     // text color for icon
}

const THEMES: Record<string, ProjectTheme> = {
  business:             { icon: Briefcase,  gradient: 'from-emerald-400 to-emerald-600', accent: 'text-white' },
  coding:               { icon: Code,       gradient: 'from-blue-400 to-blue-600',      accent: 'text-white' },
  'claude-builtin':     { icon: Bot,        gradient: 'from-violet-400 to-violet-600',   accent: 'text-white' },
  multiagent:           { icon: Network,    gradient: 'from-cyan-400 to-cyan-600',       accent: 'text-white' },
  'social-media':       { icon: Share2,     gradient: 'from-pink-400 to-pink-600',       accent: 'text-white' },
  'open-claw-':         { icon: Cog,        gradient: 'from-orange-400 to-orange-600',   accent: 'text-white' },
  'small-company-helper': { icon: Building2, gradient: 'from-amber-400 to-amber-600',   accent: 'text-white' },
  'text-orgnization':   { icon: FileText,   gradient: 'from-teal-400 to-teal-600',      accent: 'text-white' },
  archive:              { icon: Archive,    gradient: 'from-gray-300 to-gray-400',       accent: 'text-white' },
  global:               { icon: Globe,      gradient: 'from-indigo-400 to-indigo-600',   accent: 'text-white' },
  '__unassigned__':     { icon: BookOpen,   gradient: 'from-gray-300 to-gray-400',       accent: 'text-white' },
  'oss-contribution':   { icon: Shield,     gradient: 'from-lime-400 to-lime-600',       accent: 'text-white' },
};

const DEFAULT_THEME: ProjectTheme = {
  icon: Folder,
  gradient: 'from-slate-400 to-slate-600',
  accent: 'text-white',
};

function getTheme(key: string): ProjectTheme {
  return THEMES[key] || DEFAULT_THEME;
}

/* ── types ── */

interface SidebarProps {
  skills: SkillListItem[];
  projects: ProjectInfo[];
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
  selectedSkillId: string | null;
  onSelectSkill: (skill: SkillListItem) => void;
  onCreateNew: () => void;
  onMerge: () => void;
  onCreateProject: () => void;
  onDiscover?: () => void;
  onSkillDropped?: () => void;
  fullWidth?: boolean;
}

/* ── main component ── */

export function Sidebar({
  skills,
  projects,
  loading,
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  selectedSkillId,
  onSelectSkill,
  onCreateNew,
  onMerge,
  onCreateProject,
  onDiscover,
  onSkillDropped,
  fullWidth = false,
}: SidebarProps) {
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const handleDrop = useCallback(
    async (e: React.DragEvent, targetProjectKey: string) => {
      e.preventDefault();
      setDragOverKey(null);
      const skillId = e.dataTransfer.getData('text/skill-id');
      if (!skillId) return;
      try {
        if (targetProjectKey === '__unassigned__') {
          await api.unassignSkill(skillId);
        } else {
          await api.assignSkill(skillId, targetProjectKey);
        }
        onSkillDropped?.();
      } catch (err) {
        console.error('Failed to reassign skill:', err);
      }
    },
    [onSkillDropped]
  );

  // Group skills by project
  const grouped = useMemo(() => {
    const groups = new Map<string, { project: ProjectInfo | null; skills: SkillListItem[] }>();
    for (const proj of projects) {
      groups.set(proj.id, { project: proj, skills: [] });
    }
    for (const skill of skills) {
      const key = skill.source || '';
      if (key && groups.has(key)) {
        groups.get(key)!.skills.push(skill);
      } else if (key) {
        groups.set(key, { project: { id: key, name: key, description: '' }, skills: [skill] });
      } else {
        if (!groups.has('__unassigned__')) {
          groups.set('__unassigned__', { project: null, skills: [] });
        }
        groups.get('__unassigned__')!.skills.push(skill);
      }
    }

    const result: { key: string; label: string; skills: SkillListItem[] }[] = [];
    for (const [key, { project, skills: groupSkills }] of groups) {
      if (key === '__unassigned__') continue;
      result.push({ key, label: project?.name || key, skills: groupSkills });
    }

    result.sort((a, b) => {
      if (a.key === 'archive' && b.key !== 'archive') return 1;
      if (b.key === 'archive' && a.key !== 'archive') return -1;
      const aEmpty = a.skills.length === 0 ? 1 : 0;
      const bEmpty = b.skills.length === 0 ? 1 : 0;
      if (aEmpty !== bEmpty) return aEmpty - bEmpty;
      return a.label.localeCompare(b.label);
    });

    const unassigned = groups.get('__unassigned__');
    if (unassigned && unassigned.skills.length > 0) {
      result.push({ key: '__unassigned__', label: 'Unassigned', skills: unassigned.skills });
    }
    return result;
  }, [skills, projects]);

  const toggleExpand = (key: string) => {
    setExpandedProject((prev) => (prev === key ? null : key));
  };

  return (
    <aside
      className={`border-r border-gray-200 bg-gray-50 flex flex-col h-full ${
        fullWidth ? 'flex-1' : 'w-80 shrink-0'
      }`}
    >
      {/* Header */}
      <div className={`p-4 border-b border-gray-200 bg-white ${fullWidth ? 'max-w-6xl mx-auto w-full' : ''}`}>
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-5 h-5 text-indigo-600" />
          <h1 className="text-lg font-semibold text-gray-900">Skill Manager</h1>
        </div>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search skills..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-gray-50"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1.5
                       focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50"
          >
            <option value="">All types</option>
            <option value="skill">Skills</option>
            <option value="command">Commands</option>
          </select>
          <button onClick={onCreateNew}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-sm"
            title="Create new skill">
            <Plus className="w-4 h-4" />
            {fullWidth && <span>New Skill</span>}
          </button>
          <button onClick={onMerge}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 text-sm"
            title="Merge skills">
            <GitMerge className="w-4 h-4" />
            {fullWidth && <span>Merge</span>}
          </button>
          <button onClick={onCreateProject}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 text-sm"
            title="New project">
            <FolderPlus className="w-4 h-4" />
            {fullWidth && <span>New Project</span>}
          </button>
          {onDiscover && (
            <button onClick={onDiscover}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:from-purple-600 hover:to-indigo-600 text-sm"
              title="Discover skills">
              <Sparkles className="w-4 h-4" />
              {fullWidth && <span>Discover</span>}
            </button>
          )}
          <span className="ml-auto text-xs text-gray-400">
            {skills.length} skill{skills.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Project cards grid */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-1 px-2 pt-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-9 bg-gray-100 rounded-lg animate-pulse" style={{ opacity: 1 - i * 0.12 }} />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="px-4 py-8 text-center">
            {(search || typeFilter) ? (
              <>
                <p className="text-sm font-medium text-gray-500">No results</p>
                <p className="text-xs text-gray-400 mt-1">Try a different search or filter.</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-gray-500">No skills yet</p>
                <p className="text-xs text-gray-400 mt-1">Create your first skill or install one from Discover.</p>
              </>
            )}
          </div>
        ) : (
          <div className={fullWidth ? 'max-w-6xl mx-auto w-full p-6' : 'p-3'}>
            {/* Card grid */}
            <div className={
              fullWidth
                ? 'grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                : 'grid grid-cols-1 gap-3'
            }>
              {grouped.map((group) => {
                const theme = getTheme(group.key);
                const Icon = theme.icon;
                const isExpanded = expandedProject === group.key;
                const isEmpty = group.skills.length === 0;

                return (
                  <ProjectCard
                    key={group.key}
                    groupKey={group.key}
                    label={group.label}
                    count={group.skills.length}
                    icon={Icon}
                    gradient={theme.gradient}
                    accent={theme.accent}
                    isEmpty={isEmpty}
                    isExpanded={isExpanded}
                    isDragOver={dragOverKey === group.key}
                    onToggle={() => toggleExpand(group.key)}
                    onDragOver={(e) => { e.preventDefault(); setDragOverKey(group.key); }}
                    onDragLeave={() => setDragOverKey(null)}
                    onDrop={(e) => handleDrop(e, group.key)}
                    skills={group.skills}
                    selectedSkillId={selectedSkillId}
                    onSelectSkill={onSelectSkill}
                    fullWidth={fullWidth}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

/* ── project card ── */

function ProjectCard({
  groupKey: _groupKey,
  label,
  count,
  icon: Icon,
  gradient,
  accent,
  isEmpty,
  isExpanded,
  isDragOver,
  onToggle,
  onDragOver,
  onDragLeave,
  onDrop,
  skills,
  selectedSkillId,
  onSelectSkill,
  fullWidth,
}: {
  groupKey: string;
  label: string;
  count: number;
  icon: LucideIcon;
  gradient: string;
  accent: string;
  isEmpty: boolean;
  isExpanded: boolean;
  isDragOver: boolean;
  onToggle: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  skills: SkillListItem[];
  selectedSkillId: string | null;
  onSelectSkill: (skill: SkillListItem) => void;
  fullWidth: boolean;
}) {
  return (
    <div
      className={`rounded-xl border overflow-hidden transition-all
        ${isExpanded && fullWidth ? 'col-span-full' : ''}
        ${isDragOver
          ? 'ring-2 ring-indigo-400 border-indigo-300 scale-[1.02]'
          : isEmpty
            ? 'border-gray-200 opacity-50'
            : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
        }
        ${isExpanded ? 'shadow-lg' : 'shadow-sm'}
        bg-white`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Cover + icon */}
      <button
        onClick={onToggle}
        className="w-full text-left"
      >
        <div className={`bg-gradient-to-br ${gradient} ${fullWidth ? 'h-20' : 'h-14'} relative flex items-center justify-center`}>
          <Icon className={`${accent} ${fullWidth ? 'w-8 h-8' : 'w-6 h-6'} opacity-90`} />
          {/* Count badge */}
          <span className="absolute top-2 right-2 bg-white/25 backdrop-blur-sm text-white text-xs font-semibold px-2 py-0.5 rounded-full">
            {count}
          </span>
        </div>
        <div className="px-3 py-2.5 flex items-center gap-2">
          <span className={`font-semibold text-gray-900 truncate ${fullWidth ? 'text-sm' : 'text-xs'}`}>
            {label}
          </span>
          {isExpanded && (
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 ml-auto shrink-0" />
          )}
        </div>
      </button>

      {/* Expanded skill list */}
      {isExpanded && skills.length > 0 && (
        <div className={`border-t border-gray-100 px-3 py-3 ${
          fullWidth
            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2'
            : 'space-y-1'
        }`}>
          {skills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              isSelected={skill.id === selectedSkillId}
              onClick={() => onSelectSkill(skill)}
            />
          ))}
        </div>
      )}
      {isExpanded && skills.length === 0 && (
        <div className="border-t border-gray-100 px-3 py-4 text-xs text-gray-400 italic text-center">
          No skills — drag skills here
        </div>
      )}
    </div>
  );
}

/* ── skill card (inside expanded project) ── */

function SkillCard({
  skill,
  isSelected,
  onClick,
}: {
  skill: SkillListItem;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/skill-id', skill.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={onClick}
      className={`w-full text-left p-2.5 rounded-lg transition-colors cursor-grab active:cursor-grabbing border
        ${isSelected
          ? 'bg-indigo-50 border-indigo-200'
          : 'bg-gray-50 border-transparent hover:bg-white hover:border-gray-200'
        }`}
    >
      <div className="flex items-center gap-2">
        {skill.type === 'command' ? (
          <Terminal className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        ) : (
          <Zap className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
        )}
        <span className="text-sm font-medium text-gray-900 truncate">{skill.name}</span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ml-auto ${
          skill.type === 'command'
            ? 'bg-amber-100 text-amber-700'
            : 'bg-indigo-100 text-indigo-700'
        }`}>
          {skill.type}
        </span>
      </div>
      {skill.description && (
        <p className="text-xs text-gray-500 mt-1 pl-5.5 line-clamp-1 leading-relaxed">
          {skill.description}
        </p>
      )}
    </button>
  );
}
