/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type -- JSON body/header/cookie extraction requires dynamic typing */
import type { Statement, TestPayload, FieldToMatch, StatementType } from '../../types';
import type { StatementEvaluator, StatementMatchResult } from '../StatementEvaluatorRegistry';
import { transform } from '../TextTransformer';
import { matchString } from '../PatternMatcher';

/**
 * ByteMatchStatementEvaluator
 *
 * Evaluates ByteMatchStatement with text transformations and positional constraints.
 *
 * Requirements: 9.1 - Support ByteMatchStatement evaluation
 * Design: Property 23 - ByteMatchStatement Evaluation Correctness
 */
export class ByteMatchStatementEvaluator implements StatementEvaluator {
  readonly type: StatementType = 'ByteMatchStatement';

  /**
   * Evaluate a ByteMatchStatement against a test payload
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult {
    const byteMatchStatement = statement.byteMatchStatement;

    if (!byteMatchStatement) {
      return {
        matched: false,
        error: 'Invalid ByteMatchStatement: missing byteMatchStatement property',
      };
    }

    // Extract the field value from the payload
    const fieldExtraction = this.extractFieldValue(byteMatchStatement.fieldToMatch, payload);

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
    const transformResult = transform(originalValue, byteMatchStatement.textTransformations);

    const transformedValue = transformResult.transformed;

    // Default positionalConstraint to CONTAINS if not specified (AWS WAF default)
    const positionalConstraint = byteMatchStatement.positionalConstraint || 'CONTAINS';

    // Apply positional constraint matching
    const matched = matchString(
      byteMatchStatement.searchString,
      transformedValue,
      positionalConstraint
    );

    return {
      matched,
      fieldMatched: fieldName,
      originalValue,
      transformedValue,
      matchDetails: matched
        ? `Matched "${byteMatchStatement.searchString}" using ${positionalConstraint} constraint`
        : `No match for "${byteMatchStatement.searchString}" using ${positionalConstraint} constraint`,
    };
  }

  /**
   * Explain what this statement does
   *
   * @param statement The statement to explain
   * @returns Human-readable explanation
   */
  explain(statement: Statement): string {
    const byteMatchStatement = statement.byteMatchStatement;

    if (!byteMatchStatement) {
      return 'Invalid ByteMatchStatement';
    }

    const fieldType = this.getFieldTypeName(byteMatchStatement.fieldToMatch);
    const transformCount = byteMatchStatement.textTransformations.length;
    const transformDesc =
      transformCount > 0 ? ` after applying ${transformCount} text transformation(s)` : '';

    return `Matches if ${fieldType} ${byteMatchStatement.positionalConstraint.toLowerCase().replace('_', ' ')} "${byteMatchStatement.searchString}"${transformDesc}`;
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
      // For JSON body, we need to parse and extract based on match pattern
      try {
        const jsonData = JSON.parse(payload.body);
        const jsonBody = fieldToMatch.jsonBody;

        if (!jsonBody) {
          return {
            success: false,
            value: '',
            fieldName: 'JSON_BODY',
            error: 'JSON body configuration not specified',
          };
        }

        // Extract values based on match pattern
        const extractedValues = this.extractJsonValues(
          jsonData,
          jsonBody.matchPattern,
          jsonBody.matchScope
        );

        return {
          success: true,
          value: extractedValues.join(''),
          fieldName: 'JSON_BODY',
        };
      } catch (error) {
        // Handle invalid JSON based on invalidFallbackBehavior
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
      // Extract header values based on match pattern
      const headersField = fieldToMatch.headers;
      if (!headersField) {
        // If no specific headers field config, concatenate all header values
        const allHeaderValues = Object.values(payload.headers).join('');
        return {
          success: true,
          value: allHeaderValues,
          fieldName: 'HEADER',
        };
      }

      const extractedValues = this.extractHeaderValues(
        payload.headers,
        headersField.matchPattern,
        headersField.matchScope
      );

      return {
        success: true,
        value: extractedValues.join(''),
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

      const cookiesField = fieldToMatch.cookies;
      if (!cookiesField) {
        return {
          success: true,
          value: cookieHeader,
          fieldName: 'COOKIES',
        };
      }

      // Parse cookies and extract based on match pattern
      const cookies = this.parseCookies(cookieHeader);
      const extractedValues = this.extractCookieValues(
        cookies,
        cookiesField.matchPattern,
        cookiesField.matchScope
      );

      return {
        success: true,
        value: extractedValues.join(''),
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
   * Extract values from JSON data based on match pattern and scope
   */
  private extractJsonValues(
    data: any,
    matchPattern: { all?: {}; includedPaths?: string[] },
    matchScope: 'ALL' | 'KEY' | 'VALUE'
  ): string[] {
    const values: string[] = [];

    if (matchPattern.all) {
      // Extract all values from the JSON
      this.extractAllJsonValues(data, matchScope, values);
    } else if (matchPattern.includedPaths) {
      // Extract values from specific JSON paths
      for (const path of matchPattern.includedPaths) {
        const value = this.extractJsonPath(data, path, matchScope);
        if (value !== null) {
          values.push(value);
        }
      }
    }

    return values;
  }

  /**
   * Recursively extract all values from JSON data
   */
  private extractAllJsonValues(
    data: any,
    matchScope: 'ALL' | 'KEY' | 'VALUE',
    values: string[]
  ): void {
    if (typeof data === 'string') {
      if (matchScope === 'VALUE' || matchScope === 'ALL') {
        values.push(data);
      }
    } else if (typeof data === 'number' || typeof data === 'boolean') {
      if (matchScope === 'VALUE' || matchScope === 'ALL') {
        values.push(String(data));
      }
    } else if (Array.isArray(data)) {
      for (const item of data) {
        this.extractAllJsonValues(item, matchScope, values);
      }
    } else if (typeof data === 'object' && data !== null) {
      for (const [key, value] of Object.entries(data)) {
        if (matchScope === 'KEY' || matchScope === 'ALL') {
          values.push(key);
        }
        this.extractAllJsonValues(value, matchScope, values);
      }
    }
  }

  /**
   * Extract value from JSON using a JSON path
   * Simplified JSON path implementation (supports basic paths like /key1/key2)
   */
  private extractJsonPath(
    data: any,
    path: string,
    matchScope: 'ALL' | 'KEY' | 'VALUE'
  ): string | null {
    // Remove leading slash
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path;

    if (normalizedPath === '') {
      // Root path
      if (typeof data === 'string') {
        return data;
      }
      return JSON.stringify(data);
    }

    const parts = normalizedPath.split('/');
    let current = data;

    for (const part of parts) {
      if (current === null || current === undefined) {
        return null;
      }

      if (typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return null;
      }
    }

    if (matchScope === 'VALUE' || matchScope === 'ALL') {
      if (typeof current === 'string') {
        return current;
      }
      return JSON.stringify(current);
    }

    return null;
  }

  /**
   * Extract header values based on match pattern and scope
   */
  private extractHeaderValues(
    headers: Record<string, string>,
    matchPattern: {
      all?: {};
      includedHeaders?: string[];
      excludedHeaders?: string[];
    },
    matchScope: 'ALL' | 'KEY' | 'VALUE'
  ): string[] {
    const values: string[] = [];

    if (matchPattern.all) {
      // Extract all headers
      for (const [key, value] of Object.entries(headers)) {
        if (matchScope === 'KEY' || matchScope === 'ALL') {
          values.push(key);
        }
        if (matchScope === 'VALUE' || matchScope === 'ALL') {
          values.push(value);
        }
      }
    } else {
      // Extract specific headers
      const included = matchPattern.includedHeaders || [];
      const excluded = matchPattern.excludedHeaders || [];

      for (const [key, value] of Object.entries(headers)) {
        const keyLower = key.toLowerCase();
        const isIncluded =
          included.length === 0 || included.some((h) => h.toLowerCase() === keyLower);
        const isExcluded = excluded.some((h) => h.toLowerCase() === keyLower);

        if (isIncluded && !isExcluded) {
          if (matchScope === 'KEY' || matchScope === 'ALL') {
            values.push(key);
          }
          if (matchScope === 'VALUE' || matchScope === 'ALL') {
            values.push(value);
          }
        }
      }
    }

    return values;
  }

  /**
   * Parse cookie header into key-value pairs
   */
  private parseCookies(cookieHeader: string): Record<string, string> {
    const cookies: Record<string, string> = {};
    const pairs = cookieHeader.split(';');

    for (const pair of pairs) {
      const [key, ...valueParts] = pair.split('=');
      if (key) {
        const trimmedKey = key.trim();
        const value = valueParts.join('=').trim();
        cookies[trimmedKey] = value;
      }
    }

    return cookies;
  }

  /**
   * Extract cookie values based on match pattern and scope
   */
  private extractCookieValues(
    cookies: Record<string, string>,
    matchPattern: {
      all?: {};
      includedCookies?: string[];
      excludedCookies?: string[];
    },
    matchScope: 'ALL' | 'KEY' | 'VALUE'
  ): string[] {
    const values: string[] = [];

    if (matchPattern.all) {
      // Extract all cookies
      for (const [key, value] of Object.entries(cookies)) {
        if (matchScope === 'KEY' || matchScope === 'ALL') {
          values.push(key);
        }
        if (matchScope === 'VALUE' || matchScope === 'ALL') {
          values.push(value);
        }
      }
    } else {
      // Extract specific cookies
      const included = matchPattern.includedCookies || [];
      const excluded = matchPattern.excludedCookies || [];

      for (const [key, value] of Object.entries(cookies)) {
        const isIncluded = included.length === 0 || included.includes(key);
        const isExcluded = excluded.includes(key);

        if (isIncluded && !isExcluded) {
          if (matchScope === 'KEY' || matchScope === 'ALL') {
            values.push(key);
          }
          if (matchScope === 'VALUE' || matchScope === 'ALL') {
            values.push(value);
          }
        }
      }
    }

    return values;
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
