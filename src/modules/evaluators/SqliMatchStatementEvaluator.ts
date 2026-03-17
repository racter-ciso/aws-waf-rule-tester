import type { Statement, TestPayload, FieldToMatch, StatementType } from '../../types';
import type { StatementEvaluator, StatementMatchResult } from '../StatementEvaluatorRegistry';
import { transform } from '../TextTransformer';

/**
 * SqliMatchStatementEvaluator
 *
 * Evaluates SqliMatchStatement to detect SQL injection patterns.
 * Applies text transformations before matching against common SQLi patterns.
 *
 * Requirements: 9.2 - Support SqliMatchStatement evaluation
 * Design: Property 24 - SqliMatchStatement Evaluation Correctness
 */
export class SqliMatchStatementEvaluator implements StatementEvaluator {
  readonly type: StatementType = 'SqliMatchStatement';

  // Common SQL injection patterns
  // LOW sensitivity: Basic patterns
  private readonly LOW_SENSITIVITY_PATTERNS = [
    /\b(union\s+select)\b/i,
    /\b(select\s+.*\s+from)\b/i,
    /\b(insert\s+into)\b/i,
    /\b(delete\s+from)\b/i,
    /\b(drop\s+table)\b/i,
    /\b(update\s+.*\s+set)\b/i,
    /(or\s+1\s*=\s*1)/i,
    /(and\s+1\s*=\s*1)/i,
    /(or\s+'1'\s*=\s*'1')/i,
    /(and\s+'1'\s*=\s*'1')/i,
    /(or\s+"1"\s*=\s*"1")/i,
    /(and\s+"1"\s*=\s*"1")/i,
    /\b(exec\s*\()/i,
    /\b(execute\s*\()/i,
    /\b(concat\s*\()/i,
    /\b(char\s*\()/i,
    /\b(declare\s+@)/i,
    /\b(cast\s*\()/i,
    /\b(convert\s*\()/i,
    /\b(having\s+)/i,
    /\b(group\s+by)\b/i,
    /\b(order\s+by)\b/i,
    /\b(limit\s+\d+)/i,
    /\b(offset\s+\d+)/i,
    /\b(waitfor\s+delay)\b/i,
    /\b(benchmark\s*\()/i,
    /\b(sleep\s*\()/i,
    /\b(pg_sleep\s*\()/i,
    /\b(information_schema)\b/i,
    /\b(sysobjects)\b/i,
    /\b(syscolumns)\b/i,
    /\b(xp_cmdshell)\b/i,
    // Simple equality patterns without word boundaries
    /(1\s*=\s*1)/,
    /('1'\s*=\s*'1')/,
    /("1"\s*=\s*"1")/,
    // Quote-based injection patterns (e.g., "1' OR '1'='1")
    /'\s*or\s+'/i,
    /'\s*and\s+'/i,
    /"\s*or\s+"/i,
    /"\s*and\s+"/i,
  ];

  // HIGH sensitivity: Additional patterns for stricter detection
  private readonly HIGH_SENSITIVITY_PATTERNS = [
    ...this.LOW_SENSITIVITY_PATTERNS,
    /['"]\s*or\s+/i,
    /['"]\s*and\s+/i,
    /--/,
    /#/,
    /\/\*/,
    /\*\//,
    /;\s*$/,
    /'\s*;\s*/,
    /"\s*;\s*/,
    /\b(select)\b/i,
    /\b(union)\b/i,
    /\b(where)\b/i,
    /\b(like)\b/i,
    /\b(between)\b/i,
    /\b(in\s*\()/i,
    /\b(exists\s*\()/i,
    /\b(null)\b/i,
    /\b(is\s+null)\b/i,
    /\b(is\s+not\s+null)\b/i,
    /\b(case\s+when)\b/i,
    /\b(end\s+case)\b/i,
    /\b(if\s*\()/i,
    /\b(ifnull\s*\()/i,
    /\b(coalesce\s*\()/i,
    /\b(ascii\s*\()/i,
    /\b(substring\s*\()/i,
    /\b(substr\s*\()/i,
    /\b(length\s*\()/i,
    /\b(count\s*\()/i,
    /\b(sum\s*\()/i,
    /\b(avg\s*\()/i,
    /\b(min\s*\()/i,
    /\b(max\s*\()/i,
    /\b(load_file\s*\()/i,
    /\b(into\s+outfile)\b/i,
    /\b(into\s+dumpfile)\b/i,
    /\b(create\s+table)\b/i,
    /\b(alter\s+table)\b/i,
    /\b(truncate\s+table)\b/i,
    /\b(grant\s+)/i,
    /\b(revoke\s+)/i,
    // Additional patterns for quoted OR/AND
    /'\s*or\s+'\d+'\s*=\s*'\d+/i,
    /"\s*or\s+"\d+"\s*=\s*"\d+/i,
  ];

  /**
   * Evaluate a SqliMatchStatement against a test payload
   *
   * @param statement The statement to evaluate
   * @param payload The test payload to evaluate against
   * @returns The match result with details
   */
  evaluate(statement: Statement, payload: TestPayload): StatementMatchResult {
    const sqliMatchStatement = statement.sqliMatchStatement;

    if (!sqliMatchStatement) {
      return {
        matched: false,
        error: 'Invalid SqliMatchStatement: missing sqliMatchStatement property',
      };
    }

    // Extract the field value from the payload
    const fieldExtraction = this.extractFieldValue(sqliMatchStatement.fieldToMatch, payload);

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
    const transformResult = transform(originalValue, sqliMatchStatement.textTransformations);

    const transformedValue = transformResult.transformed;

    // Determine sensitivity level (default to LOW)
    const sensitivityLevel = sqliMatchStatement.sensitivityLevel || 'LOW';
    const patterns =
      sensitivityLevel === 'HIGH' ? this.HIGH_SENSITIVITY_PATTERNS : this.LOW_SENSITIVITY_PATTERNS;

    // Check for SQL injection patterns
    const matchedPattern = this.findMatchingPattern(transformedValue, patterns);

    if (matchedPattern) {
      return {
        matched: true,
        fieldMatched: fieldName,
        originalValue,
        transformedValue,
        matchDetails: `Detected SQL injection pattern: ${matchedPattern.pattern} (matched: "${matchedPattern.match}")`,
      };
    }

    return {
      matched: false,
      fieldMatched: fieldName,
      originalValue,
      transformedValue,
      matchDetails: `No SQL injection patterns detected (sensitivity: ${sensitivityLevel})`,
    };
  }

  /**
   * Explain what this statement does
   *
   * @param statement The statement to explain
   * @returns Human-readable explanation
   */
  explain(statement: Statement): string {
    const sqliMatchStatement = statement.sqliMatchStatement;

    if (!sqliMatchStatement) {
      return 'Invalid SqliMatchStatement';
    }

    const fieldType = this.getFieldTypeName(sqliMatchStatement.fieldToMatch);
    const transformCount = sqliMatchStatement.textTransformations.length;
    const transformDesc =
      transformCount > 0 ? ` after applying ${transformCount} text transformation(s)` : '';
    const sensitivity = sqliMatchStatement.sensitivityLevel || 'LOW';

    return `Detects SQL injection patterns in ${fieldType}${transformDesc} (sensitivity: ${sensitivity})`;
  }

  /**
   * Find the first matching SQL injection pattern
   *
   * @param value The value to check
   * @param patterns The patterns to check against
   * @returns The matched pattern and substring, or null if no match
   */
  private findMatchingPattern(
    value: string,
    patterns: RegExp[]
  ): { pattern: string; match: string } | null {
    for (const pattern of patterns) {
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
   * This is similar to ByteMatchStatementEvaluator but simplified for SQLi detection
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
        // For SQLi detection, we'll stringify the JSON to check all values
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
      // Concatenate all header values for SQLi detection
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
