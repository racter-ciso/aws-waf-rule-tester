// Core modules
export { parseTemplate } from './TemplateParser';
export { transform, applyTransformation, explainTransformation } from './TextTransformer';
export type { TransformResult, TransformStep } from './TextTransformer';
export { statementEvaluatorRegistry } from './StatementEvaluatorRegistry';
export type { StatementEvaluator, StatementMatchResult } from './StatementEvaluatorRegistry';
export { registerEvaluators, ByteMatchStatementEvaluator } from './evaluators';
export { ruleEvaluator, RuleEvaluator } from './RuleEvaluator';
export type { EvaluationResult, StatementMatch, RuleMatchResult } from './RuleEvaluator';
export { wcuCalculator, WCUCalculator } from './WCUCalculator';
export type { WCUBreakdown, WCUComponent } from './WCUCalculator';
export { bestPracticeAnalyzer, BestPracticeAnalyzer } from './BestPracticeAnalyzer';
export type {
  Violation,
  Warning,
  Suggestion,
  AnalysisResult,
  ViolationSeverity,
  ViolationType,
} from './BestPracticeAnalyzer';
export { storageManager, StorageManager } from './StorageManager';
