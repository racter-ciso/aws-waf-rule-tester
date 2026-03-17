/* eslint-disable @typescript-eslint/no-explicit-any -- Test assertions require dynamic property access */
/**
 * Unit tests for CloudFormation intrinsic function handling
 * Validates: Requirement 7.2
 */

import { describe, test, expect } from '@jest/globals';
import { resolveIntrinsicFunctions, processIntrinsicFunctions } from '../modules/TemplateParser';
import type { WAFResource, IntrinsicFunctionWarning } from '../types';

describe('CloudFormation Intrinsic Function Handling', () => {
  describe('resolveIntrinsicFunctions', () => {
    test('should handle Ref function and return placeholder', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = { Ref: 'MyParameter' };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('${MyParameter}');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('Ref');
      expect(warnings[0].reference).toBe('MyParameter');
      expect(warnings[0].message).toContain('Unresolved reference');
    });

    test('should handle Fn::GetAtt with array format', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = { 'Fn::GetAtt': ['MyResource', 'Arn'] };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('${MyResource.Arn}');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('GetAtt');
      expect(warnings[0].reference).toBe('MyResource.Arn');
    });

    test('should handle Fn::GetAtt with string format', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = { 'Fn::GetAtt': 'MyResource.Arn' };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('${MyResource.Arn}');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('GetAtt');
    });

    test('should handle Fn::Sub with string template', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = { 'Fn::Sub': 'arn:aws:wafv2:${AWS::Region}:${AWS::AccountId}:webacl' };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('arn:aws:wafv2:${AWS::Region}:${AWS::AccountId}:webacl');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('Sub');
      expect(warnings[0].reference).toContain('AWS::Region');
      expect(warnings[0].reference).toContain('AWS::AccountId');
    });

    test('should handle Fn::Sub with array format', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = {
        'Fn::Sub': [
          'arn:aws:wafv2:${Region}:${Account}:webacl',
          { Region: 'us-east-1', Account: '123456789' },
        ],
      };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('arn:aws:wafv2:${Region}:${Account}:webacl');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('Sub');
    });

    test('should handle Fn::Join function', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = {
        'Fn::Join': ['-', ['prefix', 'middle', 'suffix']],
      };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('prefix-middle-suffix');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('Join');
    });

    test('should handle Fn::Join with nested intrinsic functions', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = {
        'Fn::Join': ['-', ['prefix', { Ref: 'MyParam' }, 'suffix']],
      };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('prefix-${MyParam}-suffix');
      expect(warnings).toHaveLength(2); // One for Join, one for Ref
      expect(warnings.some((w) => w.type === 'Join')).toBe(true);
      expect(warnings.some((w) => w.type === 'Ref')).toBe(true);
    });

    test('should handle other intrinsic functions', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = { 'Fn::Select': [0, ['value1', 'value2']] };

      const result = resolveIntrinsicFunctions(value, 'test.location', warnings);

      expect(result).toBe('${Fn::Select}');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].type).toBe('Other');
      expect(warnings[0].reference).toBe('Fn::Select');
    });

    test('should handle arrays with intrinsic functions', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = ['literal-value', { Ref: 'Param1' }, { Ref: 'Param2' }];

      const result = resolveIntrinsicFunctions(value, 'test.array', warnings);

      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toBe('literal-value');
      expect(result[1]).toBe('${Param1}');
      expect(result[2]).toBe('${Param2}');
      expect(warnings).toHaveLength(2);
    });

    test('should handle nested objects with intrinsic functions', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = {
        name: 'MyRule',
        arn: { 'Fn::GetAtt': ['Resource', 'Arn'] },
        config: {
          param: { Ref: 'ConfigParam' },
        },
      };

      const result = resolveIntrinsicFunctions(value, 'test.object', warnings);

      expect(result.name).toBe('MyRule');
      expect(result.arn).toBe('${Resource.Arn}');
      expect(result.config.param).toBe('${ConfigParam}');
      expect(warnings).toHaveLength(2);
    });

    test('should handle primitive values without modification', () => {
      const warnings: IntrinsicFunctionWarning[] = [];

      expect(resolveIntrinsicFunctions('string', 'test', warnings)).toBe('string');
      expect(resolveIntrinsicFunctions(123, 'test', warnings)).toBe(123);
      expect(resolveIntrinsicFunctions(true, 'test', warnings)).toBe(true);
      expect(resolveIntrinsicFunctions(null, 'test', warnings)).toBe(null);
      expect(resolveIntrinsicFunctions(undefined, 'test', warnings)).toBe(undefined);
      expect(warnings).toHaveLength(0);
    });

    test('should handle regular objects without intrinsic functions', () => {
      const warnings: IntrinsicFunctionWarning[] = [];
      const value = {
        name: 'MyRule',
        priority: 1,
        action: { type: 'BLOCK' },
      };

      const result = resolveIntrinsicFunctions(value, 'test', warnings);

      expect(result).toEqual(value);
      expect(warnings).toHaveLength(0);
    });
  });

  describe('processIntrinsicFunctions', () => {
    test('should process WAF resources and collect warnings', () => {
      const resources: WAFResource[] = [
        {
          logicalId: 'MyWebACL',
          type: 'AWS::WAFv2::WebACL',
          properties: {
            name: { Ref: 'WebACLName' },
            scope: 'REGIONAL',
            defaultAction: { Allow: {} },
            rules: [
              {
                name: 'Rule1',
                priority: 1,
                statement: {
                  byteMatchStatement: {
                    searchString: 'test',
                    fieldToMatch: { uriPath: {} },
                    textTransformations: [],
                    positionalConstraint: 'CONTAINS',
                  },
                },
                action: { type: 'BLOCK' },
                visibilityConfig: {
                  sampledRequestsEnabled: true,
                  cloudWatchMetricsEnabled: true,
                  metricName: { 'Fn::Sub': '${AWS::StackName}-Rule1' },
                },
              },
            ],
          } as any,
        },
      ];

      const result = processIntrinsicFunctions(resources);

      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].properties.name).toBe('${WebACLName}');
      expect(result.warnings).toHaveLength(2); // One for Ref, one for Fn::Sub
      expect(result.warnings.some((w) => w.type === 'Ref')).toBe(true);
      expect(result.warnings.some((w) => w.type === 'Sub')).toBe(true);
    });

    test('should handle resources without intrinsic functions', () => {
      const resources: WAFResource[] = [
        {
          logicalId: 'MyWebACL',
          type: 'AWS::WAFv2::WebACL',
          properties: {
            name: 'MyWebACL',
            scope: 'REGIONAL',
            defaultAction: { Allow: {} },
            rules: [],
          } as any,
        },
      ];

      const result = processIntrinsicFunctions(resources);

      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].properties.name).toBe('MyWebACL');
      expect(result.warnings).toHaveLength(0);
    });

    test('should handle empty resources array', () => {
      const result = processIntrinsicFunctions([]);

      expect(result.resources).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });
  });
});
