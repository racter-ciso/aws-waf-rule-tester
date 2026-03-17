import { statementEvaluatorRegistry } from '../modules/StatementEvaluatorRegistry';
import { registerEvaluators } from '../modules/evaluators';
import type { Statement, TestPayload } from '../types';

describe('ByteMatchStatementEvaluator Integration', () => {
  beforeAll(() => {
    // Register all evaluators
    registerEvaluators();
  });

  it('should be registered in the global registry', () => {
    const evaluator = statementEvaluatorRegistry.getEvaluator('ByteMatchStatement');

    expect(evaluator).not.toBeNull();
    expect(evaluator?.type).toBe('ByteMatchStatement');
  });

  it('should be listed in supported types', () => {
    const supportedTypes = statementEvaluatorRegistry.getSupportedTypes();

    expect(supportedTypes).toContain('ByteMatchStatement');
  });

  it('should evaluate statements through the registry', () => {
    const evaluator = statementEvaluatorRegistry.getEvaluator('ByteMatchStatement');

    expect(evaluator).not.toBeNull();

    const statement: Statement = {
      byteMatchStatement: {
        searchString: 'admin',
        fieldToMatch: { type: 'URI_PATH' },
        textTransformations: [{ priority: 0, type: 'LOWERCASE' }],
        positionalConstraint: 'CONTAINS',
      },
    };

    const payload: TestPayload = {
      uri: '/api/ADMIN/users',
      queryParams: {},
      headers: {},
      body: '',
      method: 'GET',
    };

    const result = evaluator!.evaluate(statement, payload);

    expect(result.matched).toBe(true);
    expect(result.fieldMatched).toBe('URI_PATH');
    expect(result.transformedValue).toBe('/api/admin/users');
  });

  it('should handle complex field extraction scenarios', () => {
    const evaluator = statementEvaluatorRegistry.getEvaluator('ByteMatchStatement');

    expect(evaluator).not.toBeNull();

    // Test with JSON body extraction
    const statement: Statement = {
      byteMatchStatement: {
        searchString: 'admin@example.com',
        fieldToMatch: {
          type: 'JSON_BODY',
          jsonBody: {
            matchPattern: { includedPaths: ['/user/email'] },
            matchScope: 'VALUE',
          },
        },
        textTransformations: [],
        positionalConstraint: 'EXACTLY',
      },
    };

    const payload: TestPayload = {
      uri: '/api/users',
      queryParams: {},
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: {
          email: 'admin@example.com',
          role: 'administrator',
        },
      }),
      method: 'POST',
    };

    const result = evaluator!.evaluate(statement, payload);

    expect(result.matched).toBe(true);
    expect(result.fieldMatched).toBe('JSON_BODY');
  });

  it('should validate requirement 9.1 - ByteMatchStatement evaluation', () => {
    const evaluator = statementEvaluatorRegistry.getEvaluator('ByteMatchStatement');

    expect(evaluator).not.toBeNull();

    // Test all positional constraints
    const constraints: Array<{
      constraint: 'EXACTLY' | 'STARTS_WITH' | 'ENDS_WITH' | 'CONTAINS' | 'CONTAINS_WORD';
      searchString: string;
      testValue: string;
      shouldMatch: boolean;
    }> = [
      { constraint: 'EXACTLY', searchString: '/admin', testValue: '/admin', shouldMatch: true },
      {
        constraint: 'EXACTLY',
        searchString: '/admin',
        testValue: '/admin/users',
        shouldMatch: false,
      },
      {
        constraint: 'STARTS_WITH',
        searchString: '/api',
        testValue: '/api/users',
        shouldMatch: true,
      },
      { constraint: 'STARTS_WITH', searchString: '/api', testValue: '/v1/api', shouldMatch: false },
      {
        constraint: 'ENDS_WITH',
        searchString: 'users',
        testValue: '/api/users',
        shouldMatch: true,
      },
      {
        constraint: 'ENDS_WITH',
        searchString: 'users',
        testValue: '/api/users/1',
        shouldMatch: false,
      },
      {
        constraint: 'CONTAINS',
        searchString: 'admin',
        testValue: '/api/admin/users',
        shouldMatch: true,
      },
      {
        constraint: 'CONTAINS',
        searchString: 'admin',
        testValue: '/api/users',
        shouldMatch: false,
      },
      {
        constraint: 'CONTAINS_WORD',
        searchString: 'admin',
        testValue: '/api/admin/users',
        shouldMatch: true,
      },
    ];

    for (const test of constraints) {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: test.searchString,
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: test.constraint,
        },
      };

      const payload: TestPayload = {
        uri: test.testValue,
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator!.evaluate(statement, payload);

      expect(result.matched).toBe(test.shouldMatch);
    }
  });

  it('should apply text transformations correctly per requirement 9.1', () => {
    const evaluator = statementEvaluatorRegistry.getEvaluator('ByteMatchStatement');

    expect(evaluator).not.toBeNull();

    // Test with multiple transformations
    const statement: Statement = {
      byteMatchStatement: {
        searchString: 'select * from users',
        fieldToMatch: { type: 'BODY' },
        textTransformations: [
          { priority: 0, type: 'URL_DECODE' },
          { priority: 1, type: 'LOWERCASE' },
          { priority: 2, type: 'COMPRESS_WHITE_SPACE' },
        ],
        positionalConstraint: 'CONTAINS',
      },
    };

    const payload: TestPayload = {
      uri: '/api/search',
      queryParams: {},
      headers: {},
      body: 'query=SELECT%20%20%20*%20%20FROM%20%20USERS',
      method: 'POST',
    };

    const result = evaluator!.evaluate(statement, payload);

    expect(result.matched).toBe(true);
    expect(result.transformedValue).toContain('select * from users');
  });
});
