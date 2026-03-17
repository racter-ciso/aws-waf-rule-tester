import { createContext } from 'react';
import type { Rule, TestPayload } from '../types';
import type { EvaluationResult, AnalysisResult } from '../modules';

/**
 * Application state interface
 */
export interface AppState {
  // Parsed rules from CloudFormation template
  rules: Rule[];
  setRules: (rules: Rule[]) => void;

  // Selected rules for testing
  selectedRuleNames: Set<string>;
  setSelectedRuleNames: (names: Set<string>) => void;
  toggleRuleSelection: (ruleName: string) => void;
  selectAllRules: () => void;
  deselectAllRules: () => void;

  // Test payload
  payload: TestPayload;
  setPayload: (payload: TestPayload) => void;

  // Evaluation results
  evaluationResults: EvaluationResult[];
  setEvaluationResults: (results: EvaluationResult[]) => void;

  // Best practice analysis results
  analysisResults: AnalysisResult | null;
  setAnalysisResults: (results: AnalysisResult | null) => void;

  // Template content and format
  templateContent: string;
  templateFormat: 'yaml' | 'json';
  setTemplate: (content: string, format: 'yaml' | 'json') => void;

  // UI state
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;

  error: string | null;
  setError: (error: string | null) => void;

  // Actions
  clearSession: () => void;
  loadFromStorage: () => void;
}

/**
 * React context for application state
 */
export const AppContext = createContext<AppState | undefined>(undefined);
