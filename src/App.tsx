import React from 'react';
import { useEditorStore } from './store/useEditorStore';
import { HomeView } from './components/HomeView';
import { EditorView } from './components/EditorView';

export const App: React.FC = () => {
  const { project, openProject, closeProject } = useEditorStore();

  if (!project) {
    return <HomeView onOpenProject={openProject} />;
  }

  return <EditorView onBackHome={closeProject} />;
};

export default App;
