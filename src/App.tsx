import { AppProvider } from './context/AppContext';
import { useAppContext } from './context/useAppContext';
import {
  TemplateUploader,
  RuleList,
  PayloadTester,
  EvaluationResults,
  BestPracticesPanel,
} from './components';
import './App.css';

function AppContent() {
  const { rules, clearSession } = useAppContext();

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-10">
        <div className="max-w-[1400px] mx-auto py-3 px-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">AWS WAF Rule Debugger</h1>
              <p className="text-xs text-gray-400">
                Parse and test CloudFormation WAF configurations
              </p>
            </div>
          </div>
          {rules.length > 0 && (
            <button
              onClick={clearSession}
              className="px-4 py-2 text-sm text-gray-300 hover:text-white bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors border border-gray-600"
            >
              Clear Session
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="h-[calc(100vh-73px)] flex">
        {rules.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="w-full max-w-2xl">
              <TemplateUploader />
            </div>
          </div>
        ) : (
          <>
            {/* Left Sidebar - Rules */}
            <aside className="w-80 border-r border-gray-700 bg-gray-800 overflow-y-auto">
              <RuleList />
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Top Section - Payload Tester */}
              <div
                className="border-b border-gray-700 bg-gray-800 p-4 overflow-y-auto"
                style={{ maxHeight: '45%' }}
              >
                <PayloadTester />
              </div>

              {/* Bottom Section - Results */}
              <div className="flex-1 overflow-y-auto bg-gray-900 p-4 space-y-4">
                <EvaluationResults />
                <BestPracticesPanel />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
