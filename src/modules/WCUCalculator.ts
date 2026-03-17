import type { Rule, Statement } from '../types';

/**
 * WCUBreakdown provides detailed information about WCU calculation
 */
export interface WCUBreakdown {
  totalWCU: number;
  components: WCUComponent[];
}

/**
 * WCUComponent represents a single component of WCU calculation
 */
export interface WCUComponent {
  statementType: string;
  wcu: number;
  explanation: string;
}

/**
 * WCUCalculator
 *
 * Calculates Web ACL Capacity Units (WCU) for WAF rules.
 * Based on AWS WAF pricing and capacity documentation.
 *
 * Requirements: 12.1, 12.4 - Rule capacity and performance metrics
 * Design: Property 36 - WCU Calculation Additivity
 *
 * WCU Calculation Rules (based on AWS documentation):
 * - Base rule: 1 WCU
 * - ByteMatchStatement: 2-10 WCU (depends on text transformations)
 * - SqliMatchStatement: 20 WCU
 * - XssMatchStatement: 40 WCU
 * - SizeConstraintStatement: 1 WCU
 * - GeoMatchStatement: 1 WCU
 * - IPSetReferenceStatement: 1 WCU (base) + size-dependent
 * - RegexPatternSetReferenceStatement: 3 WCU per pattern
 * - RateBasedStatement: 2 WCU + nested statement WCU
 * - ManagedRuleGroupStatement: Varies by rule group
 * - AndStatement: Sum of nested statements
 * - OrStatement: Sum of nested statements
 * - NotStatement: Nested statement WCU
 */
export class WCUCalculator {
  /**
   * Calculate the WCU cost for a single rule
   *
   * @param rule The rule to calculate WCU for
   * @returns The total WCU cost
   */
  calculateRuleWCU(rule: Rule): number {
    const breakdown = this.explainWCU(rule);
    return breakdown.totalWCU;
  }

  /**
   * Calculate the WCU cost for a statement
   *
   * @param statement The statement to calculate WCU for
   * @returns The WCU cost
   */
  calculateStatementWCU(statement: Statement): number {
    // ByteMatchStatement: 2-10 WCU depending on transformations
    if (statement.byteMatchStatement) {
      const transformCount = statement.byteMatchStatement.textTransformations?.length || 0;
      // Base 2 WCU + 1 WCU per transformation (up to 8 additional)
      return Math.min(2 + transformCount, 10);
    }

    // SqliMatchStatement: 20 WCU
    if (statement.sqliMatchStatement) {
      return 20;
    }

    // XssMatchStatement: 40 WCU
    if (statement.xssMatchStatement) {
      return 40;
    }

    // SizeConstraintStatement: 1 WCU
    if (statement.sizeConstraintStatement) {
      return 1;
    }

    // GeoMatchStatement: 1 WCU
    if (statement.geoMatchStatement) {
      return 1;
    }

    // IPSetReferenceStatement: 1 WCU (simplified - actual cost depends on IP set size)
    if (statement.ipSetReferenceStatement) {
      return 1;
    }

    // RegexPatternSetReferenceStatement: 3 WCU per pattern (simplified - assuming 1 pattern)
    if (statement.regexPatternSetReferenceStatement) {
      return 3;
    }

    // RegexMatchStatement: 3 WCU
    if (statement.regexMatchStatement) {
      return 3;
    }

    // RateBasedStatement: 2 WCU + nested statement WCU
    if (statement.rateBasedStatement) {
      const nestedWCU = statement.rateBasedStatement.scopeDownStatement
        ? this.calculateStatementWCU(statement.rateBasedStatement.scopeDownStatement)
        : 0;
      return 2 + nestedWCU;
    }

    // AndStatement: Sum of nested statements
    if (statement.andStatement) {
      return statement.andStatement.statements.reduce(
        (sum, nested) => sum + this.calculateStatementWCU(nested),
        0
      );
    }

    // OrStatement: Sum of nested statements
    if (statement.orStatement) {
      return statement.orStatement.statements.reduce(
        (sum, nested) => sum + this.calculateStatementWCU(nested),
        0
      );
    }

    // NotStatement: Nested statement WCU
    if (statement.notStatement) {
      return this.calculateStatementWCU(statement.notStatement.statement);
    }

    // ManagedRuleGroupStatement: Varies (using conservative estimate of 50 WCU)
    if (statement.managedRuleGroupStatement) {
      return 50;
    }

    // RuleGroupReferenceStatement: Varies (using conservative estimate of 50 WCU)
    if (statement.ruleGroupReferenceStatement) {
      return 50;
    }

    // LabelMatchStatement: 1 WCU
    if (statement.labelMatchStatement) {
      return 1;
    }

    // Unknown statement type: 1 WCU (conservative estimate)
    return 1;
  }

  /**
   * Get a detailed breakdown of WCU calculation for a rule
   *
   * @param rule The rule to explain
   * @returns Detailed WCU breakdown
   */
  explainWCU(rule: Rule): WCUBreakdown {
    const components: WCUComponent[] = [];

    // Base rule cost
    components.push({
      statementType: 'Base Rule',
      wcu: 1,
      explanation: 'Base cost for any rule',
    });

    // Statement cost
    const statementWCU = this.calculateStatementWCU(rule.statement);
    const statementType = this.getStatementTypeName(rule.statement);

    components.push({
      statementType,
      wcu: statementWCU,
      explanation: this.getStatementExplanation(rule.statement),
    });

    // Calculate total
    const totalWCU = components.reduce((sum, comp) => sum + comp.wcu, 0);

    return {
      totalWCU,
      components,
    };
  }

  /**
   * Calculate total WCU for a set of rules
   *
   * @param rules The rules to calculate total WCU for
   * @returns The total WCU cost
   */
  calculateTotalWCU(rules: Rule[]): number {
    return rules.reduce((sum, rule) => sum + this.calculateRuleWCU(rule), 0);
  }

  /**
   * Get a human-readable name for a statement type
   *
   * @param statement The statement to get the name for
   * @returns The statement type name
   */
  private getStatementTypeName(statement: Statement): string {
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
    return 'Unknown';
  }

  /**
   * Get an explanation for a statement's WCU cost
   *
   * @param statement The statement to explain
   * @returns The explanation
   */
  private getStatementExplanation(statement: Statement): string {
    if (statement.byteMatchStatement) {
      const transformCount = statement.byteMatchStatement.textTransformations?.length || 0;
      return `Base 2 WCU + ${transformCount} transformation(s) = ${Math.min(2 + transformCount, 10)} WCU`;
    }

    if (statement.sqliMatchStatement) {
      return 'SQL injection detection: 20 WCU';
    }

    if (statement.xssMatchStatement) {
      return 'XSS detection: 40 WCU';
    }

    if (statement.sizeConstraintStatement) {
      return 'Size constraint check: 1 WCU';
    }

    if (statement.geoMatchStatement) {
      return 'Geographic location match: 1 WCU';
    }

    if (statement.ipSetReferenceStatement) {
      return 'IP set reference: 1 WCU (base)';
    }

    if (statement.regexPatternSetReferenceStatement) {
      return 'Regex pattern set: 3 WCU per pattern';
    }

    if (statement.regexMatchStatement) {
      return 'Regex match: 3 WCU';
    }

    if (statement.rateBasedStatement) {
      const nestedWCU = statement.rateBasedStatement.scopeDownStatement
        ? this.calculateStatementWCU(statement.rateBasedStatement.scopeDownStatement)
        : 0;
      return `Rate-based: 2 WCU + ${nestedWCU} WCU (nested) = ${2 + nestedWCU} WCU`;
    }

    if (statement.andStatement) {
      const nestedWCUs = statement.andStatement.statements.map((s) =>
        this.calculateStatementWCU(s)
      );
      return `AND: Sum of ${nestedWCUs.length} nested statements = ${nestedWCUs.reduce((a, b) => a + b, 0)} WCU`;
    }

    if (statement.orStatement) {
      const nestedWCUs = statement.orStatement.statements.map((s) => this.calculateStatementWCU(s));
      return `OR: Sum of ${nestedWCUs.length} nested statements = ${nestedWCUs.reduce((a, b) => a + b, 0)} WCU`;
    }

    if (statement.notStatement) {
      const nestedWCU = this.calculateStatementWCU(statement.notStatement.statement);
      return `NOT: ${nestedWCU} WCU (nested statement)`;
    }

    if (statement.managedRuleGroupStatement) {
      return 'Managed rule group: ~50 WCU (varies by group)';
    }

    if (statement.ruleGroupReferenceStatement) {
      return 'Rule group reference: ~50 WCU (varies by group)';
    }

    if (statement.labelMatchStatement) {
      return 'Label match: 1 WCU';
    }

    return 'Unknown statement: 1 WCU (estimate)';
  }
}

// Export a singleton instance
export const wcuCalculator = new WCUCalculator();
