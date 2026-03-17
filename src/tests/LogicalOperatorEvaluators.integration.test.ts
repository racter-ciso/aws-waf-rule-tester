import { registerEvaluators } from '../modules/evaluators';
import { statementEvaluatorRegistry } from '../modules/StatementEvaluatorRegistry';
import type { Statement, TestPayload } from '../types';

describe('Logical Operator Evaluators - Integration Tests', () => {
  beforeAll(() => {
    // Register all evaluators including logical operators
    registerEvaluators();
  });

  describe('Real-world WAF rule scenarios', () => {
    it('should block admin access from non-POST methods', () => {
      // Rule: Block if (URI contains "admin" AND method is NOT POST)
      const statement: Statement = {
        andStatement: {
          statements: [
            {
              byteMatchStatement: {
                searchString: 'admin',
                fieldToMatch: { type: 'URI_PATH' },
                textTransformations: [],
                positionalConstraint: 'CONTAINS',
              },
            },
            {
              notStatement: {
                statement: {
                  byteMatchStatement: {
                    searchString: 'POST',
                    fieldToMatch: { type: 'METHOD' },
                    textTransformations: [],
                    positionalConstraint: 'EXACTLY',
                  },
                },
              },
            },
          ],
        },
      };

      // Test with GET request to admin endpoint - should match (block)
      const getPayload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const evaluator = statementEvaluatorRegistry.getEvaluator('AndStatement');
      expect(evaluator).not.toBeNull();

      const getResult = evaluator!.evaluate(statement, getPayload);
      expect(getResult.matched).toBe(true); // Should block

      // Test with POST request to admin endpoint - should not match (allow)
      const postPayload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'POST',
      };

      const postResult = evaluator!.evaluate(statement, postPayload);
      expect(postResult.matched).toBe(false); // Should allow
    });

    it('should detect suspicious requests (SQLi OR XSS)', () => {
      // Rule: Block if (SQLi detected OR XSS detected)
      const statement: Statement = {
        orStatement: {
          statements: [
            {
              sqliMatchStatement: {
                fieldToMatch: { type: 'QUERY_STRING' },
                textTransformations: [],
              },
            },
            {
              xssMatchStatement: {
                fieldToMatch: { type: 'QUERY_STRING' },
                textTransformations: [],
              },
            },
          ],
        },
      };

      const evaluator = statementEvaluatorRegistry.getEvaluator('OrStatement');
      expect(evaluator).not.toBeNull();

      // Test with SQLi attempt
      const sqliPayload: TestPayload = {
        uri: '/api/users',
        queryParams: { id: "1' OR '1'='1" },
        headers: {},
        body: '',
        method: 'GET',
      };

      const sqliResult = evaluator!.evaluate(statement, sqliPayload);
      expect(sqliResult.matched).toBe(true); // Should block

      // Test with XSS attempt
      const xssPayload: TestPayload = {
        uri: '/api/search',
        queryParams: { q: '<script>alert("xss")</script>' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const xssResult = evaluator!.evaluate(statement, xssPayload);
      expect(xssResult.matched).toBe(true); // Should block

      // Test with clean request
      const cleanPayload: TestPayload = {
        uri: '/api/users',
        queryParams: { id: '123' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const cleanResult = evaluator!.evaluate(statement, cleanPayload);
      expect(cleanResult.matched).toBe(false); // Should allow
    });

    it('should allow authenticated API requests', () => {
      // Rule: Allow if (URI starts with "/api" AND has Authorization header AND NOT contains "admin")
      const statement: Statement = {
        andStatement: {
          statements: [
            {
              byteMatchStatement: {
                searchString: '/api',
                fieldToMatch: { type: 'URI_PATH' },
                textTransformations: [],
                positionalConstraint: 'STARTS_WITH',
              },
            },
            {
              byteMatchStatement: {
                searchString: 'Bearer',
                fieldToMatch: {
                  type: 'SINGLE_HEADER',
                  singleHeader: { name: 'Authorization' },
                },
                textTransformations: [],
                positionalConstraint: 'CONTAINS',
              },
            },
            {
              notStatement: {
                statement: {
                  byteMatchStatement: {
                    searchString: 'admin',
                    fieldToMatch: { type: 'URI_PATH' },
                    textTransformations: [],
                    positionalConstraint: 'CONTAINS',
                  },
                },
              },
            },
          ],
        },
      };

      const evaluator = statementEvaluatorRegistry.getEvaluator('AndStatement');
      expect(evaluator).not.toBeNull();

      // Test with authenticated request to regular API - should match
      const authenticatedPayload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: { Authorization: 'Bearer token123' },
        body: '',
        method: 'GET',
      };

      const authResult = evaluator!.evaluate(statement, authenticatedPayload);
      expect(authResult.matched).toBe(true); // Should allow

      // Test with authenticated request to admin endpoint - should not match
      const adminPayload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: { Authorization: 'Bearer token123' },
        body: '',
        method: 'GET',
      };

      const adminResult = evaluator!.evaluate(statement, adminPayload);
      expect(adminResult.matched).toBe(false); // Should not allow (admin requires different rule)

      // Test without authentication - should not match
      const unauthPayload: TestPayload = {
        uri: '/api/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const unauthResult = evaluator!.evaluate(statement, unauthPayload);
      expect(unauthResult.matched).toBe(false); // Should not allow
    });

    it('should handle complex nested logic for rate limiting bypass', () => {
      // Rule: Apply rate limiting if NOT (trusted IP OR has API key OR is health check)
      const statement: Statement = {
        notStatement: {
          statement: {
            orStatement: {
              statements: [
                {
                  byteMatchStatement: {
                    searchString: '10.0.0.',
                    fieldToMatch: { type: 'URI_PATH' }, // Simplified - would use IP in real scenario
                    textTransformations: [],
                    positionalConstraint: 'CONTAINS',
                  },
                },
                {
                  byteMatchStatement: {
                    searchString: 'secret',
                    fieldToMatch: {
                      type: 'SINGLE_HEADER',
                      singleHeader: { name: 'X-API-Key' },
                    },
                    textTransformations: [],
                    positionalConstraint: 'CONTAINS',
                  },
                },
                {
                  byteMatchStatement: {
                    searchString: '/health',
                    fieldToMatch: { type: 'URI_PATH' },
                    textTransformations: [],
                    positionalConstraint: 'EXACTLY',
                  },
                },
              ],
            },
          },
        },
      };

      const evaluator = statementEvaluatorRegistry.getEvaluator('NotStatement');
      expect(evaluator).not.toBeNull();

      // Test health check - should not apply rate limiting
      const healthPayload: TestPayload = {
        uri: '/health',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const healthResult = evaluator!.evaluate(statement, healthPayload);
      expect(healthResult.matched).toBe(false); // Should not rate limit

      // Test with API key - should not apply rate limiting
      const apiKeyPayload: TestPayload = {
        uri: '/api/data',
        queryParams: {},
        headers: { 'X-API-Key': 'secret123' },
        body: '',
        method: 'GET',
      };

      const apiKeyResult = evaluator!.evaluate(statement, apiKeyPayload);
      expect(apiKeyResult.matched).toBe(false); // Should not rate limit

      // Test regular request - should apply rate limiting
      const regularPayload: TestPayload = {
        uri: '/api/data',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const regularResult = evaluator!.evaluate(statement, regularPayload);
      expect(regularResult.matched).toBe(true); // Should rate limit
    });

    it('should validate complex content type and body size rules', () => {
      // Rule: Block if (method is POST AND (body size > 1000 OR content-type is NOT JSON))
      const statement: Statement = {
        andStatement: {
          statements: [
            {
              byteMatchStatement: {
                searchString: 'POST',
                fieldToMatch: { type: 'METHOD' },
                textTransformations: [],
                positionalConstraint: 'EXACTLY',
              },
            },
            {
              orStatement: {
                statements: [
                  {
                    sizeConstraintStatement: {
                      fieldToMatch: { type: 'BODY' },
                      comparisonOperator: 'GT',
                      size: 1000,
                      textTransformations: [],
                    },
                  },
                  {
                    notStatement: {
                      statement: {
                        byteMatchStatement: {
                          searchString: 'application/json',
                          fieldToMatch: {
                            type: 'SINGLE_HEADER',
                            singleHeader: { name: 'Content-Type' },
                          },
                          textTransformations: [],
                          positionalConstraint: 'CONTAINS',
                        },
                      },
                    },
                  },
                ],
              },
            },
          ],
        },
      };

      const evaluator = statementEvaluatorRegistry.getEvaluator('AndStatement');
      expect(evaluator).not.toBeNull();

      // Test POST with large body - should block
      const largeBodyPayload: TestPayload = {
        uri: '/api/data',
        queryParams: {},
        headers: { 'Content-Type': 'application/json' },
        body: 'x'.repeat(1500),
        method: 'POST',
      };

      const largeResult = evaluator!.evaluate(statement, largeBodyPayload);
      expect(largeResult.matched).toBe(true); // Should block

      // Test POST with wrong content type - should block
      const wrongTypePayload: TestPayload = {
        uri: '/api/data',
        queryParams: {},
        headers: { 'Content-Type': 'text/plain' },
        body: 'small body',
        method: 'POST',
      };

      const wrongTypeResult = evaluator!.evaluate(statement, wrongTypePayload);
      expect(wrongTypeResult.matched).toBe(true); // Should block

      // Test POST with correct content type and small body - should allow
      const validPayload: TestPayload = {
        uri: '/api/data',
        queryParams: {},
        headers: { 'Content-Type': 'application/json' },
        body: '{"data":"value"}',
        method: 'POST',
      };

      const validResult = evaluator!.evaluate(statement, validPayload);
      expect(validResult.matched).toBe(false); // Should allow

      // Test GET request - should allow (first AND condition fails)
      const getPayload: TestPayload = {
        uri: '/api/data',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const getResult = evaluator!.evaluate(statement, getPayload);
      expect(getResult.matched).toBe(false); // Should allow
    });
  });
});
