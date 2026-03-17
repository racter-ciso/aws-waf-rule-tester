import type { TransformationType, TextTransformation } from '../types';

/**
 * TextTransformer Module
 *
 * Applies AWS WAF text transformations to payload data before pattern matching.
 * Validates: Requirements 11.1, 11.2, 11.4-11.9
 */

/**
 * Result of applying text transformations
 */
export interface TransformResult {
  original: string;
  transformed: string;
  steps: TransformStep[];
}

/**
 * Individual transformation step showing input and output
 */
export interface TransformStep {
  transformation: TransformationType;
  input: string;
  output: string;
}

/**
 * Apply a sequence of text transformations to a value
 *
 * Transformations are applied in the order specified by their priority.
 * Each transformation receives the output of the previous transformation.
 *
 * Validates: Requirements 11.1, 11.2
 *
 * @param value - The original value to transform
 * @param transformations - Array of transformations to apply
 * @returns TransformResult with original, final transformed value, and intermediate steps
 */
export function transform(value: string, transformations: TextTransformation[]): TransformResult {
  // Sort transformations by priority (Requirement 11.1)
  const sortedTransformations = [...transformations].sort((a, b) => a.priority - b.priority);

  const steps: TransformStep[] = [];
  let current = value;

  // Apply each transformation in sequence (Requirement 11.2)
  for (const transformation of sortedTransformations) {
    const input = current;
    const output = applyTransformation(current, transformation.type);

    steps.push({
      transformation: transformation.type,
      input,
      output,
    });

    current = output;
  }

  return {
    original: value,
    transformed: current,
    steps,
  };
}

/**
 * Apply a single text transformation to a value
 *
 * Implements AWS WAF text transformation types.
 *
 * Validates: Requirements 11.4-11.9
 *
 * @param value - The value to transform
 * @param type - The type of transformation to apply
 * @returns The transformed value
 */
export function applyTransformation(value: string, type: TransformationType): string {
  switch (type) {
    case 'NONE':
      return value;

    case 'URL_DECODE':
      return urlDecode(value);

    case 'LOWERCASE':
      return value.toLowerCase();

    case 'HTML_ENTITY_DECODE':
      return htmlEntityDecode(value);

    case 'BASE64_DECODE':
      return base64Decode(value);

    case 'COMPRESS_WHITE_SPACE':
      return compressWhiteSpace(value);

    case 'CMD_LINE':
      return cmdLine(value);

    case 'HEX_DECODE':
      return hexDecode(value);

    case 'MD5':
      // MD5 is not implemented in browser without crypto library
      // Return placeholder for now
      return '[MD5_HASH]';

    case 'REPLACE_COMMENTS':
      return replaceComments(value);

    case 'ESCAPE_SEQ_DECODE':
      return escapeSeqDecode(value);

    case 'SQL_HEX_DECODE':
      return sqlHexDecode(value);

    case 'CSS_DECODE':
      return cssDecode(value);

    case 'JS_DECODE':
      return jsDecode(value);

    case 'NORMALIZE_PATH':
      return normalizePath(value);

    case 'NORMALIZE_PATH_WIN':
      return normalizePathWin(value);

    case 'REMOVE_NULLS':
      return removeNulls(value);

    case 'REPLACE_NULLS':
      return replaceNulls(value);

    case 'BASE64_DECODE_EXT':
      return base64DecodeExt(value);

    case 'URL_DECODE_UNI':
      return urlDecodeUni(value);

    case 'UTF8_TO_UNICODE':
      return utf8ToUnicode(value);

    default:
      // Unknown transformation type - return value unchanged
      return value;
  }
}

/**
 * URL decode a string
 *
 * Decodes percent-encoded characters (e.g., %20 -> space, %3A -> colon)
 *
 * Validates: Requirement 11.4
 *
 * @param value - The value to decode
 * @returns URL-decoded value
 */
function urlDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    // If decoding fails (invalid encoding), return original value
    return value;
  }
}

/**
 * HTML entity decode a string
 *
 * Decodes HTML entities (e.g., &lt; -> <, &gt; -> >, &amp; -> &)
 *
 * Validates: Requirement 11.5
 *
 * @param value - The value to decode
 * @returns HTML entity decoded value
 */
function htmlEntityDecode(value: string): string {
  const entities: Record<string, string> = {
    '&lt;': '<',
    '&gt;': '>',
    '&amp;': '&',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&copy;': '©',
    '&reg;': '®',
    '&trade;': '™',
  };

  let result = value;

  // Replace named entities
  for (const [entity, char] of Object.entries(entities)) {
    result = result.replace(new RegExp(entity, 'g'), char);
  }

  // Replace numeric entities (&#123; or &#xAB;)
  result = result.replace(/&#(\d+);/g, (_, code) => {
    return String.fromCharCode(parseInt(code, 10));
  });

  result = result.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => {
    return String.fromCharCode(parseInt(code, 16));
  });

  return result;
}

/**
 * Base64 decode a string
 *
 * Decodes base64-encoded strings
 *
 * Validates: Requirement 11.8
 *
 * @param value - The value to decode
 * @returns Base64-decoded value
 */
function base64Decode(value: string): string {
  try {
    // Use atob for base64 decoding in browser
    return atob(value);
  } catch {
    // If decoding fails (invalid base64), return original value
    return value;
  }
}

/**
 * Compress white space in a string
 *
 * Replaces multiple consecutive whitespace characters with a single space
 * and trims leading/trailing whitespace
 *
 * Validates: Requirement 11.7
 *
 * @param value - The value to compress
 * @returns Value with compressed whitespace
 */
function compressWhiteSpace(value: string): string {
  return value
    .replace(/\s+/g, ' ') // Replace multiple whitespace with single space
    .trim(); // Remove leading/trailing whitespace
}

/**
 * Apply command line transformation
 *
 * Removes common command line escape sequences and normalizes spacing
 *
 * @param value - The value to transform
 * @returns Transformed value
 */
function cmdLine(value: string): string {
  let result = value;

  // Remove backslash escapes
  result = result.replace(/\\(.)/g, '$1');

  // Remove quotes
  result = result.replace(/["']/g, '');

  // Compress whitespace
  result = compressWhiteSpace(result);

  return result;
}

/**
 * Hex decode a string
 *
 * Decodes hexadecimal-encoded characters
 *
 * @param value - The value to decode
 * @returns Hex-decoded value
 */
function hexDecode(value: string): string {
  try {
    // Match hex patterns like \x41 or 0x41
    return value.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => {
      return String.fromCharCode(parseInt(hex, 16));
    });
  } catch {
    return value;
  }
}

/**
 * Replace comments in a string
 *
 * Removes SQL-style comments (-- and /* *\/)
 *
 * @param value - The value to transform
 * @returns Value with comments removed
 */
function replaceComments(value: string): string {
  let result = value;

  // Remove SQL line comments (-- to end of line)
  result = result.replace(/--[^\n]*/g, '');

  // Remove C-style block comments (/* ... */)
  result = result.replace(/\/\*[\s\S]*?\*\//g, '');

  // Remove hash comments (# to end of line)
  result = result.replace(/#[^\n]*/g, '');

  return result;
}

/**
 * Decode escape sequences
 *
 * Decodes common escape sequences like \n, \t, \r
 *
 * @param value - The value to decode
 * @returns Decoded value
 */
function escapeSeqDecode(value: string): string {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\b/g, '\b')
    .replace(/\\f/g, '\f')
    .replace(/\\v/g, '\v')
    .replace(/\\0/g, '\0')
    .replace(/\\\\/g, '\\');
}

/**
 * SQL hex decode
 *
 * Decodes SQL-style hex encoding (0x...)
 *
 * @param value - The value to decode
 * @returns Decoded value
 */
function sqlHexDecode(value: string): string {
  try {
    return value.replace(/0x([0-9a-fA-F]+)/gi, (_, hex) => {
      // Convert hex pairs to characters
      const chars = [];
      for (let i = 0; i < hex.length; i += 2) {
        const byte = hex.substr(i, 2);
        chars.push(String.fromCharCode(parseInt(byte, 16)));
      }
      return chars.join('');
    });
  } catch {
    return value;
  }
}

/**
 * CSS decode
 *
 * Decodes CSS escape sequences
 *
 * @param value - The value to decode
 * @returns Decoded value
 */
function cssDecode(value: string): string {
  try {
    // CSS escapes: \HH or \HHHHHH (hex code points)
    return value.replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex) => {
      return String.fromCharCode(parseInt(hex, 16));
    });
  } catch {
    return value;
  }
}

/**
 * JavaScript decode
 *
 * Decodes JavaScript escape sequences
 *
 * @param value - The value to decode
 * @returns Decoded value
 */
function jsDecode(value: string): string {
  let result = value;

  // Unicode escapes: \uHHHH
  result = result.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });

  // Hex escapes: \xHH
  result = result.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });

  // Standard escape sequences
  result = escapeSeqDecode(result);

  return result;
}

/**
 * Normalize path (Unix-style)
 *
 * Normalizes file paths by resolving . and .. segments
 *
 * @param value - The path to normalize
 * @returns Normalized path
 */
function normalizePath(value: string): string {
  // Split path into segments
  const segments = value.split('/');
  const normalized: string[] = [];

  for (const segment of segments) {
    if (segment === '..') {
      // Go up one directory
      if (normalized.length > 0 && normalized[normalized.length - 1] !== '..') {
        normalized.pop();
      } else {
        normalized.push(segment);
      }
    } else if (segment !== '.' && segment !== '') {
      // Add non-empty, non-current-directory segments
      normalized.push(segment);
    }
  }

  // Preserve leading slash if present
  const result = normalized.join('/');
  return value.startsWith('/') ? '/' + result : result;
}

/**
 * Normalize path (Windows-style)
 *
 * Normalizes Windows file paths by resolving . and .. segments
 * and converting backslashes to forward slashes
 *
 * @param value - The path to normalize
 * @returns Normalized path
 */
function normalizePathWin(value: string): string {
  // Convert backslashes to forward slashes
  const unixPath = value.replace(/\\/g, '/');
  return normalizePath(unixPath);
}

/**
 * Remove null bytes from a string
 *
 * @param value - The value to process
 * @returns Value with null bytes removed
 */
function removeNulls(value: string): string {
  return value.replace(/\0/g, '');
}

/**
 * Replace null bytes with spaces
 *
 * @param value - The value to process
 * @returns Value with null bytes replaced by spaces
 */
function replaceNulls(value: string): string {
  return value.replace(/\0/g, ' ');
}

/**
 * Extended base64 decode
 *
 * Like BASE64_DECODE but handles URL-safe base64 encoding
 *
 * @param value - The value to decode
 * @returns Decoded value
 */
function base64DecodeExt(value: string): string {
  try {
    // Convert URL-safe base64 to standard base64
    let standardBase64 = value.replace(/-/g, '+').replace(/_/g, '/');

    // Add padding if needed
    while (standardBase64.length % 4 !== 0) {
      standardBase64 += '=';
    }

    return atob(standardBase64);
  } catch {
    return value;
  }
}

/**
 * Unicode URL decode
 *
 * Decodes Unicode URL encoding (e.g., %u0041)
 *
 * @param value - The value to decode
 * @returns Decoded value
 */
function urlDecodeUni(value: string): string {
  let result = value;

  // Decode %uHHHH Unicode escapes
  result = result.replace(/%u([0-9a-fA-F]{4})/g, (_, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });

  // Also apply standard URL decode
  result = urlDecode(result);

  return result;
}

/**
 * UTF-8 to Unicode conversion
 *
 * Converts UTF-8 byte sequences to Unicode characters
 *
 * @param value - The value to convert
 * @returns Converted value
 */
function utf8ToUnicode(value: string): string {
  try {
    // This is a simplified implementation
    // In a real scenario, this would handle multi-byte UTF-8 sequences
    return decodeURIComponent(escape(value));
  } catch {
    return value;
  }
}

/**
 * Explain what a transformation does
 *
 * @param type - The transformation type
 * @returns Human-readable explanation
 */
export function explainTransformation(type: TransformationType): string {
  const explanations: Record<TransformationType, string> = {
    NONE: 'No transformation applied',
    URL_DECODE: 'Decodes percent-encoded characters (e.g., %20 → space)',
    LOWERCASE: 'Converts all characters to lowercase',
    HTML_ENTITY_DECODE: 'Decodes HTML entities (e.g., &lt; → <)',
    BASE64_DECODE: 'Decodes base64-encoded strings',
    COMPRESS_WHITE_SPACE: 'Replaces multiple whitespace with single space and trims',
    CMD_LINE: 'Removes command line escape sequences and quotes',
    HEX_DECODE: 'Decodes hexadecimal-encoded characters (\\xHH)',
    MD5: 'Computes MD5 hash of the value',
    REPLACE_COMMENTS: 'Removes SQL and C-style comments',
    ESCAPE_SEQ_DECODE: 'Decodes escape sequences (\\n, \\t, \\r, etc.)',
    SQL_HEX_DECODE: 'Decodes SQL-style hex encoding (0x...)',
    CSS_DECODE: 'Decodes CSS escape sequences',
    JS_DECODE: 'Decodes JavaScript escape sequences (\\uHHHH, \\xHH)',
    NORMALIZE_PATH: 'Normalizes Unix-style file paths',
    NORMALIZE_PATH_WIN: 'Normalizes Windows-style file paths',
    REMOVE_NULLS: 'Removes null bytes from the string',
    REPLACE_NULLS: 'Replaces null bytes with spaces',
    BASE64_DECODE_EXT: 'Decodes URL-safe base64 encoding',
    URL_DECODE_UNI: 'Decodes Unicode URL encoding (%uHHHH)',
    UTF8_TO_UNICODE: 'Converts UTF-8 byte sequences to Unicode',
  };

  return explanations[type] || 'Unknown transformation';
}
