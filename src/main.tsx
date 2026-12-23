// First, so that a component's own styles win over the base rules.
import './styles/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './i18n/LanguageProvider';
// server:start
import { listenForErrors } from './server';
// server:end
import { ThemeProvider } from './theme/ThemeProvider';

// server:start
listenForErrors();
// server:end

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </ErrorBoundary>
    </LanguageProvider>
  </StrictMode>,
);
