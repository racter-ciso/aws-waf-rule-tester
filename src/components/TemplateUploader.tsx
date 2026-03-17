/* eslint-disable @typescript-eslint/no-explicit-any -- CloudFormation rule properties are dynamically typed */
import { useState, useRef } from 'react';
import type { DragEvent, ChangeEvent } from 'react';
import { useAppContext } from '../context/useAppContext';
import { parseTemplate } from '../modules';

export function TemplateUploader() {
  const { setRules, setTemplate, setError, error } = useAppContext();
  const [isDragging, setIsDragging] = useState(false);
  const [pasteContent, setPasteContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (content: string, filename?: string) => {
    setError(null);

    // Auto-detect format
    const format = filename?.endsWith('.json') || content.trim().startsWith('{') ? 'json' : 'yaml';

    // Parse template
    const result = parseTemplate(content, format);

    if (!result.success) {
      const errorMsg = `Parse error: ${result.errors.map((e) => e.message).join(', ')}`;
      setError(errorMsg);
      return;
    }

    // Extract rules from resources
    const allRules = result.resources.flatMap((resource) => {
      if (resource.type === 'AWS::WAFv2::WebACL') {
        const rules =
          (resource.properties as any).Rules || (resource.properties as any).rules || [];
        return rules;
      } else if (resource.type === 'AWS::WAFv2::RuleGroup') {
        const rules =
          (resource.properties as any).Rules || (resource.properties as any).rules || [];
        return rules;
      }
      return [];
    });

    if (allRules.length === 0) {
      setError(
        'No WAF rules found in template. Make sure your template contains AWS::WAFv2::WebACL or AWS::WAFv2::RuleGroup resources with Rules.'
      );
      return;
    }

    // Normalize rules to ensure they have required properties
    const normalizedRules = allRules.map((rule: any, index: number) => {
      // Handle action normalization - CloudFormation uses nested structure
      let actionType = 'BLOCK';
      const rawAction = rule.Action || rule.action;

      if (rawAction) {
        if (rawAction.type) {
          // Simple format: { type: 'BLOCK' }
          actionType = rawAction.type;
        } else if (rawAction.Block !== undefined || rawAction.block !== undefined) {
          // CloudFormation format: { Block: {} } or { Block: { CustomResponse: ... } }
          actionType = 'BLOCK';
        } else if (rawAction.Allow !== undefined || rawAction.allow !== undefined) {
          actionType = 'ALLOW';
        } else if (rawAction.Count !== undefined || rawAction.count !== undefined) {
          actionType = 'COUNT';
        }
      }

      // Normalize statement - convert PascalCase to camelCase recursively
      const rawStatement = rule.Statement || rule.statement || {};
      const normalizedStatement = normalizeStatement(rawStatement);

      return {
        ...rule,
        name: rule.Name || rule.name || `Rule-${index + 1}`,
        priority: rule.Priority ?? rule.priority ?? index,
        statement: normalizedStatement,
        action: { type: actionType },
        visibilityConfig: rule.VisibilityConfig || rule.visibilityConfig,
      };
    });

    // Update state
    setTemplate(content, format);
    setRules(normalizedRules);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleFile(content, file.name);
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleFile(content, file.name);
    };
    reader.readAsText(file);
  };

  const handlePaste = () => {
    if (pasteContent.trim()) {
      handleFile(pasteContent);
    }
  };

  /**
   * Normalize statement structure from CloudFormation PascalCase to camelCase
   */
  const normalizeStatement = (statement: any): any => {
    if (!statement || typeof statement !== 'object') {
      return statement;
    }

    if (Array.isArray(statement)) {
      return statement.map(normalizeStatement);
    }

    const normalized: any = {};

    for (const [key, value] of Object.entries(statement)) {
      // Convert PascalCase to camelCase
      const camelKey = key.charAt(0).toLowerCase() + key.slice(1);
      normalized[camelKey] = normalizeStatement(value);
    }

    return normalized;
  };

  return (
    <div className="bg-[#252526] border border-[#3e3e42] rounded-lg">
      <div className="px-4 py-3 border-b border-[#3e3e42] flex items-center gap-2">
        <svg
          className="w-4 h-4 text-orange-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
        <h2 className="text-sm font-medium text-gray-200">Upload Template</h2>
      </div>

      <div className="p-4 space-y-4">
        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-900/20 border border-red-800/50 rounded text-xs text-red-300">
            {error}
          </div>
        )}

        {/* File Upload */}
        <div
          className={`border-2 border-dashed rounded p-8 text-center transition-all ${
            isDragging
              ? 'border-orange-500 bg-orange-500/10'
              : 'border-[#3e3e42] hover:border-[#4e4e52] hover:bg-[#2d2d30]'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".yaml,.yml,.json"
            onChange={handleFileInput}
            className="hidden"
          />
          <div className="space-y-3">
            <svg
              className="w-12 h-12 mx-auto text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm rounded transition-colors"
            >
              Choose File
            </button>
            <p className="text-xs text-gray-400">
              Drop <span className="text-gray-300 font-mono">.yaml</span> or{' '}
              <span className="text-gray-300 font-mono">.json</span> file here
            </p>
          </div>
        </div>

        {/* Paste Area */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-2">Or paste template:</label>
          <textarea
            value={pasteContent}
            onChange={(e) => setPasteContent(e.target.value)}
            className="w-full h-32 px-3 py-2 bg-[#1e1e1e] border border-[#3e3e42] rounded text-sm font-mono text-gray-300 focus:outline-none focus:border-orange-500 placeholder-gray-600"
            placeholder="Paste CloudFormation template..."
          />
          <button
            onClick={handlePaste}
            disabled={!pasteContent.trim()}
            className="mt-2 px-4 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs rounded transition-colors"
          >
            Parse
          </button>
        </div>
      </div>
    </div>
  );
}
