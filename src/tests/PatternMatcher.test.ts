import {
  matchRegex,
  matchString,
  matchByteSequence,
  decodePattern,
  explainPattern,
} from '../modules/PatternMatcher';

describe('PatternMatcher', () => {
  describe('matchRegex', () => {
    it('should match a simple regex pattern', () => {
      const result = matchRegex('hello', 'hello world');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('hello');
      expect(result.position).toEqual({ start: 0, end: 5 });
    });

    it('should match regex with capture groups', () => {
      const result = matchRegex('(\\d+)-(\\d+)', 'ID: 123-456');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('123-456');
      expect(result.captureGroups).toEqual(['123', '456']);
      expect(result.position).toEqual({ start: 4, end: 11 });
    });

    it('should return position of matched substring', () => {
      const result = matchRegex('world', 'hello world');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('world');
      expect(result.position).toEqual({ start: 6, end: 11 });
    });

    it('should not match when pattern does not exist', () => {
      const result = matchRegex('xyz', 'hello world');
      expect(result.matched).toBe(false);
      expect(result.matchedSubstring).toBeUndefined();
      expect(result.position).toBeUndefined();
    });

    it('should handle invalid regex patterns gracefully', () => {
      const result = matchRegex('[invalid(', 'test string');
      expect(result.matched).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Invalid');
    });

    it('should match complex regex patterns', () => {
      const result = matchRegex(
        '\\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}\\b',
        'Contact: test@example.com'
      );
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('test@example.com');
    });

    it('should handle regex with special characters', () => {
      const result = matchRegex('\\d{3}-\\d{4}', 'Phone: 555-1234');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('555-1234');
    });

    it('should return empty capture groups array when no groups', () => {
      const result = matchRegex('test', 'test string');
      expect(result.matched).toBe(true);
      expect(result.captureGroups).toEqual([]);
    });
  });

  describe('matchString', () => {
    describe('EXACTLY constraint', () => {
      it('should match when strings are exactly equal', () => {
        expect(matchString('hello', 'hello', 'EXACTLY')).toBe(true);
      });

      it('should not match when strings differ', () => {
        expect(matchString('hello', 'hello world', 'EXACTLY')).toBe(false);
      });

      it('should be case-sensitive', () => {
        expect(matchString('Hello', 'hello', 'EXACTLY')).toBe(false);
      });
    });

    describe('STARTS_WITH constraint', () => {
      it('should match when value starts with search string', () => {
        expect(matchString('hello', 'hello world', 'STARTS_WITH')).toBe(true);
      });

      it('should not match when value does not start with search string', () => {
        expect(matchString('world', 'hello world', 'STARTS_WITH')).toBe(false);
      });

      it('should match exact string', () => {
        expect(matchString('hello', 'hello', 'STARTS_WITH')).toBe(true);
      });
    });

    describe('ENDS_WITH constraint', () => {
      it('should match when value ends with search string', () => {
        expect(matchString('world', 'hello world', 'ENDS_WITH')).toBe(true);
      });

      it('should not match when value does not end with search string', () => {
        expect(matchString('hello', 'hello world', 'ENDS_WITH')).toBe(false);
      });

      it('should match exact string', () => {
        expect(matchString('world', 'world', 'ENDS_WITH')).toBe(true);
      });
    });

    describe('CONTAINS constraint', () => {
      it('should match when value contains search string', () => {
        expect(matchString('lo wo', 'hello world', 'CONTAINS')).toBe(true);
      });

      it('should match at start', () => {
        expect(matchString('hello', 'hello world', 'CONTAINS')).toBe(true);
      });

      it('should match at end', () => {
        expect(matchString('world', 'hello world', 'CONTAINS')).toBe(true);
      });

      it('should not match when substring not present', () => {
        expect(matchString('xyz', 'hello world', 'CONTAINS')).toBe(false);
      });
    });

    describe('CONTAINS_WORD constraint', () => {
      it('should match complete word', () => {
        expect(matchString('world', 'hello world', 'CONTAINS_WORD')).toBe(true);
      });

      it('should not match partial word', () => {
        expect(matchString('wor', 'hello world', 'CONTAINS_WORD')).toBe(false);
      });

      it('should match word at start', () => {
        expect(matchString('hello', 'hello world', 'CONTAINS_WORD')).toBe(true);
      });

      it('should match word at end', () => {
        expect(matchString('world', 'hello world', 'CONTAINS_WORD')).toBe(true);
      });

      it('should match word with punctuation boundaries', () => {
        expect(matchString('test', 'hello,test!world', 'CONTAINS_WORD')).toBe(true);
      });

      it('should not match as part of larger word', () => {
        expect(matchString('test', 'testing', 'CONTAINS_WORD')).toBe(false);
      });

      it('should match single word string', () => {
        expect(matchString('test', 'test', 'CONTAINS_WORD')).toBe(true);
      });
    });

    describe('edge cases', () => {
      it('should return false for empty search string', () => {
        expect(matchString('', 'hello', 'CONTAINS')).toBe(false);
      });

      it('should handle empty value string', () => {
        expect(matchString('test', '', 'CONTAINS')).toBe(false);
      });

      it('should handle special characters', () => {
        expect(matchString('$100', 'Price: $100', 'CONTAINS')).toBe(true);
      });
    });
  });

  describe('matchByteSequence', () => {
    it('should match direct string pattern', () => {
      const result = matchByteSequence('test', 'this is a test string');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('test');
      expect(result.position).toEqual({ start: 10, end: 14 });
    });

    it('should match pattern at start', () => {
      const result = matchByteSequence('hello', 'hello world');
      expect(result.matched).toBe(true);
      expect(result.position).toEqual({ start: 0, end: 5 });
    });

    it('should match pattern at end', () => {
      const result = matchByteSequence('world', 'hello world');
      expect(result.matched).toBe(true);
      expect(result.position).toEqual({ start: 6, end: 11 });
    });

    it('should not match when pattern not present', () => {
      const result = matchByteSequence('xyz', 'hello world');
      expect(result.matched).toBe(false);
      expect(result.matchedSubstring).toBeUndefined();
    });

    it('should match hex-encoded byte pattern with \\x format', () => {
      // \x48 = 'H', \x65 = 'e', \x6c = 'l', \x6c = 'l', \x6f = 'o'
      const result = matchByteSequence('\\x48\\x65\\x6c\\x6c\\x6f', 'Hello world');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('Hello');
    });

    it('should match hex-encoded byte pattern with 0x format', () => {
      // 0x48 = 'H', 0x69 = 'i'
      const result = matchByteSequence('0x480x69', 'Hi there');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('Hi');
    });

    it('should handle mixed case hex digits', () => {
      const result = matchByteSequence('\\x4A\\x6F\\x65', 'Joe');
      expect(result.matched).toBe(true);
      expect(result.matchedSubstring).toBe('Joe');
    });

    it('should handle special byte sequences', () => {
      // \x00 = null byte, \x0A = newline
      const result = matchByteSequence('\\x0A', 'line1\nline2');
      expect(result.matched).toBe(true);
    });

    it('should return position for hex-encoded matches', () => {
      const result = matchByteSequence('\\x74\\x65\\x73\\x74', 'this is a test');
      expect(result.matched).toBe(true);
      expect(result.position?.start).toBe(10);
    });
  });

  describe('decodePattern', () => {
    it('should decode URL-encoded pattern', () => {
      const result = decodePattern('hello%20world');
      expect(result.encoded).toBe('hello%20world');
      expect(result.decoded).toBe('hello world');
    });

    it('should decode hex-encoded pattern with \\x format', () => {
      const result = decodePattern('\\x48\\x65\\x6c\\x6c\\x6f');
      expect(result.encoded).toBe('\\x48\\x65\\x6c\\x6c\\x6f');
      expect(result.decoded).toBe('Hello');
    });

    it('should decode hex-encoded pattern with 0x format', () => {
      const result = decodePattern('0x480x69');
      expect(result.encoded).toBe('0x480x69');
      expect(result.decoded).toBe('Hi');
    });

    it('should return hex representation of decoded string', () => {
      const result = decodePattern('ABC');
      expect(result.hexRepresentation).toBe('41 42 43');
    });

    it('should return ASCII representation of decoded string', () => {
      const result = decodePattern('Hello');
      expect(result.asciiRepresentation).toBe('Hello');
    });

    it('should show non-printable characters as dots in ASCII', () => {
      const result = decodePattern('\\x00\\x01\\x41\\x42');
      expect(result.asciiRepresentation).toBe('..AB');
    });

    it('should handle mixed URL and hex encoding', () => {
      const result = decodePattern('%3Cscript%3E');
      expect(result.decoded).toBe('<script>');
    });

    it('should handle plain string without encoding', () => {
      const result = decodePattern('test');
      expect(result.encoded).toBe('test');
      expect(result.decoded).toBe('test');
      expect(result.hexRepresentation).toBe('74 65 73 74');
      expect(result.asciiRepresentation).toBe('test');
    });

    it('should handle invalid URL encoding gracefully', () => {
      const result = decodePattern('test%ZZ');
      expect(result.encoded).toBe('test%ZZ');
      // Should keep original if decoding fails
      expect(result.decoded).toBe('test%ZZ');
    });

    it('should decode special characters', () => {
      const result = decodePattern('%2F%3A%3F');
      expect(result.decoded).toBe('/:?');
    });
  });

  describe('explainPattern', () => {
    describe('regex patterns', () => {
      it('should explain simple regex pattern', () => {
        const result = explainPattern('test', 'regex');
        expect(result.encodedPattern).toBe('test');
        expect(result.decodedPattern).toBe('test');
        expect(result.patternDescription).toContain('Regular expression');
      });

      it('should identify overly broad patterns', () => {
        const result = explainPattern('.*', 'regex');
        expect(result.patternDescription).toContain('overly broad');
      });

      it('should identify anchor patterns', () => {
        const result = explainPattern('^test$', 'regex');
        expect(result.patternDescription).toContain('entire string exactly');
      });

      it('should identify start anchor', () => {
        const result = explainPattern('^test', 'regex');
        expect(result.patternDescription).toContain('start of the string');
      });

      it('should identify end anchor', () => {
        const result = explainPattern('test$', 'regex');
        expect(result.patternDescription).toContain('end of the string');
      });

      it('should identify digit matching', () => {
        const result = explainPattern('\\d+', 'regex');
        expect(result.patternDescription).toContain('digit matching');
        expect(result.patternDescription).toContain('one-or-more');
      });

      it('should identify word character matching', () => {
        const result = explainPattern('\\w+', 'regex');
        expect(result.patternDescription).toContain('word character matching');
      });

      it('should identify whitespace matching', () => {
        const result = explainPattern('\\s+', 'regex');
        expect(result.patternDescription).toContain('whitespace matching');
      });

      it('should identify quantifiers', () => {
        const result = explainPattern('a{2,4}', 'regex');
        expect(result.patternDescription).toContain('specific count quantifier');
      });

      it('should identify capture groups', () => {
        const result = explainPattern('(\\d+)-(\\d+)', 'regex');
        expect(result.patternDescription).toContain('capture groups');
      });

      it('should identify alternation', () => {
        const result = explainPattern('cat|dog', 'regex');
        expect(result.patternDescription).toContain('alternation');
      });

      it('should identify word boundaries', () => {
        const result = explainPattern('\\btest\\b', 'regex');
        expect(result.patternDescription).toContain('word boundaries');
      });

      it('should decode URL-encoded regex pattern', () => {
        const result = explainPattern('%3Cscript%3E', 'regex');
        expect(result.decodedPattern).toBe('<script>');
      });
    });

    describe('string patterns', () => {
      it('should explain string pattern', () => {
        const result = explainPattern('hello', 'string');
        expect(result.patternDescription).toContain('literal string');
        expect(result.patternDescription).toContain('hello');
      });

      it('should decode URL-encoded string pattern', () => {
        const result = explainPattern('hello%20world', 'string');
        expect(result.decodedPattern).toBe('hello world');
        expect(result.patternDescription).toContain('hello world');
      });

      it('should decode hex-encoded string pattern', () => {
        const result = explainPattern('\\x48\\x69', 'string');
        expect(result.decodedPattern).toBe('Hi');
        expect(result.patternDescription).toContain('Hi');
      });
    });

    describe('byte patterns', () => {
      it('should explain byte pattern', () => {
        const result = explainPattern('test', 'byte');
        expect(result.patternDescription).toContain('byte sequence');
        expect(result.hexRepresentation).toBe('74 65 73 74');
      });

      it('should decode hex-encoded byte pattern', () => {
        const result = explainPattern('\\x41\\x42\\x43', 'byte');
        expect(result.decodedPattern).toBe('ABC');
        expect(result.hexRepresentation).toBe('41 42 43');
        expect(result.asciiRepresentation).toBe('ABC');
      });

      it('should show both hex and ASCII representations', () => {
        const result = explainPattern('Hello', 'byte');
        expect(result.hexRepresentation).toBe('48 65 6C 6C 6F');
        expect(result.asciiRepresentation).toBe('Hello');
      });

      it('should handle non-printable bytes', () => {
        const result = explainPattern('\\x00\\x0A\\x41', 'byte');
        expect(result.asciiRepresentation).toBe('..A');
      });
    });

    describe('encoded and decoded representations', () => {
      it('should return both encoded and decoded for URL encoding', () => {
        const result = explainPattern('%3Cscript%3E', 'string');
        expect(result.encodedPattern).toBe('%3Cscript%3E');
        expect(result.decodedPattern).toBe('<script>');
      });

      it('should return both encoded and decoded for hex encoding', () => {
        const result = explainPattern('\\x48\\x65\\x6c\\x6c\\x6f', 'string');
        expect(result.encodedPattern).toBe('\\x48\\x65\\x6c\\x6c\\x6f');
        expect(result.decodedPattern).toBe('Hello');
      });

      it('should return same value for plain patterns', () => {
        const result = explainPattern('test', 'string');
        expect(result.encodedPattern).toBe('test');
        expect(result.decodedPattern).toBe('test');
      });
    });
  });
});
