import { Component, type ErrorInfo, type ReactNode } from 'react';
import { I18nContext } from '../i18n/context';
// server:start
import { sendError } from '../server/sendError';
// server:end
import styles from './ErrorBoundary.module.css';

interface State {
  failed: boolean;
}

/**
 * A render error anywhere below shows what happened and a way back, not a blank page. A class,
 * because React offers error boundaries only through the class lifecycle.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  static contextType = I18nContext;
  declare context: React.ContextType<typeof I18nContext>;
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected render error:', error, info.componentStack);
    // server:start
    sendError(error, true);
    // server:end
  }

  goHome = () => {
    window.location.hash = '#/';
    this.setState({ failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    const { t } = this.context;
    return (
      <main className={styles.page}>
        <h1>{t.errorTitle}</h1>
        <p>{t.errorText}</p>
        <button type="button" className="button" onClick={this.goHome}>
          {t.errorHome}
        </button>
      </main>
    );
  }
}
