import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'אירעה שגיאה בלתי צפויה',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6 text-right" dir="rtl">
          <div className="max-w-md w-full bg-white border border-stone-200 rounded-xl p-8 space-y-4">
            <h2 className="text-2xl font-bold text-stone-900">משהו השתבש בטעינת המערכת</h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              נתקלנו בשגיאה זמנית בתקשורת עם השרת. ניתן לרענן את הדף כדי לנסות שוב.
            </p>
            <div className="text-xs font-mono bg-stone-100 text-stone-700 p-3 rounded-lg break-all" dir="ltr">
              {this.state.errorMessage.slice(0, 260)}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 bg-[#8C6D46] hover:bg-[#725736] text-white text-sm font-medium rounded-lg transition-colors"
            >
              רענון הדף
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
