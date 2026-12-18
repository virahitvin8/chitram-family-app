import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FamilyPlayer ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0F] text-[#F4F4F6] flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#E50914]">Something went wrong</h1>
          <p className="text-sm text-[#A1A1AA] max-w-md">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="min-h-[52px] px-6 rounded-2xl bg-[#E50914] text-white font-bold"
          >
            Reload FamilyPlayer
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
