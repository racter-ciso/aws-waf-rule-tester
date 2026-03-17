import { StatementEvaluatorRegistry } from '../modules/StatementEvaluatorRegistry';
import type {
  StatementEvaluator,
  StatementMatchResult,
} from '../modules/StatementEvaluatorRegistry';
import type { Statement, StatementType, TestPayload } from '../types';

describe('StatementEvaluatorRegistry', () => {
  let registry: StatementEvaluatorRegistry;

  beforeEach(() => {
    registry = new StatementEvaluatorRegistry();
  });

  describe('register', () => {
    it('should register a statement evaluator', () => {
      const mockEvaluator: StatementEvaluator = {
        type: 'ByteMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      registry.register(mockEvaluator);

      expect(registry.getEvaluator('ByteMatchStatement')).toBe(mockEvaluator);
    });

    it('should allow registering multiple evaluators', () => {
      const byteMatchEvaluator: StatementEvaluator = {
        type: 'ByteMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      const sqliEvaluator: StatementEvaluator = {
        type: 'SqliMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      registry.register(byteMatchEvaluator);
      registry.register(sqliEvaluator);

      expect(registry.getEvaluator('ByteMatchStatement')).toBe(byteMatchEvaluator);
      expect(registry.getEvaluator('SqliMatchStatement')).toBe(sqliEvaluator);
    });

    it('should overwrite existing evaluator when registering same type', () => {
      const firstEvaluator: StatementEvaluator = {
        type: 'ByteMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(() => 'first'),
      };

      const secondEvaluator: StatementEvaluator = {
        type: 'ByteMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(() => 'second'),
      };

      registry.register(firstEvaluator);
      registry.register(secondEvaluator);

      expect(registry.getEvaluator('ByteMatchStatement')).toBe(secondEvaluator);
    });
  });

  describe('getEvaluator', () => {
    it('should return null for unsupported statement type', () => {
      // Requirement 9.10: Handle unsupported statement types gracefully
      const evaluator = registry.getEvaluator('XssMatchStatement');
      expect(evaluator).toBeNull();
    });

    it('should return the correct evaluator for registered type', () => {
      const mockEvaluator: StatementEvaluator = {
        type: 'SizeConstraintStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      registry.register(mockEvaluator);

      expect(registry.getEvaluator('SizeConstraintStatement')).toBe(mockEvaluator);
    });
  });

  describe('getSupportedTypes', () => {
    it('should return empty array when no evaluators registered', () => {
      expect(registry.getSupportedTypes()).toEqual([]);
    });

    it('should return all registered statement types', () => {
      const evaluators: StatementEvaluator[] = [
        {
          type: 'ByteMatchStatement',
          evaluate: jest.fn(),
          explain: jest.fn(),
        },
        {
          type: 'SqliMatchStatement',
          evaluate: jest.fn(),
          explain: jest.fn(),
        },
        {
          type: 'XssMatchStatement',
          evaluate: jest.fn(),
          explain: jest.fn(),
        },
      ];

      evaluators.forEach((e) => registry.register(e));

      const supportedTypes = registry.getSupportedTypes();
      expect(supportedTypes).toHaveLength(3);
      expect(supportedTypes).toContain('ByteMatchStatement');
      expect(supportedTypes).toContain('SqliMatchStatement');
      expect(supportedTypes).toContain('XssMatchStatement');
    });

    it('should not include duplicates when same type registered multiple times', () => {
      const firstEvaluator: StatementEvaluator = {
        type: 'ByteMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      const secondEvaluator: StatementEvaluator = {
        type: 'ByteMatchStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      registry.register(firstEvaluator);
      registry.register(secondEvaluator);

      const supportedTypes = registry.getSupportedTypes();
      expect(supportedTypes).toEqual(['ByteMatchStatement']);
    });
  });

  describe('isSupported', () => {
    it('should return false for unsupported statement type', () => {
      // Requirement 9.10: Handle unsupported statement types gracefully
      expect(registry.isSupported('GeoMatchStatement')).toBe(false);
    });

    it('should return true for supported statement type', () => {
      const mockEvaluator: StatementEvaluator = {
        type: 'IPSetReferenceStatement',
        evaluate: jest.fn(),
        explain: jest.fn(),
      };

      registry.register(mockEvaluator);

      expect(registry.isSupported('IPSetReferenceStatement')).toBe(true);
    });
  });

  describe('plugin architecture', () => {
    it('should allow custom evaluator implementation', () => {
      // Create a custom evaluator
      class CustomByteMatchEvaluator implements StatementEvaluator {
        readonly type: StatementType = 'ByteMatchStatement';

        evaluate(_statement: Statement, payload: TestPayload): StatementMatchResult {
          return {
            matched: true,
            fieldMatched: 'uri',
            originalValue: payload.uri,
            transformedValue: payload.uri,
            matchDetails: 'Custom evaluation logic',
          };
        }

        explain(_statement: Statement) {
          return 'Custom byte match evaluator';
        }
      }

      const customEvaluator = new CustomByteMatchEvaluator();
      registry.register(customEvaluator);

      const evaluator = registry.getEvaluator('ByteMatchStatement');
      expect(evaluator).toBe(customEvaluator);

      const testPayload: TestPayload = {
        uri: '/test',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator!.evaluate({}, testPayload);
      expect(result.matched).toBe(true);
      expect(result.matchDetails).toBe('Custom evaluation logic');
    });

    it('should support multiple independent evaluators', () => {
      const evaluators = [
        {
          type: 'ByteMatchStatement' as StatementType,
          evaluate: jest.fn().mockReturnValue({ matched: true }),
          explain: jest.fn().mockReturnValue('Byte match'),
        },
        {
          type: 'SqliMatchStatement' as StatementType,
          evaluate: jest.fn().mockReturnValue({ matched: false }),
          explain: jest.fn().mockReturnValue('SQL injection match'),
        },
        {
          type: 'AndStatement' as StatementType,
          evaluate: jest.fn().mockReturnValue({ matched: true }),
          explain: jest.fn().mockReturnValue('Logical AND'),
        },
      ];

      evaluators.forEach((e) => registry.register(e));

      const testPayload: TestPayload = {
        uri: '/test',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const byteMatch = registry.getEvaluator('ByteMatchStatement');
      const sqliMatch = registry.getEvaluator('SqliMatchStatement');
      const andStatement = registry.getEvaluator('AndStatement');

      expect(byteMatch!.evaluate({}, testPayload).matched).toBe(true);
      expect(sqliMatch!.evaluate({}, testPayload).matched).toBe(false);
      expect(andStatement!.evaluate({}, testPayload).matched).toBe(true);
    });
  });

  describe('graceful handling of unsupported types', () => {
    it('should not throw when getting unsupported evaluator', () => {
      // Requirement 9.10: Handle unsupported statement types gracefully
      expect(() => {
        registry.getEvaluator('RegexPatternSetReferenceStatement');
      }).not.toThrow();
    });

    it('should return null instead of throwing for unsupported type', () => {
      // Requirement 9.10: Handle unsupported statement types gracefully
      const result = registry.getEvaluator('ManagedRuleGroupStatement');
      expect(result).toBeNull();
    });

    it('should allow checking support before getting evaluator', () => {
      // Requirement 9.10: Handle unsupported statement types gracefully
      const type: StatementType = 'RateBasedStatement';

      if (registry.isSupported(type)) {
        const evaluator = registry.getEvaluator(type);
        expect(evaluator).not.toBeNull();
      } else {
        // Handle unsupported type gracefully
        expect(registry.getEvaluator(type)).toBeNull();
      }
    });
  });
});
