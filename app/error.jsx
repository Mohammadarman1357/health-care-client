'use client';

export default function GlobalError({ error, reset }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
        <p className="text-sm text-slate-600">
          {error?.message || 'An unexpected interface error occurred.'}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
