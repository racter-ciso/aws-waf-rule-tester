import type { Statement, TestPayload, StatementType } from '../../types';
import type { StatementEvaluator, StatementMatchResult } from '../StatementEvaluatorRegistry';
import { statementEvaluatorRegistry } from '../StatementEvaluatorRegistry';

/**
 * NotStatementEvaluator
 *
 * Evaluates NotStatement - inverts the result of the nested statement.
 * Handles recursive evaluation of nested statements using the registry.
 *
 * Requirements: 9.9 - Support AndStatement, OrStatement, and NotStatement logical operators
 * Design: Property 27 - Logical Operator Evaluation Correctness
 */
export class NotStatementEvaluator implements StatementEvaluator {
  readonly type: StatementType = 'NotStatement';

  /**
   * Evaluate a NotStatement against a test payload
   * Inverts the result of the nested statement
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult {
    const notStatement = statement.notStatement;

    if (!notStatement) {
      return {
        matched: false,
        error: 'Invalid NotStatement: missing notStatement property',
      };
    }

    if (!notStatement.statement) {
      return {
        matched: false,
        error: 'Invalid NotStatement: no nested statement',
      };
    }

    // Evaluate the nested statement
    const nestedResult = this.evaluateNestedStatement(notStatement.statement, payload);

    // Invert the result
    const inverted = !nestedResult.matched;

    return {
      matched: inverted,
      matchDetails: inverted
        ? `Nested statement did NOT match (inverted to match)`
        : `Nested statement matched (inverted to NOT match)`,
    };
  }

  /**
   * Explain what this statement does
   *
   * @param statement The statement to explain
   * @returns Human-readable explanation
   */
  explain(statement: Statement): string {
    const notStatement = statement.notStatement;

    if (!notStatement || !notStatement.statement) {
      return 'Invalid NotStatement';
    }

    return 'Matches if the nested statement does NOT match (inverted logic)';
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
