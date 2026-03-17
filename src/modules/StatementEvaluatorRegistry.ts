import type { Statement, StatementType, TestPayload } from '../types';

/**
 * Result of evaluating a statement against a test payload
 */
export interface StatementMatchResult {
  matched: boolean;
  fieldMatched?: string;
  originalValue?: string;
  transformedValue?: string;
  matchDetails?: string;
  error?: string;
}

/**
 * Interface for statement evaluators
 * Each evaluator handles a specific statement type
 */
export interface StatementEvaluator {
  /**
   * The statement type this evaluator handles
   */
  readonly type: StatementType;

  /**
   * Evaluate a statement against a test payload
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult;

  /**
   * Provide a human-readable explanation of what this statement does
   * @param statement The statement to explain
   * @returns A description of the statement's behavior
   */
  explain(statement: Statement): string;
}

/**
 * Registry for statement evaluators
 * Implements a plugin architecture for extensible statement evaluation
 *
 * Requirements: 9.10 - Handle unsupported statement types gracefully
 */
export class StatementEvaluatorRegistry {
  private evaluators: Map<StatementType, StatementEvaluator> = new Map();

  /**
   * Register a statement evaluator
   * @param evaluator The evaluator to register
   */
  register(evaluator: StatementEvaluator): void {
    this.evaluators.set(evaluator.type, evaluator);
  }

  /**
   * Get an evaluator for a specific statement type
   * @param type The statement type
   * @returns The evaluator if found, null otherwise
   */
  getEvaluator(type: StatementType): StatementEvaluator | null {
    return this.evaluators.get(type) || null;
  }

  /**
   * Get all supported statement types
   * @returns Array of supported statement types
   */
  getSupportedTypes(): StatementType[] {
    return Array.from(this.evaluators.keys());
  }

  /**
   * Check if a statement type is supported
   * @param type The statement type to check
   * @returns True if supported, false otherwise
   */
  isSupported(type: StatementType): boolean {
    return this.evaluators.has(type);
  }
}

/**
 * Global registry instance
 */
export const statementEvaluatorRegistry = new StatementEvaluatorRegistry();
