import { useState } from 'react';
import { useAppContext } from '../context/useAppContext';

export function BestPracticesPanel() {
  const { analysisResults } = useAppContext();
  const [expandedViolations, setExpandedViolations] = useState<Set<number>>(new Set());

  if (!analysisResults) {
    return null;
  }

  const { violations, warnings, suggestions } = analysisResults;

  // Convert to unified format for display
  const allIssues = [
    ...violations.map((v) => ({
      severity: v.severity.toLowerCase() as 'error' | 'warning' | 'info',
      message: v.description,
      ruleName: v.ruleId,
      type: v.violationType,
      details: v.suggestion,
    })),
    ...warnings.map((w) => ({
      severity: 'warning' as const,
      message: w.message,
      ruleName: w.ruleId,
      type: 'WARNING',
      details: undefined,
    })),
  ];

  if (allIssues.length === 0) {
    return (
      <div className="bg-gray-800 border border-gray-700 rounded-lg">
        <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
          <svg
            className="w-4 h-4 text-green-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h2 className="text-sm font-medium text-gray-200 uppercase tracking-wide">
            Best Practices
          </h2>
        </div>
        <div className="p-8 text-center">
          <div className="text-green-400 text-4xl mb-2">✓</div>
          <p className="text-sm font-medium text-gray-300">No violations found</p>
          <p className="text-xs text-gray-500 mt-1">
            Your WAF configuration follows best practices
          </p>
        </div>
      </div>
    );
  }

  const toggleViolation = (index: number) => {
    const newExpanded = new Set(expandedViolations);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedViolations(newExpanded);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'bg-red-900/30 border-red-700 text-red-300';
      case 'warning':
        return 'bg-yellow-900/30 border-yellow-700 text-yellow-300';
      case 'info':
        return 'bg-blue-900/30 border-blue-700 text-blue-300';
      default:
        return 'bg-gray-800 border-gray-700 text-gray-300';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error':
        return '⚠️';
      case 'warning':
        return '⚡';
      case 'info':
        return 'ℹ️';
      default:
        return '•';
    }
  };

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg">
      <div className="px-4 py-3 border-b border-gray-700 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-yellow-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <h2 className="text-sm font-medium text-gray-200 uppercase tracking-wide">
            Best Practices Analysis
          </h2>
        </div>
        <div className="flex gap-3 text-xs">
          <span className="text-red-400">
            {violations.length} {violations.length === 1 ? 'Error' : 'Errors'}
          </span>
          <span className="text-yellow-400">
            {warnings.length} {warnings.length === 1 ? 'Warning' : 'Warnings'}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-2">
        {allIssues.map((issue, idx) => {
          const isExpanded = expandedViolations.has(idx);
          const relatedSuggestion = suggestions.find((s) => s.ruleId === issue.ruleName);

          return (
            <div
              key={idx}
              className={`border rounded-lg overflow-hidden ${getSeverityColor(issue.severity)}`}
            >
              <button
                onClick={() => toggleViolation(idx)}
                className="w-full px-3 py-2 flex items-start justify-between hover:bg-gray-900/30"
              >
                <div className="flex items-start gap-2 text-left">
                  <span className="text-lg flex-shrink-0">{getSeverityIcon(issue.severity)}</span>
                  <div>
                    <div className="text-sm font-medium">{issue.message}</div>
                    {issue.ruleName && (
                      <div className="text-xs opacity-75 mt-0.5 font-mono">{issue.ruleName}</div>
                    )}
                  </div>
                </div>
                <span className="text-gray-500 text-xs flex-shrink-0 ml-2">
                  {isExpanded ? '▼' : '▶'}
                </span>
              </button>

              {isExpanded && (
                <div className="px-3 py-2 bg-gray-900/50 border-t border-current">
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-gray-500">Type:</span>{' '}
                      <span className="text-gray-300">{issue.type}</span>
                    </div>
                    {issue.details && (
                      <div>
                        <span className="text-gray-500">Recommendation:</span>
                        <p className="mt-1 text-gray-300">{issue.details}</p>
                      </div>
                    )}
                    {relatedSuggestion && (
                      <div>
                        <span className="text-gray-500">Additional Suggestion:</span>
                        <p className="mt-1 text-gray-300">{relatedSuggestion.message}</p>
                        {relatedSuggestion.benefit && (
                          <p className="mt-1 text-gray-400 text-xs">
                            Benefit: {relatedSuggestion.benefit}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {suggestions.length > 0 && (
        <div className="px-4 pb-4">
          <div className="pt-3 border-t border-gray-700">
            <h3 className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">
              Additional Suggestions
            </h3>
            <ul className="space-y-1.5">
              {suggestions
                .filter((s) => !allIssues.some((i) => i.ruleName === s.ruleId))
                .map((suggestion, idx) => (
                  <li key={idx} className="text-xs text-gray-400 flex items-start gap-2">
                    <span className="text-blue-400 flex-shrink-0">💡</span>
                    <div>
                      <div className="text-gray-300">{suggestion.message}</div>
                      {suggestion.benefit && (
                        <div className="text-xs text-gray-500 mt-0.5">
                          Benefit: {suggestion.benefit}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
