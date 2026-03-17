import { useState } from 'react';
import { useAppContext } from '../context/useAppContext';
import { wcuCalculator } from '../modules';
import type { WCUBreakdown, WCUComponent } from '../modules';

export function RuleList() {
  const { rules, selectedRuleNames, toggleRuleSelection, selectAllRules, deselectAllRules } =
    useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRules, setExpandedRules] = useState<Set<string>>(new Set());

  if (rules.length === 0) {
    return null;
  }

  const toggleRule = (ruleName: string) => {
    const newExpanded = new Set(expandedRules);
    if (newExpanded.has(ruleName)) {
      newExpanded.delete(ruleName);
    } else {
      newExpanded.add(ruleName);
    }
    setExpandedRules(newExpanded);
  };

  const filteredRules = rules.filter((rule) =>
    rule.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalWCU = rules.reduce((sum, rule) => {
    return sum + wcuCalculator.calculateRuleWCU(rule);
  }, 0);

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'ALLOW':
        return 'bg-green-900/30 text-green-400 border border-green-800/50';
      case 'BLOCK':
        return 'bg-red-900/30 text-red-400 border border-red-800/50';
      case 'COUNT':
        return 'bg-yellow-900/30 text-yellow-400 border border-yellow-800/50';
      default:
        return 'bg-gray-800 text-gray-400';
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-3 py-2 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-blue-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <h2 className="text-xs font-medium text-gray-200 uppercase tracking-wide">
            Rules{' '}
            <span className="text-gray-500">
              ({selectedRuleNames.size}/{rules.length})
            </span>
          </h2>
        </div>
        <div className="text-xs">
          <span className="text-gray-400">WCU:</span>{' '}
          <span className="text-blue-400 font-mono">{totalWCU}</span>
        </div>
      </div>

      <div className="px-3 py-2 border-b border-gray-700 flex gap-2 flex-shrink-0">
        <button onClick={selectAllRules} className="text-xs text-blue-400 hover:text-blue-300">
          Select All
        </button>
        <span className="text-gray-600">|</span>
        <button onClick={deselectAllRules} className="text-xs text-blue-400 hover:text-blue-300">
          Deselect All
        </button>
      </div>

      <div className="p-3 space-y-3 flex-1 overflow-y-auto">
        {/* Search */}
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter rules..."
          className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-gray-300 placeholder-gray-600 focus:outline-none focus:border-blue-500"
        />

        {/* Rules List */}
        <div className="space-y-1.5">
          {filteredRules.map((rule) => {
            const wcu: WCUBreakdown = wcuCalculator.explainWCU(rule);
            const isExpanded = expandedRules.has(rule.name);

            return (
              <div
                key={rule.name}
                className="border border-gray-700 rounded overflow-hidden hover:border-gray-600 transition-colors"
              >
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedRuleNames.has(rule.name)}
                    onChange={() => toggleRuleSelection(rule.name)}
                    className="ml-2 w-3 h-3 text-blue-600 bg-gray-900 border-gray-700 rounded focus:ring-blue-500"
                  />
                  <button
                    onClick={() => toggleRule(rule.name)}
                    className="flex-1 px-2 py-1.5 flex items-center justify-between hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center gap-1.5 text-left min-w-0">
                      <span className="text-gray-500 text-xs flex-shrink-0">
                        {isExpanded ? '▼' : '▶'}
                      </span>
                      <span className="text-xs text-gray-200 font-mono truncate">{rule.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400 flex-shrink-0 ml-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-medium ${getActionColor(
                          rule.action?.type || 'UNKNOWN'
                        )}`}
                      >
                        {(rule.action?.type || 'U')[0]}
                      </span>
                      <span className="font-mono">{wcu.totalWCU} WCU</span>
                    </div>
                  </button>
                </div>

                {isExpanded && (
                  <div className="px-2 py-1.5 bg-gray-900 border-t border-gray-700 text-xs space-y-2">
                    <div>
                      <span className="text-gray-500">Type:</span>{' '}
                      <span className="text-gray-300 font-mono text-xs">{rule.statement.type}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Priority:</span>{' '}
                      <span className="text-gray-300 font-mono">{rule.priority}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Action:</span>{' '}
                      <span className="text-gray-300 font-mono">
                        {rule.action?.type || 'UNKNOWN'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">WCU:</span>
                      <ul className="mt-1 ml-3 space-y-0.5">
                        {wcu.components.map((comp: WCUComponent, idx: number) => (
                          <li key={idx} className="text-gray-400 font-mono text-xs">
                            {comp.explanation}: <span className="text-blue-400">{comp.wcu}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="text-gray-500">Statement:</span>
                      <pre className="mt-1 p-2 bg-gray-950 rounded text-xs overflow-x-auto">
                        <code className="text-gray-300">
                          {JSON.stringify(rule.statement, null, 2)}
                        </code>
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredRules.length === 0 && (
          <p className="text-center text-gray-500 py-8 text-xs">No matching rules</p>
        )}
      </div>
    </div>
  );
}
