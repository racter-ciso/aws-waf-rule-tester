import type {
  Statement,
  TestPayload,
  FieldToMatch,
  StatementType,
  ComparisonOperator,
} from '../../types';
import type { StatementEvaluator, StatementMatchResult } from '../StatementEvaluatorRegistry';
import { transform } from '../TextTransformer';

/**
 * Get the byte length of a string in UTF-8 encoding
 * Uses Buffer in Node.js or TextEncoder in browser
 */
function getByteLength(str: string): number {
  try {
    // Try to use Buffer (Node.js environment)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Buffer access requires dynamic typing
    const BufferConstructor = (globalThis as any).Buffer;
    if (BufferConstructor && typeof BufferConstructor.byteLength === 'function') {
      return BufferConstructor.byteLength(str, 'utf8');
    }
  } catch {
    // Fall through to TextEncoder
  }

  // Fallback for browser environment
  return new TextEncoder().encode(str).length;
}

/**
 * SizeConstraintStatementEvaluator
 *
 * Evaluates SizeConstraintStatement by comparing field size against a threshold.
 * Applies text transformations before checking the size.
 *
 * Requirements: 9.4 - Support SizeConstraintStatement evaluation
 * Design: Property 26 - SizeConstraintStatement Evaluation Correctness
 */
export class SizeConstraintStatementEvaluator implements StatementEvaluator {
  readonly type: StatementType = 'SizeConstraintStatement';

  /**
   * Evaluate a SizeConstraintStatement against a test payload
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult {
    const sizeConstraintStatement = statement.sizeConstraintStatement;

    if (!sizeConstraintStatement) {
      return {
        matched: false,
        error: 'Invalid SizeConstraintStatement: missing sizeConstraintStatement property',
      };
    }

    // Extract the field value from the payload
    const fieldExtraction = this.extractFieldValue(sizeConstraintStatement.fieldToMatch, payload);

    if (!fieldExtraction.success) {
      return {
        matched: false,
        fieldMatched: fieldExtraction.fieldName,
        error: fieldExtraction.error,
      };
    }

    const originalValue = fieldExtraction.value;
    const fieldName = fieldExtraction.fieldName;

    // Apply text transformations
    const transformResult = transform(originalValue, sizeConstraintStatement.textTransformations);

    const transformedValue = transformResult.transformed;

    // Get the size in bytes (using UTF-8 encoding)
    const actualSize = getByteLength(transformedValue);
    const expectedSize = sizeConstraintStatement.size;
    const operator = sizeConstraintStatement.comparisonOperator;

    // Compare size against threshold using the specified operator
    const matched = this.compareSize(actualSize, expectedSize, operator);

    return {
      matched,
      fieldMatched: fieldName,
      originalValue,
      transformedValue,
      matchDetails: matched
        ? `Size ${actualSize} bytes ${this.getOperatorDescription(operator)} ${expectedSize} bytes`
        : `Size ${actualSize} bytes does not satisfy ${this.getOperatorDescription(operator)} ${expectedSize} bytes`,
    };
  }

  /**
   * Explain what this statement does
   *
   * @param statement The statement to explain
   * @returns Human-readable explanation
   */
  explain(statement: Statement): string {
    const sizeConstraintStatement = statement.sizeConstraintStatement;

    if (!sizeConstraintStatement) {
      return 'Invalid SizeConstraintStatement';
    }

    const fieldType = this.getFieldTypeName(sizeConstraintStatement.fieldToMatch);
    const transformCount = sizeConstraintStatement.textTransformations.length;
    const transformDesc =
      transformCount > 0 ? ` after applying ${transformCount} text transformation(s)` : '';
    const operator = sizeConstraintStatement.comparisonOperator;
    const size = sizeConstraintStatement.size;

    return `Matches if ${fieldType} size ${this.getOperatorDescription(operator)} ${size} bytes${transformDesc}`;
  }

  /**
   * Compare actual size against expected size using the specified operator
   *
   * @param actualSize The actual size in bytes
   * @param expectedSize The expected size in bytes
   * @param operator The comparison operator
   * @returns True if the comparison matches, false otherwise
   */
  private compareSize(
    actualSize: number,
    expectedSize: number,
    operator: ComparisonOperator
  ): boolean {
    switch (operator) {
      case 'EQ':
        return actualSize === expectedSize;
      case 'NE':
        return actualSize !== expectedSize;
      case 'LT':
        return actualSize < expectedSize;
      case 'LE':
        return actualSize <= expectedSize;
      case 'GT':
        return actualSize > expectedSize;
      case 'GE':
        return actualSize >= expectedSize;
      default:
        return false;
    }
  }

  /**
   * Get a human-readable description of a comparison operator
   *
   * @param operator The comparison operator
   * @returns Human-readable description
   */
  private getOperatorDescription(operator: ComparisonOperator): string {
    switch (operator) {
      case 'EQ':
        return 'equals';
      case 'NE':
        return 'does not equal';
      case 'LT':
        return 'is less than';
      case 'LE':
        return 'is less than or equal to';
      case 'GT':
        return 'is greater than';
      case 'GE':
        return 'is greater than or equal to';
      default:
        return 'compares to';
    }
  }

  /**
   * Extract the value of a field from the test payload
   *
   * @param fieldToMatch The field specification
   * @param payload The test payload
   * @returns Extraction result with value and field name
   */
  private extractFieldValue(
    fieldToMatch: FieldToMatch,
    payload: TestPayload
  ): {
    success: boolean;
    value: string;
    fieldName: string;
    error?: string;
  } {
    // Determine field type from the FieldToMatch structure
    if (fieldToMatch.uriPath || fieldToMatch.type === 'URI_PATH') {
      return {
        success: true,
        value: payload.uri,
        fieldName: 'URI_PATH',
      };
    }

    if (fieldToMatch.queryString || fieldToMatch.type === 'QUERY_STRING') {
      // Convert query params object to query string format
      const queryString = Object.entries(payload.queryParams)
        .map(([key, value]) => `${key}=${value}`)
        .join('&');
      return {
        success: true,
        value: queryString,
        fieldName: 'QUERY_STRING',
      };
    }

    if (fieldToMatch.method || fieldToMatch.type === 'METHOD') {
      return {
        success: true,
        value: payload.method,
        fieldName: 'METHOD',
      };
    }

    if (fieldToMatch.body || fieldToMatch.type === 'BODY') {
      return {
        success: true,
        value: payload.body,
        fieldName: 'BODY',
      };
    }

    if (fieldToMatch.singleHeader || fieldToMatch.type === 'SINGLE_HEADER') {
      const headerName = fieldToMatch.singleHeader?.name;
      if (!headerName) {
        return {
          success: false,
          value: '',
          fieldName: 'SINGLE_HEADER',
          error: 'Header name not specified',
        };
      }

      // Case-insensitive header lookup
      const headerValue = Object.entries(payload.headers).find(
        ([key]) => key.toLowerCase() === headerName.toLowerCase()
      )?.[1];

      if (headerValue === undefined) {
        return {
          success: false,
          value: '',
          fieldName: `SINGLE_HEADER[${headerName}]`,
          error: `Header "${headerName}" not found in payload`,
        };
      }

      return {
        success: true,
        value: headerValue,
        fieldName: `SINGLE_HEADER[${headerName}]`,
      };
    }

    if (fieldToMatch.singleQueryArgument || fieldToMatch.type === 'SINGLE_QUERY_ARG') {
      const argName = fieldToMatch.singleQueryArgument?.name;
      if (!argName) {
        return {
          success: false,
          value: '',
          fieldName: 'SINGLE_QUERY_ARG',
          error: 'Query argument name not specified',
        };
      }

      const argValue = payload.queryParams[argName];
      if (argValue === undefined) {
        return {
          success: false,
          value: '',
          fieldName: `SINGLE_QUERY_ARG[${argName}]`,
          error: `Query argument "${argName}" not found in payload`,
        };
      }

      return {
        success: true,
        value: argValue,
        fieldName: `SINGLE_QUERY_ARG[${argName}]`,
      };
    }

    if (fieldToMatch.allQueryArguments || fieldToMatch.type === 'ALL_QUERY_ARGS') {
      // Concatenate all query argument values
      const allValues = Object.values(payload.queryParams).join('');
      return {
        success: true,
        value: allValues,
        fieldName: 'ALL_QUERY_ARGS',
      };
    }

    if (fieldToMatch.jsonBody || fieldToMatch.type === 'JSON_BODY') {
      // For JSON body, try to parse and extract, otherwise use raw body
      try {
        const jsonData = JSON.parse(payload.body);
        // For size constraint, we'll stringify the JSON to check size
        return {
          success: true,
          value: JSON.stringify(jsonData),
          fieldName: 'JSON_BODY',
        };
      } catch (error) {
        // If JSON parsing fails, use raw body
        const fallbackBehavior =
          fieldToMatch.jsonBody?.invalidFallbackBehavior || 'EVALUATE_AS_STRING';

        if (fallbackBehavior === 'EVALUATE_AS_STRING') {
          return {
            success: true,
            value: payload.body,
            fieldName: 'JSON_BODY',
          };
        }

        return {
          success: false,
          value: '',
          fieldName: 'JSON_BODY',
          error: `Invalid JSON in body: ${error instanceof Error ? error.message : 'Parse error'}`,
        };
      }
    }

    if (fieldToMatch.headers || fieldToMatch.type === 'HEADER') {
      // Concatenate all header values for size check
      const allHeaderValues = Object.values(payload.headers).join(' ');
      return {
        success: true,
        value: allHeaderValues,
        fieldName: 'HEADER',
      };
    }

    if (fieldToMatch.cookies || fieldToMatch.type === 'COOKIES') {
      // Extract cookie values from Cookie header
      const cookieHeader = Object.entries(payload.headers).find(
        ([key]) => key.toLowerCase() === 'cookie'
      )?.[1];

      if (!cookieHeader) {
        return {
          success: true,
          value: '',
          fieldName: 'COOKIES',
        };
      }

      return {
        success: true,
        value: cookieHeader,
        fieldName: 'COOKIES',
      };
    }

    // Unknown field type
    return {
      success: false,
      value: '',
      fieldName: 'UNKNOWN',
      error: `Unsupported field type: ${JSON.stringify(fieldToMatch)}`,
    };
  }

  /**
   * Get a human-readable name for a field type
   */
  private getFieldTypeName(fieldToMatch: FieldToMatch): string {
    if (fieldToMatch.uriPath || fieldToMatch.type === 'URI_PATH') {
      return 'URI path';
    }
    if (fieldToMatch.queryString || fieldToMatch.type === 'QUERY_STRING') {
      return 'query string';
    }
    if (fieldToMatch.method || fieldToMatch.type === 'METHOD') {
      return 'HTTP method';
    }
    if (fieldToMatch.body || fieldToMatch.type === 'BODY') {
      return 'request body';
    }
    if (fieldToMatch.singleHeader || fieldToMatch.type === 'SINGLE_HEADER') {
      const headerName = fieldToMatch.singleHeader?.name || 'unknown';
      return `header "${headerName}"`;
    }
    if (fieldToMatch.singleQueryArgument || fieldToMatch.type === 'SINGLE_QUERY_ARG') {
      const argName = fieldToMatch.singleQueryArgument?.name || 'unknown';
      return `query argument "${argName}"`;
    }
    if (fieldToMatch.allQueryArguments || fieldToMatch.type === 'ALL_QUERY_ARGS') {
      return 'all query arguments';
    }
    if (fieldToMatch.jsonBody || fieldToMatch.type === 'JSON_BODY') {
      return 'JSON body';
    }
    if (fieldToMatch.headers || fieldToMatch.type === 'HEADER') {
      return 'headers';
    }
    if (fieldToMatch.cookies || fieldToMatch.type === 'COOKIES') {
      return 'cookies';
    }
    return 'unknown field';
  }
}
