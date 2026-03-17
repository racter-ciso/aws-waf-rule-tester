import { AndStatementEvaluator } from '../modules/evaluators/AndStatementEvaluator';
import { OrStatementEvaluator } from '../modules/evaluators/OrStatementEvaluator';
import { NotStatementEvaluator } from '../modules/evaluators/NotStatementEvaluator';
import { ByteMatchStatementEvaluator } from '../modules/evaluators/ByteMatchStatementEvaluator';
import { SqliMatchStatementEvaluator } from '../modules/evaluators/SqliMatchStatementEvaluator';
import { statementEvaluatorRegistry } from '../modules/StatementEvaluatorRegistry';
import type { Statement, TestPayload } from '../types';

describe('Logical Operator Evaluators', () => {
  // Register evaluators before tests
  beforeAll(() => {
    statementEvaluatorRegistry.register(new ByteMatchStatementEvaluator());
    statementEvaluatorRegistry.register(new SqliMatchStatementEvaluator());
    statementEvaluatorRegistry.register(new AndStatementEvaluator());
    statementEvaluatorRegistry.register(new OrStatementEvaluator());
    statementEvaluatorRegistry.register(new NotStatementEvaluator());
  });

  describe('AndStatementEvaluator', () => {
    let evaluator: AndStatementEvaluator;

    beforeEach(() => {
      evaluator = new AndStatementEvaluator();
    });

    describe('type property', () => {
      it('should have type AndStatement', () => {
        expect(evaluator.type).toBe('AndStatement');
      });
    });

    describe('evaluate - all statements match', () => {
      it('should match when all nested statements match', () => {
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
                byteMatchStatement: {
                  searchString: 'POST',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('All 2 nested statements matched');
      });

      it('should match when all three nested statements match', () => {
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
                byteMatchStatement: {
                  searchString: 'POST',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
              {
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
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: { 'Content-Type': 'application/json' },
          body: '',
          method: 'POST',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('All 3 nested statements matched');
      });
    });

    describe('evaluate - some statements do not match', () => {
      it('should not match when one nested statement does not match', () => {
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
                byteMatchStatement: {
                  searchString: 'GET',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST', // Does not match GET
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(false);
        expect(result.matchDetails).toContain('Only 1 of 2 nested statements matched');
        expect(result.matchDetails).toContain('all required');
      });

      it('should not match when all nested statements do not match', () => {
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
                byteMatchStatement: {
                  searchString: 'GET',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/users', // Does not contain 'admin'
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST', // Does not match GET
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(false);
        expect(result.matchDetails).toContain('Only 0 of 2 nested statements matched');
      });
    });

    describe('evaluate - nested logical operators', () => {
      it('should handle nested AndStatement', () => {
        const statement: Statement = {
          andStatement: {
            statements: [
              {
                byteMatchStatement: {
                  searchString: 'api',
                  fieldToMatch: { type: 'URI_PATH' },
                  textTransformations: [],
                  positionalConstraint: 'CONTAINS',
                },
              },
              {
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
                      byteMatchStatement: {
                        searchString: 'POST',
                        fieldToMatch: { type: 'METHOD' },
                        textTransformations: [],
                        positionalConstraint: 'EXACTLY',
                      },
                    },
                  ],
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
      });
    });

    describe('evaluate - error handling', () => {
      it('should return error when andStatement is missing', () => {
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
        expect(result.error).toContain('missing andStatement');
      });

      it('should return error when no nested statements', () => {
        const statement: Statement = {
          andStatement: {
            statements: [],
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
        expect(result.error).toContain('no nested statements');
      });
    });

    describe('explain', () => {
      it('should provide human-readable explanation', () => {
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
                byteMatchStatement: {
                  searchString: 'POST',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const explanation = evaluator.explain(statement);

        expect(explanation).toContain('ALL');
        expect(explanation).toContain('2 nested statement');
      });
    });
  });

  describe('OrStatementEvaluator', () => {
    let evaluator: OrStatementEvaluator;

    beforeEach(() => {
      evaluator = new OrStatementEvaluator();
    });

    describe('type property', () => {
      it('should have type OrStatement', () => {
        expect(evaluator.type).toBe('OrStatement');
      });
    });

    describe('evaluate - at least one statement matches', () => {
      it('should match when one nested statement matches', () => {
        const statement: Statement = {
          orStatement: {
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
                byteMatchStatement: {
                  searchString: 'GET',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST', // Does not match GET, but URI matches
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('1 of 2 nested statement(s) matched');
        expect(result.matchDetails).toContain('at least one required');
      });

      it('should match when all nested statements match', () => {
        const statement: Statement = {
          orStatement: {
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
                byteMatchStatement: {
                  searchString: 'POST',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('2 of 2 nested statement(s) matched');
      });

      it('should match when multiple statements match', () => {
        const statement: Statement = {
          orStatement: {
            statements: [
              {
                byteMatchStatement: {
                  searchString: 'api',
                  fieldToMatch: { type: 'URI_PATH' },
                  textTransformations: [],
                  positionalConstraint: 'CONTAINS',
                },
              },
              {
                byteMatchStatement: {
                  searchString: 'admin',
                  fieldToMatch: { type: 'URI_PATH' },
                  textTransformations: [],
                  positionalConstraint: 'CONTAINS',
                },
              },
              {
                byteMatchStatement: {
                  searchString: 'GET',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('2 of 3 nested statement(s) matched');
      });
    });

    describe('evaluate - no statements match', () => {
      it('should not match when no nested statements match', () => {
        const statement: Statement = {
          orStatement: {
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
                byteMatchStatement: {
                  searchString: 'GET',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/users', // Does not contain 'admin'
          queryParams: {},
          headers: {},
          body: '',
          method: 'POST', // Does not match GET
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(false);
        expect(result.matchDetails).toContain('None of 2 nested statements matched');
        expect(result.matchDetails).toContain('at least one required');
      });
    });

    describe('evaluate - nested logical operators', () => {
      it('should handle nested OrStatement', () => {
        const statement: Statement = {
          orStatement: {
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
                orStatement: {
                  statements: [
                    {
                      byteMatchStatement: {
                        searchString: 'GET',
                        fieldToMatch: { type: 'METHOD' },
                        textTransformations: [],
                        positionalConstraint: 'EXACTLY',
                      },
                    },
                    {
                      byteMatchStatement: {
                        searchString: 'DELETE',
                        fieldToMatch: { type: 'METHOD' },
                        textTransformations: [],
                        positionalConstraint: 'EXACTLY',
                      },
                    },
                  ],
                },
              },
            ],
          },
        };

        const payload: TestPayload = {
          uri: '/api/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'DELETE',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
      });
    });

    describe('evaluate - error handling', () => {
      it('should return error when orStatement is missing', () => {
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
        expect(result.error).toContain('missing orStatement');
      });

      it('should return error when no nested statements', () => {
        const statement: Statement = {
          orStatement: {
            statements: [],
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
        expect(result.error).toContain('no nested statements');
      });
    });

    describe('explain', () => {
      it('should provide human-readable explanation', () => {
        const statement: Statement = {
          orStatement: {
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
                byteMatchStatement: {
                  searchString: 'GET',
                  fieldToMatch: { type: 'METHOD' },
                  textTransformations: [],
                  positionalConstraint: 'EXACTLY',
                },
              },
            ],
          },
        };

        const explanation = evaluator.explain(statement);

        expect(explanation).toContain('ANY');
        expect(explanation).toContain('2 nested statement');
      });
    });
  });

  describe('NotStatementEvaluator', () => {
    let evaluator: NotStatementEvaluator;

    beforeEach(() => {
      evaluator = new NotStatementEvaluator();
    });

    describe('type property', () => {
      it('should have type NotStatement', () => {
        expect(evaluator.type).toBe('NotStatement');
      });
    });

    describe('evaluate - invert match result', () => {
      it('should match when nested statement does not match', () => {
        const statement: Statement = {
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
        };

        const payload: TestPayload = {
          uri: '/api/users', // Does not contain 'admin'
          queryParams: {},
          headers: {},
          body: '',
          method: 'GET',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('did NOT match');
        expect(result.matchDetails).toContain('inverted to match');
      });

      it('should not match when nested statement matches', () => {
        const statement: Statement = {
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
        };

        const payload: TestPayload = {
          uri: '/api/admin/users', // Contains 'admin'
          queryParams: {},
          headers: {},
          body: '',
          method: 'GET',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(false);
        expect(result.matchDetails).toContain('matched');
        expect(result.matchDetails).toContain('inverted to NOT match');
      });
    });

    describe('evaluate - nested logical operators', () => {
      it('should handle nested AndStatement', () => {
        const statement: Statement = {
          notStatement: {
            statement: {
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
                    byteMatchStatement: {
                      searchString: 'POST',
                      fieldToMatch: { type: 'METHOD' },
                      textTransformations: [],
                      positionalConstraint: 'EXACTLY',
                    },
                  },
                ],
              },
            },
          },
        };

        const payload: TestPayload = {
          uri: '/api/admin/users',
          queryParams: {},
          headers: {},
          body: '',
          method: 'GET', // Method doesn't match, so AND fails, NOT inverts to true
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true);
      });

      it('should handle nested OrStatement', () => {
        const statement: Statement = {
          notStatement: {
            statement: {
              orStatement: {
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
                    byteMatchStatement: {
                      searchString: 'superuser',
                      fieldToMatch: { type: 'URI_PATH' },
                      textTransformations: [],
                      positionalConstraint: 'CONTAINS',
                    },
                  },
                ],
              },
            },
          },
        };

        const payload: TestPayload = {
          uri: '/api/users', // Neither admin nor superuser
          queryParams: {},
          headers: {},
          body: '',
          method: 'GET',
        };

        const result = evaluator.evaluate(statement, payload);

        expect(result.matched).toBe(true); // OR fails, NOT inverts to true
      });

      it('should handle nested NotStatement (double negation)', () => {
        const statement: Statement = {
          notStatement: {
            statement: {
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

        // ByteMatch matches -> first NOT inverts to false -> second NOT inverts to true
        expect(result.matched).toBe(true);
      });
    });

    describe('evaluate - error handling', () => {
      it('should return error when notStatement is missing', () => {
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
        expect(result.error).toContain('missing notStatement');
      });

      it('should handle error when nested statement type cannot be determined', () => {
        const statement: Statement = {
          notStatement: {
            statement: {} as Statement,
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

        // When nested statement evaluation fails (returns matched: false with error),
        // NOT inverts it to matched: true
        expect(result.matched).toBe(true);
        expect(result.matchDetails).toContain('did NOT match');
      });
    });

    describe('explain', () => {
      it('should provide human-readable explanation', () => {
        const statement: Statement = {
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
        };

        const explanation = evaluator.explain(statement);

        expect(explanation).toContain('NOT match');
        expect(explanation).toContain('inverted');
      });
    });
  });

  describe('Complex nested logical operators', () => {
    it('should handle AND containing OR statements', () => {
      const statement: Statement = {
        andStatement: {
          statements: [
            {
              orStatement: {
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
                    byteMatchStatement: {
                      searchString: 'superuser',
                      fieldToMatch: { type: 'URI_PATH' },
                      textTransformations: [],
                      positionalConstraint: 'CONTAINS',
                    },
                  },
                ],
              },
            },
            {
              byteMatchStatement: {
                searchString: 'POST',
                fieldToMatch: { type: 'METHOD' },
                textTransformations: [],
                positionalConstraint: 'EXACTLY',
              },
            },
          ],
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: {},
        headers: {},
        body: '',
        method: 'POST',
      };

      const evaluator = new AndStatementEvaluator();
      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should handle OR containing AND statements', () => {
      const statement: Statement = {
        orStatement: {
          statements: [
            {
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
                    byteMatchStatement: {
                      searchString: 'POST',
                      fieldToMatch: { type: 'METHOD' },
                      textTransformations: [],
                      positionalConstraint: 'EXACTLY',
                    },
                  },
                ],
              },
            },
            {
              byteMatchStatement: {
                searchString: 'public',
                fieldToMatch: { type: 'URI_PATH' },
                textTransformations: [],
                positionalConstraint: 'CONTAINS',
              },
            },
          ],
        },
      };

      const payload: TestPayload = {
        uri: '/api/public/data',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const evaluator = new OrStatementEvaluator();
      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true); // Second OR branch matches
    });

    it('should handle NOT containing AND statement', () => {
      const statement: Statement = {
        notStatement: {
          statement: {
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
                  sqliMatchStatement: {
                    fieldToMatch: { type: 'QUERY_STRING' },
                    textTransformations: [],
                  },
                },
              ],
            },
          },
        },
      };

      const payload: TestPayload = {
        uri: '/api/admin/users',
        queryParams: { id: '123' }, // No SQL injection
        headers: {},
        body: '',
        method: 'GET',
      };

      const evaluator = new NotStatementEvaluator();
      const result = evaluator.evaluate(statement, payload);

      // URI matches but no SQLi, so AND fails, NOT inverts to true
      expect(result.matched).toBe(true);
    });
  });
});
