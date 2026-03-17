import { SqliMatchStatementEvaluator } from '../modules/evaluators/SqliMatchStatementEvaluator';
import type { Statement, TestPayload } from '../types';

describe('SqliMatchStatementEvaluator', () => {
  let evaluator: SqliMatchStatementEvaluator;

  beforeEach(() => {
    evaluator = new SqliMatchStatementEvaluator();
  });

  describe('type', () => {
    it('should have correct type', () => {
      expect(evaluator.type).toBe('SqliMatchStatement');
    });
  });

  describe('evaluate', () => {
    it('should detect "1=1" SQL injection pattern in query string', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'QUERY_STRING' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/search',
        queryParams: { q: '1=1' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('QUERY_STRING');
      expect(result.matchDetails).toContain('SQL injection pattern');
    });

    it('should detect "OR 1=1" SQL injection pattern', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/login',
        queryParams: {},
        headers: {},
        body: "username=admin' OR 1=1--",
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('BODY');
      expect(result.originalValue).toBe("username=admin' OR 1=1--");
    });

    it('should detect "UNION SELECT" SQL injection pattern', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/users?id=1 UNION SELECT password FROM users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('URI_PATH');
    });

    it('should detect "DROP TABLE" SQL injection pattern', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/delete',
        queryParams: {},
        headers: {},
        body: 'id=1; DROP TABLE users;',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('BODY');
    });

    it('should not match clean input', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'QUERY_STRING' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/search',
        queryParams: { q: 'hello world' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.matchDetails).toContain('No SQL injection patterns detected');
    });

    it('should apply text transformations before matching', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'LOWERCASE' },
          ],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'query=%55NION%20SELECT',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.transformedValue).toContain('union select');
    });

    it('should detect SQL injection in single header', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'X-Custom-Header' },
          },
          textTransformations: [],
          sensitivityLevel: 'HIGH',
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: { 'X-Custom-Header': "' OR '1'='1" },
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('SINGLE_HEADER[X-Custom-Header]');
    });

    it('should detect SQL injection in single query argument', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: {
            type: 'SINGLE_QUERY_ARG',
            singleQueryArgument: { name: 'id' },
          },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/user',
        queryParams: { id: '1 OR 1=1' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('SINGLE_QUERY_ARG[id]');
    });

    it('should use HIGH sensitivity level for stricter detection', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
          sensitivityLevel: 'HIGH',
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'SELECT * FROM users',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.matchDetails).toContain('SQL injection pattern');
    });

    it('should use LOW sensitivity level by default', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'normal text',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.matchDetails).toContain('sensitivity: LOW');
    });

    it('should handle missing sqliMatchStatement property', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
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
      expect(result.error).toContain('missing sqliMatchStatement property');
    });

    it('should handle missing header gracefully', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'Missing-Header' },
          },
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
      expect(result.error).toContain('not found in payload');
    });

    it('should detect common SQL functions', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'CONCAT(username, password)',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect time-based SQL injection patterns', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: "1' AND SLEEP(5)--",
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect information schema access', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'SELECT * FROM information_schema.tables',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should handle JSON body field', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: {
            type: 'JSON_BODY',
            jsonBody: { matchPattern: { all: {} }, matchScope: 'ALL' },
          },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '{"query": "1 OR 1=1"}',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('JSON_BODY');
    });
  });

  describe('explain', () => {
    it('should explain SqliMatchStatement for URI path', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('Detects SQL injection patterns');
      expect(explanation).toContain('URI path');
      expect(explanation).toContain('sensitivity: LOW');
    });

    it('should explain SqliMatchStatement with transformations', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'LOWERCASE' },
          ],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('after applying 2 text transformation(s)');
    });

    it('should explain SqliMatchStatement with HIGH sensitivity', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
        sqliMatchStatement: {
          fieldToMatch: { type: 'QUERY_STRING' },
          textTransformations: [],
          sensitivityLevel: 'HIGH',
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('sensitivity: HIGH');
    });

    it('should handle invalid statement', () => {
      const statement: Statement = {
        type: 'SqliMatchStatement',
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toBe('Invalid SqliMatchStatement');
    });
  });
});
