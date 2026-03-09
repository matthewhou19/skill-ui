import { Zap, Terminal, Plus, GitMerge } from 'lucide-react';
import type { SkillListItem } from '../types/skill';

interface DashboardPageProps {
  skills: SkillListItem[];
  onCreateNew: () => void;
  onMerge: () => void;
  onSelectSkill: (skill: SkillListItem) => void;
}

export function DashboardPage({
  skills,
  onCreateNew,
  onMerge,
  onSelectSkill,
}: DashboardPageProps) {
  const skillCount = skills.filter((s) => s.type === 'skill').length;
  const commandCount = skills.filter((s) => s.type === 'command').length;
  const allTags = [...new Set(skills.flatMap((s) => s.tags))];
  const recentSkills = [...skills]
    .sort(
      (a, b) =>
        new Date(b.lastModified).getTime() -
        new Date(a.lastModified).getTime()
    )
    .slice(0, 5);

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        Skill Manager
      </h1>
      <p className="text-gray-500 mb-8">
        Manage your Claude Code skills and commands
      </p>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard
          icon={Zap}
          label="Skills"
          value={skillCount}
          color="indigo"
        />
        <StatCard
          icon={Terminal}
          label="Commands"
          value={commandCount}
          color="amber"
        />
        <StatCard
          icon={Zap}
          label="Tags"
          value={allTags.length}
          color="emerald"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <button
          onClick={onCreateNew}
          className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg
                     hover:border-indigo-300 hover:shadow-sm transition-all text-left"
        >
          <div className="p-2 bg-indigo-100 rounded-lg">
            <Plus className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              Create New Skill
            </p>
            <p className="text-xs text-gray-500">
              Build a new skill or command
            </p>
          </div>
        </button>
        <button
          onClick={onMerge}
          className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg
                     hover:border-indigo-300 hover:shadow-sm transition-all text-left"
        >
          <div className="p-2 bg-purple-100 rounded-lg">
            <GitMerge className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">Merge Skills</p>
            <p className="text-xs text-gray-500">
              Combine two skills into one
            </p>
          </div>
        </button>
      </div>

      {/* Recent Skills */}
      <div>
        <h2 className="text-sm font-medium text-gray-700 mb-3">
          Recently Modified
        </h2>
        <div className="space-y-2">
          {recentSkills.map((skill) => (
            <button
              key={skill.id}
              onClick={() => onSelectSkill(skill)}
              className="w-full flex items-center justify-between p-3 bg-white border
                         border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-sm
                         transition-all text-left"
            >
              <div className="flex items-center gap-3">
                {skill.type === 'command' ? (
                  <Terminal className="w-4 h-4 text-amber-500" />
                ) : (
                  <Zap className="w-4 h-4 text-indigo-500" />
                )}
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {skill.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate max-w-md">
                    {skill.description}
                  </p>
                </div>
              </div>
              <span className="text-xs text-gray-400 shrink-0">
                {new Date(skill.lastModified).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: string;
}) {
  const colorClasses: Record<string, { bg: string; text: string }> = {
    indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  };
  const c = colorClasses[color] || colorClasses.indigo;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className={`p-1.5 ${c.bg} rounded`}>
          <Icon className={`w-4 h-4 ${c.text}`} />
        </div>
        <span className="text-sm text-gray-500">{label}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
