import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import './styles/story.css';
import './styles/scene.css';
import './styles/story-chrome.css';
import './styles/landing.css';
import './styles/ui.css';
import './utils/install';
import { letSheetsLeave } from './components/motion';

const root = document.getElementById('root')!;
letSheetsLeave(root);
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
