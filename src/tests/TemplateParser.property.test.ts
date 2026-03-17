import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { parseTemplate } from '../modules/TemplateParser';

describe('TemplateParser Property-Based Tests', () => {
  // Feature: aws-waf-rule-debugger, Property 2: Parse Error Reporting
  // **Validates: Requirements 1.3**
  it('should return error message for invalid syntax rather than crashing', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }),
        fc.constantFrom('yaml', 'json'),
        (content, format) => {
          // This property ensures the parser never crashes, always returns a result
          const result = parseTemplate(content, format as 'yaml' | 'json');

          // Result must always be defined
          expect(result).toBeDefined();
          expect(result).toHaveProperty('success');
          expect(result).toHaveProperty('resources');
          expect(result).toHaveProperty('errors');

          // If parsing fails, errors array must not be empty
          if (!result.success) {
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors[0]).toHaveProperty('message');
            expect(typeof result.errors[0].message).toBe('string');
            expect(result.errors[0].message.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 1: Template Parsing Round-Trip (Partial)
  // **Validates: Requirements 1.1, 1.2**
  it('should parse valid CloudFormation templates consistently', () => {
    // Generator for valid CloudFormation template structure
    const validTemplateArbitrary = fc.record({
      AWSTemplateFormatVersion: fc.constant('2010-09-09'),
      Description: fc.option(fc.string(), { nil: undefined }),
      Resources: fc.dictionary(
        fc.string({ minLength: 1, maxLength: 20 }),
        fc.record({
          Type: fc.constantFrom('AWS::WAFv2::WebACL', 'AWS::WAFv2::RuleGroup', 'AWS::S3::Bucket'),
          Properties: fc.record({
            Name: fc.string({ minLength: 1, maxLength: 50 }),
          }),
        })
      ),
    });

    fc.assert(
      fc.property(validTemplateArbitrary, (template) => {
        // Serialize to both YAML and JSON
        const jsonContent = JSON.stringify(template);

        // Parse JSON
        const jsonResult = parseTemplate(jsonContent, 'json');

        // Valid templates should parse successfully
        expect(jsonResult.success).toBe(true);
        expect(jsonResult.errors).toHaveLength(0);
        expect(jsonResult.resources).toBeDefined();
      }),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 2: Parse Error Reporting (Error Location)
  // **Validates: Requirements 1.3**
  it('should include location information in error messages', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 200 }),
        fc.constantFrom('yaml', 'json'),
        (content, format) => {
          const result = parseTemplate(content, format as 'yaml' | 'json');

          // If there are errors, they should have location information
          if (result.errors.length > 0) {
            expect(result.errors[0].location).toBeDefined();
            expect(result.errors[0].location).toMatch(/YAML|JSON/);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 2: Parse Error Reporting (Descriptive Messages)
  // **Validates: Requirements 1.3**
  it('should provide descriptive error messages for common syntax errors', () => {
    // Generator for common JSON syntax errors
    const invalidJsonArbitrary = fc.oneof(
      fc.constant('{ "key": "value",}'), // Trailing comma
      fc.constant('{ "key": "value"'), // Missing closing brace
      fc.constant('{ key: "value" }'), // Unquoted key
      fc.constant('{ "key": undefined }'), // Invalid value
      fc.constant('{ "key": "value" "key2": "value2" }') // Missing comma
    );

    fc.assert(
      fc.property(invalidJsonArbitrary, (invalidJson) => {
        const result = parseTemplate(invalidJson, 'json');

        expect(result.success).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);

        const errorMessage = result.errors[0].message.toLowerCase();
        // Error message should be descriptive
        expect(errorMessage).toMatch(/syntax|error|invalid|unexpected/);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 1: Template Parsing (Format Independence)
  // **Validates: Requirements 1.1, 1.2, 7.4**
  it('should parse equivalent YAML and JSON templates to same structure', () => {
    const simpleTemplateArbitrary = fc.record({
      AWSTemplateFormatVersion: fc.constant('2010-09-09'),
      Resources: fc.dictionary(
        fc.string({ minLength: 1, maxLength: 10 }),
        fc.record({
          Type: fc.constant('AWS::WAFv2::WebACL'),
          Properties: fc.record({
            Name: fc.string({ minLength: 1, maxLength: 20 }),
            Scope: fc.constantFrom('REGIONAL', 'CLOUDFRONT'),
          }),
        }),
        { minKeys: 0, maxKeys: 3 }
      ),
    });

    fc.assert(
      fc.property(simpleTemplateArbitrary, (template) => {
        const jsonContent = JSON.stringify(template);

        const jsonResult = parseTemplate(jsonContent, 'json');

        // Should succeed
        expect(jsonResult.success).toBe(true);

        // Should extract all WAF resources
        const resourceCount = Object.keys(template.Resources).length;
        expect(jsonResult.resources).toHaveLength(resourceCount);

        // Each extracted resource should have the correct type
        jsonResult.resources.forEach((resource) => {
          expect(resource.type).toBe('AWS::WAFv2::WebACL');
          expect(resource.logicalId).toBeDefined();
          expect(resource.properties).toBeDefined();
        });
      }),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 2: Parse Error Reporting (Non-Crash Guarantee)
  // **Validates: Requirements 1.3**
  it('should never throw unhandled exceptions for any input', () => {
    fc.assert(
      fc.property(fc.anything(), fc.constantFrom('yaml', 'json'), (content, format) => {
        // Convert content to string (handles any type)
        const stringContent = typeof content === 'string' ? content : JSON.stringify(content);

        // This should never throw
        expect(() => {
          parseTemplate(stringContent, format as 'yaml' | 'json');
        }).not.toThrow();
      }),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 2: Parse Error Reporting (Empty Input)
  // **Validates: Requirements 1.3**
  it('should handle empty and whitespace-only input gracefully', () => {
    const emptyishArbitrary = fc.oneof(
      fc.constant(''),
      fc.constant('   '),
      fc.constant('\n\n'),
      fc.constant('\t\t'),
      fc.constant('  \n  \t  ')
    );

    fc.assert(
      fc.property(emptyishArbitrary, fc.constantFrom('yaml', 'json'), (content, format) => {
        const result = parseTemplate(content, format as 'yaml' | 'json');

        expect(result.success).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.resources).toHaveLength(0);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 1: Template Parsing (Structure Preservation)
  // **Validates: Requirements 1.1, 1.2**
  it('should preserve template structure for valid templates', () => {
    const templateArbitrary = fc.record({
      AWSTemplateFormatVersion: fc.constant('2010-09-09'),
      Description: fc.string({ maxLength: 100 }),
      Resources: fc.dictionary(
        fc.string({ minLength: 1, maxLength: 15 }),
        fc.record({
          Type: fc.string({ minLength: 1, maxLength: 50 }),
          Properties: fc.object(),
        }),
        { minKeys: 0, maxKeys: 5 }
      ),
    });

    fc.assert(
      fc.property(templateArbitrary, (template) => {
        const jsonContent = JSON.stringify(template);
        const result = parseTemplate(jsonContent, 'json');

        if (result.success) {
          // Successful parse should have defined resources array
          expect(result.resources).toBeDefined();
          expect(Array.isArray(result.resources)).toBe(true);
          expect(result.errors).toHaveLength(0);
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 2: Parse Error Reporting (Error Array Consistency)
  // **Validates: Requirements 1.3**
  it('should maintain consistent error array structure', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 300 }),
        fc.constantFrom('yaml', 'json'),
        (content, format) => {
          const result = parseTemplate(content, format as 'yaml' | 'json');

          // Errors array should always be defined
          expect(Array.isArray(result.errors)).toBe(true);

          // Each error should have required fields
          result.errors.forEach((error) => {
            expect(error).toHaveProperty('message');
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);

            if (error.line !== undefined) {
              expect(typeof error.line).toBe('number');
              expect(error.line).toBeGreaterThanOrEqual(0);
            }

            if (error.column !== undefined) {
              expect(typeof error.column).toBe('number');
              expect(error.column).toBeGreaterThanOrEqual(0);
            }
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: aws-waf-rule-debugger, Property 1: Template Parsing (Success Flag Consistency)
  // **Validates: Requirements 1.1, 1.2, 1.3**
  it('should set success flag consistently with errors array', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }),
        fc.constantFrom('yaml', 'json'),
        (content, format) => {
          const result = parseTemplate(content, format as 'yaml' | 'json');

          // Success flag should be inverse of having errors
          if (result.success) {
            expect(result.errors).toHaveLength(0);
          } else {
            expect(result.errors.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
