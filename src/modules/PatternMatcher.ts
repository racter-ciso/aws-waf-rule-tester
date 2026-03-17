import type { PositionalConstraint } from '../types';

// ============================================================================
// Pattern Matcher Module
// Implements pattern matching with regex, string matching, and byte sequences
// Requirements: 5.1-5.5
// ============================================================================

export interface RegexMatchResult {
  matched: boolean;
  matchedSubstring?: string;
  captureGroups?: string[];
  position?: { start: number; end: number };
  error?: string;
}

export interface ByteMatchResult {
  matched: boolean;
  matchedSubstring?: string;
  position?: { start: number; end: number };
}

/**
 * Matches a regex pattern against a value
 * Handles invalid regex patterns gracefully
 * Requirements: 5.1, 5.3, 5.5
 */
export function matchRegex(pattern: string, value: string): RegexMatchResult {
  try {
    const regex = new RegExp(pattern);
    const match = regex.exec(value);

    if (match) {
      return {
        matched: true,
        matchedSubstring: match[0],
        captureGroups: match.slice(1),
        position: {
          start: match.index,
          end: match.index + match[0].length,
        },
      };
    }

    return { matched: false };
  } catch (error) {
    // Handle invalid regex patterns gracefully
    return {
      matched: false,
      error: error instanceof Error ? error.message : 'Invalid regex pattern',
    };
  }
}

/**
 * Matches a string against a value with positional constraints
 * Requirements: 5.1, 5.3
 */
export function matchString(
  searchString: string,
  value: string,
  positional: PositionalConstraint
): boolean {
  if (searchString.length === 0) {
    return false;
  }

  switch (positional) {
    case 'EXACTLY':
      return value === searchString;

    case 'STARTS_WITH':
      return value.startsWith(searchString);

    case 'ENDS_WITH':
      return value.endsWith(searchString);

    case 'CONTAINS':
      return value.includes(searchString);

    case 'CONTAINS_WORD': {
      // Match as a complete word (bounded by word boundaries)
      // Word boundaries are: start/end of string, whitespace, or non-alphanumeric chars
      const wordPattern = `(^|\\W)${escapeRegex(searchString)}(\\W|$)`;
      const wordRegex = new RegExp(wordPattern);
      return wordRegex.test(value);
    }

    default:
      return false;
  }
}

/**
 * Matches a byte sequence pattern against a value
 * Supports both string and hex-encoded byte patterns
 * Requirements: 5.1, 5.4
 */
export function matchByteSequence(pattern: string, value: string): ByteMatchResult {
  // Try to match as a direct string first
  const index = value.indexOf(pattern);

  if (index !== -1) {
    return {
      matched: true,
      matchedSubstring: pattern,
      position: {
        start: index,
        end: index + pattern.length,
      },
    };
  }

  // Try to interpret pattern as hex-encoded bytes
  // Format: \xHH or 0xHH where HH are hex digits
  const hexPattern = /(?:\\x|0x)([0-9a-fA-F]{2})/g;
  const hexMatches = Array.from(pattern.matchAll(hexPattern));

  if (hexMatches.length > 0) {
    // Convert hex pattern to string
    const decodedPattern = hexMatches
      .map((match) => String.fromCharCode(parseInt(match[1], 16)))
      .join('');

    const decodedIndex = value.indexOf(decodedPattern);

    if (decodedIndex !== -1) {
      return {
        matched: true,
        matchedSubstring: decodedPattern,
        position: {
          start: decodedIndex,
          end: decodedIndex + decodedPattern.length,
        },
      };
    }
  }

  return { matched: false };
}

/**
 * Pattern explanation interface
 * Requirements: 5.2, 5.4
 */
export interface PatternExplanation {
  encodedPattern: string;
  decodedPattern: string;
  patternDescription: string;
  hexRepresentation?: string;
  asciiRepresentation?: string;
}

/**
 * Pattern type for explanation
 */
export type PatternType = 'regex' | 'string' | 'byte';

/**
 * Decodes a pattern that may contain URL-encoded, hex-encoded, or base64-encoded content
 * Returns both encoded and decoded representations
 * Requirements: 5.2, 5.4
 */
export function decodePattern(pattern: string): {
  encoded: string;
  decoded: string;
  hexRepresentation: string;
  asciiRepresentation: string;
} {
  let decoded = pattern;

  // Decode URL-encoded characters (%XX format)
  try {
    if (pattern.includes('%')) {
      decoded = decodeURIComponent(pattern);
    }
  } catch {
    // If decoding fails, keep original
  }

  // Decode hex-encoded bytes (\xXX or 0xXX format)
  const hexPattern = /(?:\\x|0x)([0-9a-fA-F]{2})/g;
  const hexMatches = Array.from(pattern.matchAll(hexPattern));

  if (hexMatches.length > 0) {
    decoded = pattern.replace(hexPattern, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  // Generate hex representation of the decoded string
  const hexRepresentation = Array.from(decoded)
    .map((char) => {
      const code = char.charCodeAt(0);
      return code.toString(16).padStart(2, '0').toUpperCase();
    })
    .join(' ');

  // Generate ASCII representation (show printable chars, use . for non-printable)
  const asciiRepresentation = Array.from(decoded)
    .map((char) => {
      const code = char.charCodeAt(0);
      // Printable ASCII range: 32-126
      if (code >= 32 && code <= 126) {
        return char;
      }
      return '.';
    })
    .join('');

  return {
    encoded: pattern,
    decoded,
    hexRepresentation,
    asciiRepresentation,
  };
}

/**
 * Explains a pattern by providing description and decoded representations
 * Requirements: 5.2, 5.4
 */
export function explainPattern(pattern: string, type: PatternType): PatternExplanation {
  const { encoded, decoded, hexRepresentation, asciiRepresentation } = decodePattern(pattern);

  let patternDescription = '';

  switch (type) {
    case 'regex':
      patternDescription = describeRegexPattern(decoded);
      break;
    case 'string':
      patternDescription = `Matches the literal string: "${decoded}"`;
      break;
    case 'byte':
      patternDescription = `Matches the byte sequence: ${hexRepresentation}`;
      break;
  }

  return {
    encodedPattern: encoded,
    decodedPattern: decoded,
    patternDescription,
    hexRepresentation,
    asciiRepresentation,
  };
}

/**
 * Provides a human-readable description of a regex pattern
 * Helper function for explainPattern
 */
function describeRegexPattern(pattern: string): string {
  const descriptions: string[] = [];

  // Check for common regex patterns
  if (pattern === '.*' || pattern === '.+') {
    descriptions.push('Matches any character sequence (overly broad)');
  } else if (pattern.startsWith('^') && pattern.endsWith('$')) {
    descriptions.push('Matches the entire string exactly');
  } else if (pattern.startsWith('^')) {
    descriptions.push('Matches from the start of the string');
  } else if (pattern.endsWith('$')) {
    descriptions.push('Matches at the end of the string');
  }

  // Check for character classes
  if (pattern.includes('[0-9]') || pattern.includes('\\d')) {
    descriptions.push('Contains digit matching');
  }
  if (pattern.includes('[a-zA-Z]') || pattern.includes('\\w')) {
    descriptions.push('Contains letter/word character matching');
  }
  if (pattern.includes('\\s')) {
    descriptions.push('Contains whitespace matching');
  }

  // Check for quantifiers
  if (pattern.includes('+')) {
    descriptions.push('Uses one-or-more quantifier (+)');
  }
  if (pattern.includes('*')) {
    descriptions.push('Uses zero-or-more quantifier (*)');
  }
  if (pattern.includes('?')) {
    descriptions.push('Uses optional quantifier (?)');
  }
  if (pattern.includes('{')) {
    descriptions.push('Uses specific count quantifier {n,m}');
  }

  // Check for groups
  if (pattern.includes('(') && pattern.includes(')')) {
    descriptions.push('Contains capture groups');
  }

  // Check for alternation
  if (pattern.includes('|')) {
    descriptions.push('Uses alternation (OR logic)');
  }

  // Check for special sequences
  if (pattern.includes('\\b')) {
    descriptions.push('Uses word boundaries');
  }

  if (descriptions.length === 0) {
    return `Regular expression pattern: ${pattern}`;
  }

  return `Regular expression: ${descriptions.join(', ')}`;
}

/**
 * Helper function to escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
