import type { Statement, TestPayload, FieldToMatch, StatementType } from '../../types';
import type { StatementEvaluator, StatementMatchResult } from '../StatementEvaluatorRegistry';
import { transform } from '../TextTransformer';

/**
 * XssMatchStatementEvaluator
 *
 * Evaluates XssMatchStatement to detect cross-site scripting (XSS) patterns.
 * Applies text transformations before matching against common XSS patterns.
 *
 * Requirements: 9.3 - Support XssMatchStatement evaluation
 * Design: Property 25 - XssMatchStatement Evaluation Correctness
 */
export class XssMatchStatementEvaluator implements StatementEvaluator {
  readonly type: StatementType = 'XssMatchStatement';

  // Common XSS patterns
  private readonly XSS_PATTERNS = [
    // Script tags
    /<script\b[^>]*>/i,
    /<\/script>/i,

    // Event handlers
    /\bon\w+\s*=/i, // onload=, onerror=, onclick=, etc.

    // JavaScript protocol
    /javascript:/i,
    /vbscript:/i,
    /data:text\/html/i,

    // Common XSS vectors
    /<iframe\b[^>]*>/i,
    /<embed\b[^>]*>/i,
    /<object\b[^>]*>/i,
    /<applet\b[^>]*>/i,
    /<meta\b[^>]*>/i,
    /<link\b[^>]*>/i,
    /<style\b[^>]*>/i,
    /<\/style>/i,

    // IMG tag with event handlers or javascript
    /<img\b[^>]*\bon\w+/i,
    /<img\b[^>]*src\s*=\s*["']?\s*javascript:/i,

    // SVG-based XSS
    /<svg\b[^>]*>/i,
    /<\/svg>/i,

    // Form-based XSS
    /<form\b[^>]*>/i,
    /<input\b[^>]*>/i,

    // Expression evaluation
    /expression\s*\(/i,
    /eval\s*\(/i,
    /setTimeout\s*\(/i,
    /setInterval\s*\(/i,

    // Document methods
    /document\s*\.\s*write/i,
    /document\s*\.\s*writeln/i,
    /document\s*\.\s*cookie/i,
    /document\s*\.\s*location/i,
    /window\s*\.\s*location/i,

    // String methods that can be used for XSS
    /fromCharCode/i,
    /String\s*\.\s*fromCharCode/i,

    // HTML entities that might be used to obfuscate
    /&#x?[0-9a-f]+;/i,

    // Base64 encoded javascript
    /data:.*base64.*script/i,

    // Alert, prompt, confirm (common XSS test vectors)
    /\balert\s*\(/i,
    /\bprompt\s*\(/i,
    /\bconfirm\s*\(/i,

    // Encoded script tags
    /%3Cscript/i,
    /%3C%2Fscript/i,
    /&lt;script/i,
    /&lt;\/script/i,

    // Attribute-based XSS
    /src\s*=\s*["']?\s*javascript:/i,
    /href\s*=\s*["']?\s*javascript:/i,
    /action\s*=\s*["']?\s*javascript:/i,
    /formaction\s*=\s*["']?\s*javascript:/i,

    // CSS-based XSS
    /behavior\s*:/i,
    /-moz-binding/i,
    /expression\s*\(/i,
    /url\s*\(\s*["']?\s*javascript:/i,

    // XML-based XSS
    /<\?xml/i,
    /<!DOCTYPE/i,
    /<!ENTITY/i,

    // Import statements
    /@import/i,

    // Marquee and blink (old but still XSS vectors)
    /<marquee\b[^>]*>/i,
    /<blink\b[^>]*>/i,
  ];

  /**
   * Evaluate an XssMatchStatement against a test payload
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult {
    const xssMatchStatement = statement.xssMatchStatement;

    if (!xssMatchStatement) {
      return {
        matched: false,
        error: 'Invalid XssMatchStatement: missing xssMatchStatement property',
      };
    }

    // Extract the field value from the payload
    const fieldExtraction = this.extractFieldValue(xssMatchStatement.fieldToMatch, payload);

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
    const transformResult = transform(originalValue, xssMatchStatement.textTransformations);

    const transformedValue = transformResult.transformed;

    // Check for XSS patterns
    const matchedPattern = this.findMatchingPattern(transformedValue);

    if (matchedPattern) {
      return {
        matched: true,
        fieldMatched: fieldName,
        originalValue,
        transformedValue,
        matchDetails: `Detected XSS pattern: ${matchedPattern.pattern} (matched: "${matchedPattern.match}")`,
      };
    }

    return {
      matched: false,
      fieldMatched: fieldName,
      originalValue,
      transformedValue,
      matchDetails: 'No XSS patterns detected',
    };
  }

  /**
   * Explain what this statement does
   *
   * @param statement The statement to explain
   * @returns Human-readable explanation
   */
  explain(statement: Statement): string {
    const xssMatchStatement = statement.xssMatchStatement;

    if (!xssMatchStatement) {
      return 'Invalid XssMatchStatement';
    }

    const fieldType = this.getFieldTypeName(xssMatchStatement.fieldToMatch);
    const transformCount = xssMatchStatement.textTransformations.length;
    const transformDesc =
      transformCount > 0 ? ` after applying ${transformCount} text transformation(s)` : '';

    return `Detects cross-site scripting (XSS) patterns in ${fieldType}${transformDesc}`;
  }

  /**
   * Find the first matching XSS pattern
   *
   * @param value The value to check
   * @returns The matched pattern and substring, or null if no match
   */
  private findMatchingPattern(value: string): { pattern: string; match: string } | null {
    for (const pattern of this.XSS_PATTERNS) {
      const match = value.match(pattern);
      if (match) {
        return {
          pattern: pattern.source,
          match: match[0],
        };
      }
    }
    return null;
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
        // For XSS detection, we'll stringify the JSON to check all values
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
      // Concatenate all header values for XSS detection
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
