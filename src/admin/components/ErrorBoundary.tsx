import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (error) {
      return (
        <div className="min-h-screen bg-[var(--admin-bg)] text-[var(--admin-text)] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center space-y-4">
            <div className="text-5xl">⚠️</div>
            <h2 className="text-xl font-extrabold text-[var(--admin-text)]">Une erreur est survenue</h2>
            <p className="text-sm text-[var(--admin-muted)] font-medium">
              Une erreur inattendue a empêché l'affichage de cette page.
            </p>
            <details className="text-left">
              <summary className="text-xs font-bold text-red-500 cursor-pointer">Détails techniques</summary>
              <pre className="mt-2 text-[10px] text-red-400 overflow-auto p-3 rounded-lg bg-black/20 max-h-40">
                {error.message}{'\n'}{error.stack}
              </pre>
            </details>
            <button
              onClick={() => this.setState({ error: null })}
              className="px-5 py-2.5 rounded-xl text-sm font-extrabold bg-[#FF9800] text-white hover:bg-[#E68A00] transition"
            >
              Réessayer
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
