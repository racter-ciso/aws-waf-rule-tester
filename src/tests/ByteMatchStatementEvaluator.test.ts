import { ByteMatchStatementEvaluator } from '../modules/evaluators/ByteMatchStatementEvaluator';
import type { Statement, TestPayload } from '../types';

describe('ByteMatchStatementEvaluator', () => {
  let evaluator: ByteMatchStatementEvaluator;

  beforeEach(() => {
    evaluator = new ByteMatchStatementEvaluator();
  });

  describe('type property', () => {
    it('should have type ByteMatchStatement', () => {
      expect(evaluator.type).toBe('ByteMatchStatement');
    });
  });

  describe('evaluate - URI_PATH field', () => {
    it('should match URI path with CONTAINS constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('URI_PATH');
      expect(result.originalValue).toBe('/api/admin/users');
      expect(result.transformedValue).toBe('/api/admin/users');
    });

    it('should not match URI path with STARTS_WITH constraint when not at start', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'STARTS_WITH',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.fieldMatched).toBe('URI_PATH');
    });

    it('should match URI path with STARTS_WITH constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: '/api',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'STARTS_WITH',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should match URI path with ENDS_WITH constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'users',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'ENDS_WITH',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should match URI path with EXACTLY constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: '/api/admin',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'EXACTLY',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should not match URI path with EXACTLY constraint when not exact', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: '/api/admin',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'EXACTLY',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });

    it('should match URI path with CONTAINS_WORD constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
          positionalConstraint: 'CONTAINS_WORD',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });
  });

  describe('evaluate - with text transformations', () => {
    it('should apply URL_DECODE transformation before matching', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin users',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [{ priority: 0, type: 'URL_DECODE' }],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin%20users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.originalValue).toBe('/api/admin%20users');
      expect(result.transformedValue).toBe('/api/admin users');
    });

    it('should apply LOWERCASE transformation before matching', () => {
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

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.transformedValue).toBe('/api/admin/users');
    });

    it('should apply multiple transformations in order', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin users',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'LOWERCASE' },
          ],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/ADMIN%20USERS',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.transformedValue).toBe('/api/admin users');
    });
  });

  describe('evaluate - QUERY_STRING field', () => {
    it('should match query string with CONTAINS constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: { type: 'QUERY_STRING' },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: { role: 'admin', page: '1' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('QUERY_STRING');
      expect(result.originalValue).toContain('admin');
    });
  });

  describe('evaluate - METHOD field', () => {
    it('should match HTTP method with EXACTLY constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'POST',
          fieldToMatch: { type: 'METHOD' },
          textTransformations: [],
          positionalConstraint: 'EXACTLY',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('METHOD');
    });
  });

  describe('evaluate - BODY field', () => {
    it('should match request body with CONTAINS constraint', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'password',
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/login',
        queryParams: {},
        headers: {},
        body: '{"username":"admin","password":"secret"}',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('BODY');
    });
  });

  describe('evaluate - SINGLE_HEADER field', () => {
    it('should match specific header value', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'application/json',
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'Content-Type' },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: { 'Content-Type': 'application/json' },
        body: '',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('SINGLE_HEADER[Content-Type]');
    });

    it('should handle case-insensitive header lookup', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'application/json',
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'content-type' },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: { 'Content-Type': 'application/json' },
        body: '',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should return error when header not found', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'value',
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'X-Custom-Header' },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.error).toContain('not found');
    });
  });

  describe('evaluate - SINGLE_QUERY_ARG field', () => {
    it('should match specific query argument value', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: {
            type: 'SINGLE_QUERY_ARG',
            singleQueryArgument: { name: 'role' },
          },
          textTransformations: [],
          positionalConstraint: 'EXACTLY',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: { role: 'admin', page: '1' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('SINGLE_QUERY_ARG[role]');
    });

    it('should return error when query argument not found', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'value',
          fieldToMatch: {
            type: 'SINGLE_QUERY_ARG',
            singleQueryArgument: { name: 'missing' },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: { role: 'admin' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.error).toContain('not found');
    });
  });

  describe('evaluate - ALL_QUERY_ARGS field', () => {
    it('should match concatenated query argument values', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: { type: 'ALL_QUERY_ARGS' },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: { role: 'admin', page: '1' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('ALL_QUERY_ARGS');
    });
  });

  describe('evaluate - JSON_BODY field', () => {
    it('should extract and match JSON values', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: {
            type: 'JSON_BODY',
            jsonBody: {
              matchPattern: { all: {} },
              matchScope: 'VALUE',
            },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '{"username":"admin","role":"user"}',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('JSON_BODY');
    });

    it('should extract JSON values from specific paths', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: {
            type: 'JSON_BODY',
            jsonBody: {
              matchPattern: { includedPaths: ['/username'] },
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
        headers: {},
        body: '{"username":"admin","password":"secret"}',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should handle invalid JSON with EVALUATE_AS_STRING fallback', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'invalid',
          fieldToMatch: {
            type: 'JSON_BODY',
            jsonBody: {
              matchPattern: { all: {} },
              matchScope: 'VALUE',
              invalidFallbackBehavior: 'EVALUATE_AS_STRING',
            },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'invalid json',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('JSON_BODY');
    });

    it('should return error for invalid JSON without fallback', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'test',
          fieldToMatch: {
            type: 'JSON_BODY',
            jsonBody: {
              matchPattern: { all: {} },
              matchScope: 'VALUE',
              invalidFallbackBehavior: 'NO_MATCH',
            },
          },
          textTransformations: [],
          positionalConstraint: 'CONTAINS',
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'invalid json',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.error).toContain('Invalid JSON');
    });
  });

  describe('evaluate - error handling', () => {
    it('should return error when byteMatchStatement is missing', () => {
      const statement: Statement = {};

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.error).toContain('missing byteMatchStatement');
    });
  });

  describe('explain', () => {
    it('should provide human-readable explanation', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'admin',
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [{ priority: 0, type: 'LOWERCASE' }],
          positionalConstraint: 'CONTAINS',
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('URI path');
      expect(explanation).toContain('contains');
      expect(explanation).toContain('admin');
      expect(explanation).toContain('1 text transformation');
    });

    it('should handle statement without transformations', () => {
      const statement: Statement = {
        byteMatchStatement: {
          searchString: 'test',
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
          positionalConstraint: 'EXACTLY',
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('request body');
      expect(explanation).toContain('exactly');
      expect(explanation).not.toContain('transformation');
    });

    it('should return error message for invalid statement', () => {
      const statement: Statement = {};

      const explanation = evaluator.explain(statement);

      expect(explanation).toBe('Invalid ByteMatchStatement');
    });
  });
});
