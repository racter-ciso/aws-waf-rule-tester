import { useAppContext } from '../context/useAppContext';
import type { EvaluationResult, StatementMatch } from '../modules';

export function EvaluationResults() {
  const { evaluationResults } = useAppContext();

  if (evaluationResults.length === 0) {
    return null;
  }

  const matchedRules = evaluationResults.filter((r) => r.matched);

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg">
      <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
        <svg
          className="w-4 h-4 text-purple-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
          />
        </svg>
        <h2 className="text-sm font-medium text-gray-200 uppercase tracking-wide">
          Evaluation Results
        </h2>
      </div>

      <div className="p-4">
        {matchedRules.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-4xl mb-2">✓</div>
            <p className="text-sm font-medium">No rules matched</p>
            <p className="text-xs mt-1 text-gray-500">The payload would be allowed through</p>
          </div>
        ) : (
          <div className="space-y-3">
            {matchedRules.map((result) => (
              <ResultCard key={result.rule.name} result={result} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: EvaluationResult }) {
  const getActionColor = (action: string) => {
    switch (action) {
      case 'ALLOW':
        return 'bg-green-900/30 border-green-700 text-green-300';
      case 'BLOCK':
        return 'bg-red-900/30 border-red-700 text-red-300';
      case 'COUNT':
        return 'bg-yellow-900/30 border-yellow-700 text-yellow-300';
      default:
        return 'bg-gray-800 border-gray-700 text-gray-300';
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'ALLOW':
        return 'bg-green-600 text-white';
      case 'BLOCK':
        return 'bg-red-600 text-white';
      case 'COUNT':
        return 'bg-yellow-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  };

  return (
    <div className={`border rounded-lg p-3 ${getActionColor(result.action)}`}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-medium text-sm font-mono">{result.rule.name}</h3>
          <p className="text-xs text-gray-400 mt-0.5">Priority: {result.rule.priority}</p>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-medium ${getActionBadge(result.action)}`}>
          {result.action}
        </span>
      </div>

      {result.matchedStatements && result.matchedStatements.length > 0 && (
        <div className="mt-2 space-y-2">
          <div className="text-xs font-medium text-gray-400">Match Details:</div>
          {result.matchedStatements.map((match: StatementMatch, idx: number) => (
            <div key={idx} className="bg-gray-900/50 rounded p-2 space-y-1.5 text-xs">
              {match.fieldMatched && (
                <div>
                  <span className="text-gray-500">Field:</span>{' '}
                  <span className="text-gray-300 font-mono">{match.fieldMatched}</span>
                </div>
              )}
              {match.originalValue && (
                <div>
                  <span className="text-gray-500">Original:</span>{' '}
                  <code className="bg-gray-800 px-1 py-0.5 rounded text-gray-300">
                    {match.originalValue}
                  </code>
                </div>
              )}
              {match.transformedValue && match.transformedValue !== match.originalValue && (
                <div>
                  <span className="text-gray-500">Transformed:</span>{' '}
                  <code className="bg-gray-800 px-1 py-0.5 rounded text-gray-300">
                    {match.transformedValue}
                  </code>
                </div>
              )}
              {match.matchDetails && (
                <div>
                  <span className="text-gray-500">Details:</span>{' '}
                  <span className="text-gray-300">{match.matchDetails}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
