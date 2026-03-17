import { useState } from 'react';
import { useAppContext } from '../context/useAppContext';
import { ruleEvaluator, bestPracticeAnalyzer } from '../modules';
import type { TestPayload } from '../types';

export function PayloadTester() {
  const {
    rules,
    selectedRuleNames,
    payload,
    setPayload,
    setEvaluationResults,
    setAnalysisResults,
  } = useAppContext();
  const [uri, setUri] = useState(payload.uri);
  const [method, setMethod] = useState(payload.method);
  const [queryParams, setQueryParams] = useState(
    Object.entries(payload.queryParams).map(([key, value]) => ({ key, value }))
  );
  const [headers, setHeaders] = useState(
    Object.entries(payload.headers).map(([key, value]) => ({ key, value }))
  );
  const [body, setBody] = useState(payload.body);

  const addQueryParam = () => {
    setQueryParams([...queryParams, { key: '', value: '' }]);
  };

  const updateQueryParam = (index: number, field: 'key' | 'value', value: string) => {
    const updated = [...queryParams];
    updated[index][field] = value;
    setQueryParams(updated);
  };

  const removeQueryParam = (index: number) => {
    setQueryParams(queryParams.filter((_, i) => i !== index));
  };

  const addHeader = () => {
    setHeaders([...headers, { key: '', value: '' }]);
  };

  const updateHeader = (index: number, field: 'key' | 'value', value: string) => {
    const updated = [...headers];
    updated[index][field] = value;
    setHeaders(updated);
  };

  const removeHeader = (index: number) => {
    setHeaders(headers.filter((_, i) => i !== index));
  };

  const handleEvaluate = () => {
    // Build payload
    const testPayload: TestPayload = {
      uri,
      method,
      queryParams: Object.fromEntries(
        queryParams.filter((p) => p.key).map((p) => [p.key, p.value])
      ),
      headers: Object.fromEntries(headers.filter((h) => h.key).map((h) => [h.key, h.value])),
      body,
    };

    // Update context
    setPayload(testPayload);

    // Filter to only selected rules
    const selectedRules = rules.filter((r) => selectedRuleNames.has(r.name));

    // Evaluate rules
    const results = ruleEvaluator.evaluatePayload(selectedRules, testPayload);
    setEvaluationResults(results);

    // Analyze best practices (use all rules for analysis)
    const analysis = bestPracticeAnalyzer.analyzeRules(rules);
    setAnalysisResults(analysis);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-3">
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
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
        <h2 className="text-sm font-medium text-gray-200 uppercase tracking-wide">Test Payload</h2>
      </div>

      {/* Method and URI */}
      <div className="grid grid-cols-4 gap-2">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-gray-300 focus:outline-none focus:border-blue-500"
          >
            <option>GET</option>
            <option>POST</option>
            <option>PUT</option>
            <option>DELETE</option>
            <option>PATCH</option>
          </select>
        </div>
        <div className="col-span-3">
          <label className="block text-xs font-medium text-gray-400 mb-1">URI</label>
          <input
            type="text"
            value={uri}
            onChange={(e) => setUri(e.target.value)}
            className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs font-mono text-gray-300 focus:outline-none focus:border-blue-500"
            placeholder="/api/users"
          />
        </div>
      </div>

      {/* Query Parameters */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="block text-xs font-medium text-gray-400">Query Parameters</label>
          <button onClick={addQueryParam} className="text-xs text-blue-400 hover:text-blue-300">
            + Add
          </button>
        </div>
        <div className="space-y-1">
          {queryParams.map((param, idx) => (
            <div key={idx} className="flex gap-1">
              <input
                type="text"
                value={param.key}
                onChange={(e) => updateQueryParam(idx, 'key', e.target.value)}
                placeholder="key"
                className="flex-1 px-2 py-1 bg-gray-900 border border-gray-700 rounded text-xs font-mono text-gray-300 focus:outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={param.value}
                onChange={(e) => updateQueryParam(idx, 'value', e.target.value)}
                placeholder="value"
                className="flex-1 px-2 py-1 bg-gray-900 border border-gray-700 rounded text-xs font-mono text-gray-300 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={() => removeQueryParam(idx)}
                className="px-2 py-1 text-red-400 hover:text-red-300 text-xs"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Headers */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="block text-xs font-medium text-gray-400">Headers</label>
          <button onClick={addHeader} className="text-xs text-blue-400 hover:text-blue-300">
            + Add
          </button>
        </div>
        <div className="space-y-1">
          {headers.map((header, idx) => (
            <div key={idx} className="flex gap-1">
              <input
                type="text"
                value={header.key}
                onChange={(e) => updateHeader(idx, 'key', e.target.value)}
                placeholder="Header-Name"
                className="flex-1 px-2 py-1 bg-gray-900 border border-gray-700 rounded text-xs font-mono text-gray-300 focus:outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={header.value}
                onChange={(e) => updateHeader(idx, 'value', e.target.value)}
                placeholder="value"
                className="flex-1 px-2 py-1 bg-gray-900 border border-gray-700 rounded text-xs font-mono text-gray-300 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={() => removeHeader(idx)}
                className="px-2 py-1 text-red-400 hover:text-red-300 text-xs"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">Body</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full h-24 px-2 py-1.5 bg-gray-900 border border-gray-700 rounded font-mono text-xs text-gray-300 focus:outline-none focus:border-blue-500 placeholder-gray-600"
          placeholder='{"key": "value"}'
        />
      </div>

      {/* Evaluate Button */}
      <button
        onClick={handleEvaluate}
        disabled={rules.length === 0 || selectedRuleNames.size === 0}
        className="w-full px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
      >
        Evaluate{' '}
        {selectedRuleNames.size > 0
          ? `${selectedRuleNames.size} Selected Rule${selectedRuleNames.size > 1 ? 's' : ''}`
          : 'Rules'}
      </button>
    </div>
  );
}
