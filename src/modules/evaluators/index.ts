/**
 * Statement Evaluators
 *
 * This module exports all statement evaluators and registers them
 * with the global registry.
 */

import { statementEvaluatorRegistry } from '../StatementEvaluatorRegistry';
import { ByteMatchStatementEvaluator } from './ByteMatchStatementEvaluator';
import { SqliMatchStatementEvaluator } from './SqliMatchStatementEvaluator';
import { XssMatchStatementEvaluator } from './XssMatchStatementEvaluator';
import { SizeConstraintStatementEvaluator } from './SizeConstraintStatementEvaluator';
import { AndStatementEvaluator } from './AndStatementEvaluator';
import { OrStatementEvaluator } from './OrStatementEvaluator';
import { NotStatementEvaluator } from './NotStatementEvaluator';

// Register all evaluators
export function registerEvaluators(): void {
  statementEvaluatorRegistry.register(new ByteMatchStatementEvaluator());
  statementEvaluatorRegistry.register(new SqliMatchStatementEvaluator());
  statementEvaluatorRegistry.register(new XssMatchStatementEvaluator());
  statementEvaluatorRegistry.register(new SizeConstraintStatementEvaluator());
  statementEvaluatorRegistry.register(new AndStatementEvaluator());
  statementEvaluatorRegistry.register(new OrStatementEvaluator());
  statementEvaluatorRegistry.register(new NotStatementEvaluator());
}

// Export evaluators for testing
export {
  ByteMatchStatementEvaluator,
  SqliMatchStatementEvaluator,
  XssMatchStatementEvaluator,
  SizeConstraintStatementEvaluator,
  AndStatementEvaluator,
  OrStatementEvaluator,
  NotStatementEvaluator,
};
