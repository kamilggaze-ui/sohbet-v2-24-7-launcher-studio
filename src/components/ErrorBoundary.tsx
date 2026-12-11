import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Gözlənilməz xəta baş verdi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Sohbet v3 ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#1E1F22] text-[#DBDEE1] flex items-center justify-center p-6">
          <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#F23F43]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-semibold text-white">Xəta baş verdi</h1>
            </div>
            <p className="text-sm text-[#B5BAC1] leading-relaxed break-words">
              Tətbiqdə gözlənilməz vəziyyət yarandı. Səhifəni yeniləyərək davam edə bilərsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Yenidən Yüklə</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
