import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed && parsed.error) {
        readable = `Access or database operation failed (${parsed.path || 'unknown'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-[#1B1716] border border-[#393331] rounded-2xl p-8 shadow-2xl">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#FFB000] mb-2">
              Application Notice
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white mb-3">
              Something interrupted this request
            </h1>
            <p className="text-sm text-[#FFF0DC]/80 leading-relaxed mb-6 break-words">
              {this.state.message || 'An unexpected error occurred while loading BITE LAB.'}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 rounded-lg bg-[#FF4B16] text-white text-sm font-semibold hover:bg-[#B51E18] transition-colors cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
