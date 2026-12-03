import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'A apărut o eroare neașteptată.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh w-full bg-white dark:bg-[#000000] text-zinc-950 dark:text-white flex items-center justify-center p-6 text-center">
          <div className="max-w-sm space-y-4">
            <h2 className="text-lg font-semibold">Ceva nu a mers bine</h2>
            <p className="text-sm text-zinc-500 dark:text-[#8E8E93]">
              Aplicația a întâmpinat o eroare de sincronizare. Încearcă din nou.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 h-10 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-medium"
            >
              Reîncarcă
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
