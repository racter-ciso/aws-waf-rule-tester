import { useState } from 'react';
import type { ReactNode } from 'react';
import type { TestPayload } from '../types';
import type { Rule } from '../types';
import { storageManager } from '../modules';
import { AppContext } from './AppContextDef';
import type { AppState } from './AppContextDef';

/**
 * Default test payload
 */
const defaultPayload: TestPayload = {
  uri: '/',
  queryParams: {},
  headers: {},
  body: '',
  method: 'GET',
};

/**
 * Load initial state from storage
 */
function loadInitialTemplate(): { content: string; format: 'yaml' | 'json' } {
  try {
    const saved = storageManager.loadTemplate();
    if (saved) return saved;
  } catch (err) {
    console.error('Failed to load template from storage:', err);
  }
  return { content: '', format: 'yaml' };
}

function loadInitialPayload(): TestPayload {
  try {
    const saved = storageManager.loadPayload();
    if (saved) return saved;
  } catch (err) {
    console.error('Failed to load payload from storage:', err);
  }
  return defaultPayload;
}

/**
 * AppProvider component
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const initialTemplate = loadInitialTemplate();
  const [rules, setRules] = useState<Rule[]>([]);
  const [selectedRuleNames, setSelectedRuleNames] = useState<Set<string>>(new Set());
  const [payload, setPayload] = useState<TestPayload>(() => loadInitialPayload());
  const [evaluationResults, setEvaluationResults] = useState<AppState['evaluationResults']>([]);
  const [analysisResults, setAnalysisResults] = useState<AppState['analysisResults']>(null);
  const [templateContent, setTemplateContent] = useState<string>(initialTemplate.content);
  const [templateFormat, setTemplateFormat] = useState<'yaml' | 'json'>(initialTemplate.format);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const toggleRuleSelection = (ruleName: string) => {
    const newSelected = new Set(selectedRuleNames);
    if (newSelected.has(ruleName)) {
      newSelected.delete(ruleName);
    } else {
      newSelected.add(ruleName);
    }
    setSelectedRuleNames(newSelected);
  };

  const selectAllRules = () => {
    setSelectedRuleNames(new Set(rules.map((r) => r.name)));
  };

  const deselectAllRules = () => {
    setSelectedRuleNames(new Set());
  };

  const updateRules = (newRules: Rule[]) => {
    setRules(newRules);
    setSelectedRuleNames(new Set(newRules.map((r) => r.name)));
  };

  const setTemplate = (content: string, format: 'yaml' | 'json') => {
    setTemplateContent(content);
    setTemplateFormat(format);
    try {
      storageManager.saveTemplate(content, format);
    } catch (err) {
      console.error('Failed to save template to storage:', err);
    }
  };

  const updatePayload = (newPayload: TestPayload) => {
    setPayload(newPayload);
    try {
      storageManager.savePayload(newPayload);
    } catch (err) {
      console.error('Failed to save payload to storage:', err);
    }
  };

  const clearSession = () => {
    setRules([]);
    setPayload(defaultPayload);
    setEvaluationResults([]);
    setAnalysisResults(null);
    setTemplateContent('');
    setError(null);
    try {
      storageManager.clearSession();
    } catch (err) {
      console.error('Failed to clear session:', err);
    }
  };

  const loadFromStorage = () => {
    try {
      const savedTemplate = storageManager.loadTemplate();
      if (savedTemplate) {
        setTemplateContent(savedTemplate.content);
        setTemplateFormat(savedTemplate.format);
      }
      const savedPayload = storageManager.loadPayload();
      if (savedPayload) {
        setPayload(savedPayload);
      }
    } catch (err) {
      console.error('Failed to load from storage:', err);
    }
  };

  const value: AppState = {
    rules,
    setRules: updateRules,
    selectedRuleNames,
    setSelectedRuleNames,
    toggleRuleSelection,
    selectAllRules,
    deselectAllRules,
    payload,
    setPayload: updatePayload,
    evaluationResults,
    setEvaluationResults,
    analysisResults,
    setAnalysisResults,
    templateContent,
    templateFormat,
    setTemplate,
    isLoading,
    setIsLoading,
    error,
    setError,
    clearSession,
    loadFromStorage,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
