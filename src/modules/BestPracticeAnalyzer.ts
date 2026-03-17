import type { Rule, Statement } from '../types';
import { wcuCalculator } from './WCUCalculator';

/**
 * Violation severity levels
 */
export type ViolationSeverity = 'ERROR' | 'WARNING' | 'INFO';

/**
 * Violation types
 */
export type ViolationType =
  | 'NOT_IN_OR_STATEMENT'
  | 'EXCESSIVE_TEXT_TRANSFORMATIONS'
  | 'OVERLY_BROAD_PATTERN'
  | 'INEFFICIENT_RULE_ORDER'
  | 'UNSCOPED_NOT_STATEMENT'
  | 'COUNT_WITHOUT_MONITORING'
  | 'MISSING_RATE_LIMIT'
  | 'DUPLICATE_RULES'
  | 'WCU_LIMIT_EXCEEDED'
  | 'MISSING_SCOPE_DOWN';

/**
 * Violation represents a best practice violation
 */
export interface Violation {
  severity: ViolationSeverity;
  ruleId: string;
  violationType: ViolationType;
  description: string;
  location: string;
  suggestion: string;
}

/**
 * Warning represents a potential issue
 */
export interface Warning {
  ruleId: string;
  message: string;
}

/**
 * Suggestion represents an optimization opportunity
 */
export interface Suggestion {
  ruleId: string;
  message: string;
  benefit: string;
}

/**
 * AnalysisResult contains all analysis findings
 */
export interface AnalysisResult {
  violations: Violation[];
  warnings: Warning[];
  suggestions: Suggestion[];
  totalWCU: number;
}

/**
 * BestPracticeAnalyzer
 *
 * Identifies anti-patterns and optimization opportunities in WAF rules.
 *
 * Requirements: 6.1-6.10 - Best practice analysis
 * Design: Properties 12-19, 36-38 - Various best practice checks
 */
export class BestPracticeAnalyzer {
  /**
   * Analyze a set of rules for best practice violations
   *
   * @param rules The rules to analyze
   * @returns Analysis results with violations, warnings, and suggestions
   */
  analyzeRules(rules: Rule[]): AnalysisResult {
    const violations: Violation[] = [];
    const warnings: Warning[] = [];
    const suggestions: Suggestion[] = [];

    // Calculate total WCU
    const totalWCU = wcuCalculator.calculateTotalWCU(rules);

    // Check for WCU limit exceeded
    if (totalWCU > 5000) {
      violations.push({
        severity: 'ERROR',
        ruleId: 'ALL_RULES',
        violationType: 'WCU_LIMIT_EXCEEDED',
        description: `Total WCU (${totalWCU}) exceeds AWS WAF limit of 5000`,
        location: 'Web ACL',
        suggestion:
          'Reduce the number of rules or optimize existing rules to lower WCU consumption',
      });
    }

    // Analyze each rule
    for (const rule of rules) {
      const ruleViolations = this.checkRule(rule);
      violations.push(...ruleViolations);
    }

    // Check for inefficient rule ordering
    const orderingViolations = this.checkRuleOrdering(rules);
    violations.push(...orderingViolations);

    return {
      violations,
      warnings,
      suggestions,
      totalWCU,
    };
  }

  /**
   * Check a single rule for best practice violations
   *
   * @param rule The rule to check
   * @returns Array of violations found
   */
  checkRule(rule: Rule): Violation[] {
    const violations: Violation[] = [];

    // Check for NotStatement in OrStatement
    const notInOrViolations = this.checkNotInOrStatement(rule);
    violations.push(...notInOrViolations);

    // Check for excessive text transformations
    const excessiveTransformViolations = this.checkExcessiveTransformations(rule);
    violations.push(...excessiveTransformViolations);

    // Check for overly broad patterns
    const broadPatternViolations = this.checkBroadPatterns(rule);
    violations.push(...broadPatternViolations);

    // Check for unscoped NotStatement
    const unscopedNotViolations = this.checkUnscopedNotStatement(rule);
    violations.push(...unscopedNotViolations);

    // Check for COUNT without monitoring
    const countWithoutMonitoringViolations = this.checkCountWithoutMonitoring(rule);
    violations.push(...countWithoutMonitoringViolations);

    return violations;
  }

  /**
   * Get suggestions for a specific violation
   *
   * @param violation The violation to get suggestions for
   * @returns Array of suggestions
   */
  getSuggestions(violation: Violation): Suggestion[] {
    const suggestions: Suggestion[] = [];

    switch (violation.violationType) {
      case 'NOT_IN_OR_STATEMENT':
        suggestions.push({
          ruleId: violation.ruleId,
          message: 'Move NotStatement to the top level or restructure the logic',
          benefit: 'Prevents short-circuit evaluation issues and improves rule clarity',
        });
        break;

      case 'EXCESSIVE_TEXT_TRANSFORMATIONS':
        suggestions.push({
          ruleId: violation.ruleId,
          message: 'Reduce the number of text transformations to 3 or fewer',
          benefit: 'Improves performance and reduces WCU consumption',
        });
        break;

      case 'OVERLY_BROAD_PATTERN':
        suggestions.push({
          ruleId: violation.ruleId,
          message: 'Make the pattern more specific to reduce false positives',
          benefit: 'Reduces false positives and improves security posture',
        });
        break;

      case 'WCU_LIMIT_EXCEEDED':
        suggestions.push({
          ruleId: violation.ruleId,
          message: 'Consider splitting rules across multiple Web ACLs or optimizing high-WCU rules',
          benefit: 'Stays within AWS WAF limits and may improve performance',
        });
        break;

      case 'COUNT_WITHOUT_MONITORING':
        suggestions.push({
          ruleId: violation.ruleId,
          message: 'Enable visibilityConfig with metrics to monitor COUNT actions',
          benefit: 'Provides visibility into rule matches for tuning and debugging',
        });
        break;
    }

    return suggestions;
  }

  /**
   * Check for NotStatement nested in OrStatement (should be first for performance)
   *
   * @param rule The rule to check
   * @returns Array of violations found
   */
  private checkNotInOrStatement(rule: Rule): Violation[] {
    const violations: Violation[] = [];

    const checkStatement = (statement: Statement, path: string): void => {
      if (statement.orStatement) {
        // Check if any nested statement is a NotStatement
        let hasNotStatement = false;
        let firstNotStatementIndex = -1;

        for (let i = 0; i < statement.orStatement.statements.length; i++) {
          const nested = statement.orStatement.statements[i];
          if (nested.notStatement) {
            hasNotStatement = true;
            if (firstNotStatementIndex === -1) {
              firstNotStatementIndex = i;
            }
          }
          // Recursively check nested statements
          checkStatement(nested, `${path}.orStatement.statements[${i}]`);
        }

        // If there's a NotStatement but it's not first, flag it
        if (hasNotStatement && firstNotStatementIndex > 0) {
          violations.push({
            severity: 'WARNING',
            ruleId: rule.name,
            violationType: 'NOT_IN_OR_STATEMENT',
            description: `NotStatement found at position ${firstNotStatementIndex} in OrStatement (should be first for optimal performance)`,
            location: `${path}.orStatement.statements[${firstNotStatementIndex}]`,
            suggestion:
              'Move NotStatement to the first position in OrStatement for better short-circuit evaluation and performance',
          });
        }
      }

      // Recursively check other logical operators
      if (statement.andStatement) {
        statement.andStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.andStatement.statements[${i}]`);
        });
      }

      if (statement.notStatement) {
        checkStatement(statement.notStatement.statement, `${path}.notStatement`);
      }
    };

    checkStatement(rule.statement, 'statement');
    return violations;
  }

  /**
   * Check for excessive text transformations (>3 on same field)
   *
   * @param rule The rule to check
   * @returns Array of violations found
   */
  private checkExcessiveTransformations(rule: Rule): Violation[] {
    const violations: Violation[] = [];

    const checkStatement = (statement: Statement, path: string): void => {
      if (statement.byteMatchStatement) {
        const transformCount = statement.byteMatchStatement.textTransformations?.length || 0;
        if (transformCount > 3) {
          violations.push({
            severity: 'WARNING',
            ruleId: rule.name,
            violationType: 'EXCESSIVE_TEXT_TRANSFORMATIONS',
            description: `${transformCount} text transformations applied to same field`,
            location: `${path}.byteMatchStatement`,
            suggestion: 'Reduce to 3 or fewer transformations to improve performance',
          });
        }
      }

      if (statement.sqliMatchStatement) {
        const transformCount = statement.sqliMatchStatement.textTransformations?.length || 0;
        if (transformCount > 3) {
          violations.push({
            severity: 'WARNING',
            ruleId: rule.name,
            violationType: 'EXCESSIVE_TEXT_TRANSFORMATIONS',
            description: `${transformCount} text transformations applied to same field`,
            location: `${path}.sqliMatchStatement`,
            suggestion: 'Reduce to 3 or fewer transformations to improve performance',
          });
        }
      }

      if (statement.xssMatchStatement) {
        const transformCount = statement.xssMatchStatement.textTransformations?.length || 0;
        if (transformCount > 3) {
          violations.push({
            severity: 'WARNING',
            ruleId: rule.name,
            violationType: 'EXCESSIVE_TEXT_TRANSFORMATIONS',
            description: `${transformCount} text transformations applied to same field`,
            location: `${path}.xssMatchStatement`,
            suggestion: 'Reduce to 3 or fewer transformations to improve performance',
          });
        }
      }

      // Recursively check logical operators
      if (statement.andStatement) {
        statement.andStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.andStatement.statements[${i}]`);
        });
      }

      if (statement.orStatement) {
        statement.orStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.orStatement.statements[${i}]`);
        });
      }

      if (statement.notStatement) {
        checkStatement(statement.notStatement.statement, `${path}.notStatement`);
      }
    };

    checkStatement(rule.statement, 'statement');
    return violations;
  }

  /**
   * Check for overly broad regex patterns
   *
   * @param rule The rule to check
   * @returns Array of violations found
   */
  private checkBroadPatterns(rule: Rule): Violation[] {
    const violations: Violation[] = [];

    const checkStatement = (statement: Statement, path: string): void => {
      if (statement.byteMatchStatement) {
        const searchString = statement.byteMatchStatement.searchString;
        // Check for overly broad patterns
        if (searchString === '.*' || searchString === '.+' || searchString === '*') {
          violations.push({
            severity: 'WARNING',
            ruleId: rule.name,
            violationType: 'OVERLY_BROAD_PATTERN',
            description: `Overly broad pattern detected: "${searchString}"`,
            location: `${path}.byteMatchStatement`,
            suggestion: 'Make the pattern more specific to reduce false positives',
          });
        }
      }

      // Recursively check logical operators
      if (statement.andStatement) {
        statement.andStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.andStatement.statements[${i}]`);
        });
      }

      if (statement.orStatement) {
        statement.orStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.orStatement.statements[${i}]`);
        });
      }

      if (statement.notStatement) {
        checkStatement(statement.notStatement.statement, `${path}.notStatement`);
      }
    };

    checkStatement(rule.statement, 'statement');
    return violations;
  }

  /**
   * Check for unscoped NotStatement
   *
   * @param rule The rule to check
   * @returns Array of violations found
   */
  private checkUnscopedNotStatement(rule: Rule): Violation[] {
    const violations: Violation[] = [];

    const checkStatement = (statement: Statement, path: string): void => {
      if (statement.notStatement) {
        const nested = statement.notStatement.statement;
        // Check if the nested statement has specific field targeting
        const hasFieldTargeting =
          nested.byteMatchStatement ||
          nested.sqliMatchStatement ||
          nested.xssMatchStatement ||
          nested.sizeConstraintStatement;

        if (!hasFieldTargeting) {
          violations.push({
            severity: 'INFO',
            ruleId: rule.name,
            violationType: 'UNSCOPED_NOT_STATEMENT',
            description: 'NotStatement without specific field targeting',
            location: `${path}.notStatement`,
            suggestion: 'Consider adding specific field targeting to avoid unintended blocking',
          });
        }
      }

      // Recursively check logical operators
      if (statement.andStatement) {
        statement.andStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.andStatement.statements[${i}]`);
        });
      }

      if (statement.orStatement) {
        statement.orStatement.statements.forEach((nested, i) => {
          checkStatement(nested, `${path}.orStatement.statements[${i}]`);
        });
      }

      if (statement.notStatement) {
        checkStatement(statement.notStatement.statement, `${path}.notStatement`);
      }
    };

    checkStatement(rule.statement, 'statement');
    return violations;
  }

  /**
   * Check for COUNT action without visibility config
   *
   * @param rule The rule to check
   * @returns Array of violations found
   */
  private checkCountWithoutMonitoring(rule: Rule): Violation[] {
    const violations: Violation[] = [];

    if (rule.action.count) {
      const hasVisibilityConfig =
        rule.visibilityConfig && rule.visibilityConfig.cloudWatchMetricsEnabled;

      if (!hasVisibilityConfig) {
        violations.push({
          severity: 'WARNING',
          ruleId: rule.name,
          violationType: 'COUNT_WITHOUT_MONITORING',
          description: 'COUNT action used without CloudWatch metrics enabled',
          location: 'rule.action',
          suggestion:
            'Enable visibilityConfig with cloudWatchMetricsEnabled to monitor COUNT actions',
        });
      }
    }

    return violations;
  }

  /**
   * Check for inefficient rule ordering
   *
   * @param rules The rules to check
   * @returns Array of violations found
   */
  private checkRuleOrdering(rules: Rule[]): Violation[] {
    const violations: Violation[] = [];

    // Calculate WCU for each rule
    const rulesWithWCU = rules.map((rule) => ({
      rule,
      wcu: wcuCalculator.calculateRuleWCU(rule),
    }));

    // Check if high-WCU rules come before low-WCU rules
    for (let i = 0; i < rulesWithWCU.length - 1; i++) {
      const current = rulesWithWCU[i];
      const next = rulesWithWCU[i + 1];

      // If a high-WCU rule (>50) comes before a low-WCU rule (<10)
      if (current.wcu > 50 && next.wcu < 10) {
        violations.push({
          severity: 'INFO',
          ruleId: current.rule.name,
          violationType: 'INEFFICIENT_RULE_ORDER',
          description: `High-WCU rule (${current.wcu} WCU) at priority ${current.rule.priority} comes before low-WCU rule (${next.wcu} WCU) at priority ${next.rule.priority}`,
          location: 'rule ordering',
          suggestion:
            'Consider reordering rules to evaluate low-WCU rules first for better performance',
        });
      }
    }

    return violations;
  }
}

// Export a singleton instance
export const bestPracticeAnalyzer = new BestPracticeAnalyzer();
