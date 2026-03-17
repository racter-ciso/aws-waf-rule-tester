import type { Rule, TestPayload, Statement, StatementType } from '../types';
import { statementEvaluatorRegistry } from './StatementEvaluatorRegistry';

/**
 * EvaluationResult represents the result of evaluating a single rule against a payload
 */
export interface EvaluationResult {
  rule: Rule;
  matched: boolean;
  action: 'ALLOW' | 'BLOCK' | 'COUNT';
  matchedStatements: StatementMatch[];
  priority: number;
  error?: string;
}

/**
 * StatementMatch provides details about which statement matched and how
 */
export interface StatementMatch {
  statementType: string;
  fieldMatched: string;
  originalValue: string;
  transformedValue: string;
  matchDetails: string;
}

/**
 * RuleMatchResult is the internal result of evaluating a single rule
 */
export interface RuleMatchResult {
  matched: boolean;
  matchedStatements: StatementMatch[];
  error?: string;
}

/**
 * RuleEvaluator
 *
 * Evaluates test payloads against parsed WAF rules.
 * Handles rule priority ordering and statement evaluation.
 *
 * Requirements: 4.1, 4.2, 4.6 - Rule evaluation and matching
 * Design: Property 7, 8, 9 - Complete rule evaluation, match result completeness, priority-based ordering
 */
export class RuleEvaluator {
  /**
   * Evaluate a test payload against all rules
   * Rules are evaluated in priority order (lowest priority number first)
   *
   * @param rules The rules to evaluate
   * @param payload The test payload to evaluate against
   * @returns Array of evaluation results for all rules
   */
  evaluatePayload(rules: Rule[], payload: TestPayload): EvaluationResult[] {
    // Sort rules by priority (lowest number = highest priority = evaluated first)
    const sortedRules = this.sortRulesByPriority(rules);

    // Evaluate each rule
    const results: EvaluationResult[] = [];

    for (const rule of sortedRules) {
      const ruleResult = this.evaluateRule(rule, payload);
      results.push(ruleResult);
    }

    return results;
  }

  /**
   * Evaluate a single rule against a test payload
   *
   * @param rule The rule to evaluate
   * @param payload The test payload to evaluate against
   * @returns The evaluation result
   */
  evaluateRule(rule: Rule, payload: TestPayload): EvaluationResult {
    // Evaluate the rule's statement
    const statementResult = this.evaluateStatement(rule.statement, payload);

    // Determine the action
    const action = this.getActionType(rule);

    // Build the evaluation result
    const result: EvaluationResult = {
      rule,
      matched: statementResult.matched,
      action,
      matchedStatements: statementResult.matchedStatements,
      priority: rule.priority,
    };

    if (statementResult.error) {
      result.error = statementResult.error;
    }

    return result;
  }

  /**
   * Evaluate a statement against a test payload
   * Uses the statement evaluator registry to find the appropriate evaluator
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluateStatement(statement: Statement, payload: TestPayload): RuleMatchResult {
    // Determine the statement type
    const statementType = this.getStatementType(statement);

    if (!statementType) {
      return {
        matched: false,
        matchedStatements: [],
        error: 'Unable to determine statement type',
      };
    }

    // Get the evaluator from the registry
    const evaluator = statementEvaluatorRegistry.getEvaluator(statementType);

    if (!evaluator) {
      return {
        matched: false,
        matchedStatements: [],
        error: `No evaluator found for statement type: ${statementType}`,
      };
    }

    // Evaluate the statement
    const result = evaluator.evaluate(statement, payload);

    // Convert StatementMatchResult to RuleMatchResult
    const matchedStatements: StatementMatch[] = [];

    if (result.matched && result.fieldMatched) {
      matchedStatements.push({
        statementType,
        fieldMatched: result.fieldMatched,
        originalValue: result.originalValue || '',
        transformedValue: result.transformedValue || '',
        matchDetails: result.matchDetails || 'Statement matched',
      });
    }

    return {
      matched: result.matched,
      matchedStatements,
      error: result.error,
    };
  }

  /**
   * Sort rules by priority (lowest priority number first)
   *
   * @param rules The rules to sort
   * @returns Sorted rules array
   */
  private sortRulesByPriority(rules: Rule[]): Rule[] {
    return [...rules].sort((a, b) => a.priority - b.priority);
  }

  /**
   * Get the action type from a rule
   *
   * @param rule The rule to get the action from
   * @returns The action type
   */
  private getActionType(rule: Rule): 'ALLOW' | 'BLOCK' | 'COUNT' {
    if (rule.action.allow) {
      return 'ALLOW';
    }
    if (rule.action.block) {
      return 'BLOCK';
    }
    if (rule.action.count) {
      return 'COUNT';
    }
    // Default to BLOCK if no action is specified
    return 'BLOCK';
  }

  /**
   * Determine the type of a statement
   *
   * @param statement The statement to analyze
   * @returns The statement type or null if unknown
   */
  private getStatementType(statement: Statement): StatementType | null {
    if (statement.type) {
      return statement.type;
    }

    // Infer type from properties
    if (statement.byteMatchStatement) return 'ByteMatchStatement';
    if (statement.sqliMatchStatement) return 'SqliMatchStatement';
    if (statement.xssMatchStatement) return 'XssMatchStatement';
    if (statement.sizeConstraintStatement) return 'SizeConstraintStatement';
    if (statement.geoMatchStatement) return 'GeoMatchStatement';
    if (statement.ipSetReferenceStatement) return 'IPSetReferenceStatement';
    if (statement.regexPatternSetReferenceStatement) return 'RegexPatternSetReferenceStatement';
    if (statement.regexMatchStatement) return 'RegexMatchStatement';
    if (statement.rateBasedStatement) return 'RateBasedStatement';
    if (statement.andStatement) return 'AndStatement';
    if (statement.orStatement) return 'OrStatement';
    if (statement.notStatement) return 'NotStatement';
    if (statement.managedRuleGroupStatement) return 'ManagedRuleGroupStatement';
    if (statement.ruleGroupReferenceStatement) return 'RuleGroupReferenceStatement';
    if (statement.labelMatchStatement) return 'LabelMatchStatement';

    return null;
  }
}

// Export a singleton instance
export const ruleEvaluator = new RuleEvaluator();
