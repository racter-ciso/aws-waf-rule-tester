import type { Statement, TestPayload, StatementType } from '../../types';
import type { StatementEvaluator, StatementMatchResult } from '../StatementEvaluatorRegistry';
import { statementEvaluatorRegistry } from '../StatementEvaluatorRegistry';

/**
 * AndStatementEvaluator
 *
 * Evaluates AndStatement - all nested statements must match for the AND to match.
 * Handles recursive evaluation of nested statements using the registry.
 *
 * Requirements: 9.9 - Support AndStatement, OrStatement, and NotStatement logical operators
 * Design: Property 27 - Logical Operator Evaluation Correctness
 */
export class AndStatementEvaluator implements StatementEvaluator {
  readonly type: StatementType = 'AndStatement';

  /**
   * Evaluate an AndStatement against a test payload
   * All nested statements must match for the AND to match
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult {
    const andStatement = statement.andStatement;

    if (!andStatement) {
      return {
        matched: false,
        error: 'Invalid AndStatement: missing andStatement property',
      };
    }

    if (!andStatement.statements || andStatement.statements.length === 0) {
      return {
        matched: false,
        error: 'Invalid AndStatement: no nested statements',
      };
    }

    const nestedResults: StatementMatchResult[] = [];
    let allMatched = true;

    // Evaluate each nested statement
    for (const nestedStatement of andStatement.statements) {
      const result = this.evaluateNestedStatement(nestedStatement, payload);
      nestedResults.push(result);

      // If any statement doesn't match, the AND fails
      if (!result.matched) {
        allMatched = false;
      }
    }

    // Build match details
    const matchedCount = nestedResults.filter((r) => r.matched).length;
    const totalCount = nestedResults.length;

    return {
      matched: allMatched,
      matchDetails: allMatched
        ? `All ${totalCount} nested statements matched`
        : `Only ${matchedCount} of ${totalCount} nested statements matched (all required)`,
    };
  }

  /**
   * Explain what this statement does
   *
   * @param statement The statement to explain
   * @returns Human-readable explanation
   */
  explain(statement: Statement): string {
    const andStatement = statement.andStatement;

    if (!andStatement || !andStatement.statements) {
      return 'Invalid AndStatement';
    }

    const count = andStatement.statements.length;
    return `Matches if ALL of ${count} nested statement(s) match`;
  }

  /**
   * Evaluate a nested statement using the registry
   *
   * @param statement The nested statement to evaluate
   * @param payload The test payload
   * @returns The match result
   */
  private evaluateNestedStatement(
    statement: Statement,
    payload: TestPayload
  ): StatementMatchResult {
    // Determine the statement type
    const statementType = this.getStatementType(statement);

    if (!statementType) {
      return {
        matched: false,
        error: 'Unable to determine statement type',
      };
    }

    // Get the evaluator from the registry
    const evaluator = statementEvaluatorRegistry.getEvaluator(statementType);

    if (!evaluator) {
      return {
        matched: false,
        error: `No evaluator found for statement type: ${statementType}`,
      };
    }

    // Evaluate the nested statement
    return evaluator.evaluate(statement, payload);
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
