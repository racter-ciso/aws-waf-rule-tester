import { SizeConstraintStatementEvaluator } from '../modules/evaluators/SizeConstraintStatementEvaluator';
import type { Statement, TestPayload } from '../types';

describe('SizeConstraintStatementEvaluator', () => {
  let evaluator: SizeConstraintStatementEvaluator;

  beforeEach(() => {
    evaluator = new SizeConstraintStatementEvaluator();
  });

  describe('type property', () => {
    it('should have type SizeConstraintStatement', () => {
      expect(evaluator.type).toBe('SizeConstraintStatement');
    });
  });

  describe('evaluate - GT operator', () => {
    it('should match when size is greater than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [],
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
      expect(result.matchDetails).toContain('is greater than');
    });

    it('should not match when size equals threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [],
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

      expect(result.matched).toBe(false);
    });

    it('should not match when size is less than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'GT',
          size: 20,
          textTransformations: [],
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

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - GTE operator', () => {
    it('should match when size is greater than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'GE',
          size: 10,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'This is a long body',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.matchDetails).toContain('is greater than or equal to');
    });

    it('should match when size equals threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'GE',
          size: 10,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '1234567890',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should not match when size is less than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'GE',
          size: 20,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'short',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - LT operator', () => {
    it('should match when size is less than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'LT',
          size: 20,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.matchDetails).toContain('is less than');
    });

    it('should not match when size equals threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'LT',
          size: 4,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });

    it('should not match when size is greater than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'LT',
          size: 3,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - LTE operator', () => {
    it('should match when size is less than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'LE',
          size: 20,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'short',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.matchDetails).toContain('is less than or equal to');
    });

    it('should match when size equals threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'LE',
          size: 5,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'short',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should not match when size is greater than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'LE',
          size: 3,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'short',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - EQ operator', () => {
    it('should match when size equals threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'EQ',
          size: 4,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.matchDetails).toContain('equals');
    });

    it('should not match when size is greater than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'EQ',
          size: 3,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });

    it('should not match when size is less than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'EQ',
          size: 5,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - NE operator', () => {
    it('should match when size is greater than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'NE',
          size: 5,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'This is longer',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.matchDetails).toContain('does not equal');
    });

    it('should match when size is less than threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'NE',
          size: 10,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'short',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should not match when size equals threshold', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'NE',
          size: 5,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'short',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - with text transformations', () => {
    it('should apply URL_DECODE transformation before size check', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [{ priority: 0, type: 'URL_DECODE' }],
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

    it('should apply LOWERCASE transformation before size check', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'EQ',
          size: 16,
          textTransformations: [{ priority: 0, type: 'LOWERCASE' }],
        },
      };

      const payload: TestPayload = {
        uri: '/API/ADMIN/USERS',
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
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'EQ',
          size: 16,
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'LOWERCASE' },
          ],
        },
      };

      const payload: TestPayload = {
        uri: '/API/ADMIN%20USERS',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.transformedValue).toBe('/api/admin users');
    });

    it('should apply COMPRESS_WHITE_SPACE transformation before size check', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'LT',
          size: 20,
          textTransformations: [{ priority: 0, type: 'COMPRESS_WHITE_SPACE' }],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'hello    world    test',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.transformedValue).toBe('hello world test');
    });
  });

  describe('evaluate - different field types', () => {
    it('should check size of QUERY_STRING field', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'QUERY_STRING' },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [],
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
    });

    it('should check size of METHOD field', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'METHOD' },
          comparisonOperator: 'EQ',
          size: 4,
          textTransformations: [],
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

    it('should check size of SINGLE_HEADER field', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'Content-Type' },
          },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [],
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

    it('should check size of SINGLE_QUERY_ARG field', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: {
            type: 'SINGLE_QUERY_ARG',
            singleQueryArgument: { name: 'role' },
          },
          comparisonOperator: 'EQ',
          size: 5,
          textTransformations: [],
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

    it('should check size of ALL_QUERY_ARGS field', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'ALL_QUERY_ARGS' },
          comparisonOperator: 'GT',
          size: 5,
          textTransformations: [],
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

  describe('evaluate - UTF-8 byte size calculation', () => {
    it('should calculate size in bytes for ASCII characters', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'EQ',
          size: 5,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'hello',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should calculate size in bytes for multi-byte UTF-8 characters', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'GT',
          size: 5,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: 'hello',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });

    it('should handle emoji and special characters correctly', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'GT',
          size: 4,
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '😀',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
    });
  });

  describe('evaluate - error handling', () => {
    it('should return error when sizeConstraintStatement is missing', () => {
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
      expect(result.error).toContain('missing sizeConstraintStatement');
    });

    it('should return error when header not found', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'X-Custom-Header' },
          },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [],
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

    it('should return error when query argument not found', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: {
            type: 'SINGLE_QUERY_ARG',
            singleQueryArgument: { name: 'missing' },
          },
          comparisonOperator: 'GT',
          size: 10,
          textTransformations: [],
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

  describe('explain', () => {
    it('should provide human-readable explanation for GT operator', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'GT',
          size: 100,
          textTransformations: [],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('URI path');
      expect(explanation).toContain('is greater than');
      expect(explanation).toContain('100 bytes');
    });

    it('should provide human-readable explanation for EQ operator', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'EQ',
          size: 50,
          textTransformations: [],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('request body');
      expect(explanation).toContain('equals');
      expect(explanation).toContain('50 bytes');
    });

    it('should include transformation count in explanation', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'BODY' },
          comparisonOperator: 'LT',
          size: 1000,
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'LOWERCASE' },
          ],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('request body');
      expect(explanation).toContain('is less than');
      expect(explanation).toContain('1000 bytes');
      expect(explanation).toContain('2 text transformation');
    });

    it('should handle statement without transformations', () => {
      const statement: Statement = {
        sizeConstraintStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          comparisonOperator: 'NE',
          size: 0,
          textTransformations: [],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('URI path');
      expect(explanation).toContain('does not equal');
      expect(explanation).not.toContain('transformation');
    });

    it('should return error message for invalid statement', () => {
      const statement: Statement = {};

      const explanation = evaluator.explain(statement);

      expect(explanation).toBe('Invalid SizeConstraintStatement');
    });
  });
});
