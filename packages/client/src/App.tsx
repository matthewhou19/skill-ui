import { useState, useMemo, useCallback } from 'react';
import { X, ArrowLeft } from 'lucide-react';
import { Sidebar } from './components/layout/Sidebar';
import { SkillDetailPage } from './pages/SkillDetailPage';
import { SkillEditorPage } from './pages/SkillEditorPage';
import { MergePage } from './pages/MergePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { useSkills, useProjects } from './hooks/useSkills';
import { api } from './lib/api';
import type { SkillListItem } from './types/skill';
import { Toaster } from './components/ui/Toast';
import { ToastContext, useToastState } from './hooks/useToast';

type View = 'none' | 'detail' | 'create' | 'edit' | 'merge' | 'discover';

function App() {
  const toastCtx = useToastState();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [view, setView] = useState<View>('none');
  const [selectedSkill, setSelectedSkill] = useState<SkillListItem | null>(
    null
  );
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  const params = useMemo(
    () => ({
      q: search || undefined,
      type: typeFilter || undefined,
    }),
    [search, typeFilter]
  );
  const { skills, loading, refresh } = useSkills(params);
  const { projects, refresh: refreshProjects } = useProjects();

  const handleSelectSkill = useCallback((skill: SkillListItem) => {
    setSelectedSkill(skill);
    setView('detail');
  }, []);

  const handleCreateNew = useCallback(() => {
    setSelectedSkill(null);
    setView('create');
  }, []);

  const handleMerge = useCallback(() => {
    setSelectedSkill(null);
    setView('merge');
  }, []);

  const handleDiscover = useCallback(() => {
    setSelectedSkill(null);
    setView('discover');
  }, []);

  const handleBack = useCallback(() => {
    if (selectedSkill) {
      setView('detail');
    } else {
      setView('none');
    }
  }, [selectedSkill]);

  const handleSaved = useCallback(() => {
    refresh();
    if (selectedSkill) {
      setView('detail');
    } else {
      setView('none');
    }
  }, [refresh, selectedSkill]);

  const handleDeleted = useCallback(() => {
    setSelectedSkill(null);
    setView('none');
    refresh();
  }, [refresh]);

  const handleCreateProject = useCallback(() => {
    setNewProjectName('');
    setShowNewProject(true);
  }, []);

  const handleSubmitNewProject = useCallback(async () => {
    const name = newProjectName.trim();
    if (!name) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      await api.createProject({ id, name, description: '' });
      refreshProjects();
      setShowNewProject(false);
      setNewProjectName('');
    } catch (err) {
      toastCtx.toast(`Failed to create project: ${err}`, 'error');
    }
  }, [newProjectName, refreshProjects, toastCtx]);

  const renderContent = () => {
    switch (view) {
      case 'detail':
        if (!selectedSkill) return null;
        return (
          <SkillDetailPage
            skill={selectedSkill}
            projects={projects}
            onEdit={() => setView('edit')}
            onDeleted={handleDeleted}
            onProjectChanged={() => {
              refresh();
              refreshProjects();
            }}
          />
        );
      case 'create':
        return (
          <SkillEditorPage onSaved={handleSaved} onCancel={handleBack} />
        );
      case 'edit':
        return (
          <SkillEditorPage
            editId={selectedSkill?.id}
            onSaved={handleSaved}
            onCancel={handleBack}
          />
        );
      case 'merge':
        return (
          <MergePage
            skills={skills}
            onMerged={() => {
              refresh();
              setView('none');
            }}
            onCancel={handleBack}
          />
        );
      case 'discover':
        return <DiscoverPage onInstalled={refresh} />;
      default:
        return null;
    }
  };

  const handleSkillDropped = useCallback(() => {
    refresh();
    refreshProjects();
  }, [refresh, refreshProjects]);

  const sidebarProps = {
    skills,
    projects,
    loading,
    search,
    onSearchChange: setSearch,
    typeFilter,
    onTypeFilterChange: setTypeFilter,
    selectedSkillId: selectedSkill?.id ?? null,
    onSelectSkill: handleSelectSkill,
    onCreateNew: handleCreateNew,
    onMerge: handleMerge,
    onCreateProject: handleCreateProject,
    onDiscover: handleDiscover,
    onSkillDropped: handleSkillDropped,
  };

  const newProjectDialog = showNewProject && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-96">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">New Project</h2>
          <button
            onClick={() => setShowNewProject(false)}
            className="p-1 rounded hover:bg-gray-100 text-gray-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          autoFocus
          type="text"
          placeholder="Project name"
          value={newProjectName}
          onChange={(e) => setNewProjectName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmitNewProject();
            if (e.key === 'Escape') setShowNewProject(false);
          }}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg mb-4
                     focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowNewProject(false)}
            className="px-3 py-1.5 text-sm rounded-lg text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmitNewProject}
            disabled={!newProjectName.trim()}
            className="px-3 py-1.5 text-sm rounded-lg bg-indigo-600 text-white
                       hover:bg-indigo-700 disabled:opacity-50"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <ToastContext.Provider value={toastCtx}>
      {view === 'none' ? (
        <div className="flex h-screen bg-gray-50">
          <Sidebar {...sidebarProps} fullWidth />
          {newProjectDialog}
        </div>
      ) : (
        <div className="h-screen bg-gray-50 flex flex-col">
          <div className="border-b border-gray-200 bg-white px-4 py-2">
            <button
              onClick={() => setView('none')}
              className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900
                         transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to skills
            </button>
          </div>
          <main className="flex-1 overflow-auto">{renderContent()}</main>
          {newProjectDialog}
        </div>
      )}
      <Toaster />
    </ToastContext.Provider>
  );
}

export default App;
