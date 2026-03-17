import { transform, applyTransformation, explainTransformation } from '../modules/TextTransformer';
import type { TextTransformation } from '../types';

/**
 * Unit tests for TextTransformer module
 *
 * Tests individual transformations and chained transformation sequences.
 * Validates: Requirements 11.4-11.9
 */

describe('TextTransformer', () => {
  describe('applyTransformation', () => {
    describe('URL_DECODE', () => {
      it('should decode %20 to space', () => {
        const result = applyTransformation('hello%20world', 'URL_DECODE');
        expect(result).toBe('hello world');
      });

      it('should decode %3A to colon', () => {
        const result = applyTransformation('http%3A%2F%2Fexample.com', 'URL_DECODE');
        expect(result).toBe('http://example.com');
      });

      it('should decode %2F to forward slash', () => {
        const result = applyTransformation('path%2Fto%2Ffile', 'URL_DECODE');
        expect(result).toBe('path/to/file');
      });

      it('should handle invalid encoding gracefully', () => {
        const result = applyTransformation('invalid%', 'URL_DECODE');
        expect(result).toBe('invalid%');
      });
    });

    describe('LOWERCASE', () => {
      it('should convert ABC to abc', () => {
        const result = applyTransformation('ABC', 'LOWERCASE');
        expect(result).toBe('abc');
      });

      it('should convert mixed case to lowercase', () => {
        const result = applyTransformation('HeLLo WoRLd', 'LOWERCASE');
        expect(result).toBe('hello world');
      });

      it('should leave lowercase unchanged', () => {
        const result = applyTransformation('already lowercase', 'LOWERCASE');
        expect(result).toBe('already lowercase');
      });
    });

    describe('HTML_ENTITY_DECODE', () => {
      it('should decode &lt; to <', () => {
        const result = applyTransformation('&lt;script&gt;', 'HTML_ENTITY_DECODE');
        expect(result).toBe('<script>');
      });

      it('should decode &amp; to &', () => {
        const result = applyTransformation('Tom &amp; Jerry', 'HTML_ENTITY_DECODE');
        expect(result).toBe('Tom & Jerry');
      });

      it('should decode &quot; to "', () => {
        const result = applyTransformation('&quot;hello&quot;', 'HTML_ENTITY_DECODE');
        expect(result).toBe('"hello"');
      });

      it('should decode numeric entities', () => {
        const result = applyTransformation('&#65;&#66;&#67;', 'HTML_ENTITY_DECODE');
        expect(result).toBe('ABC');
      });

      it('should decode hex numeric entities', () => {
        const result = applyTransformation('&#x41;&#x42;&#x43;', 'HTML_ENTITY_DECODE');
        expect(result).toBe('ABC');
      });
    });

    describe('BASE64_DECODE', () => {
      it('should decode SGVsbG8= to Hello', () => {
        const result = applyTransformation('SGVsbG8=', 'BASE64_DECODE');
        expect(result).toBe('Hello');
      });

      it('should decode V29ybGQ= to World', () => {
        const result = applyTransformation('V29ybGQ=', 'BASE64_DECODE');
        expect(result).toBe('World');
      });

      it('should handle invalid base64 gracefully', () => {
        const result = applyTransformation('not-valid-base64!@#', 'BASE64_DECODE');
        expect(result).toBe('not-valid-base64!@#');
      });
    });

    describe('COMPRESS_WHITE_SPACE', () => {
      it('should replace multiple spaces with single space', () => {
        const result = applyTransformation('hello    world', 'COMPRESS_WHITE_SPACE');
        expect(result).toBe('hello world');
      });

      it('should replace tabs and newlines with single space', () => {
        const result = applyTransformation('hello\t\n\r  world', 'COMPRESS_WHITE_SPACE');
        expect(result).toBe('hello world');
      });

      it('should trim leading and trailing whitespace', () => {
        const result = applyTransformation('  hello world  ', 'COMPRESS_WHITE_SPACE');
        expect(result).toBe('hello world');
      });
    });

    describe('NONE', () => {
      it('should return value unchanged', () => {
        const result = applyTransformation('unchanged', 'NONE');
        expect(result).toBe('unchanged');
      });
    });

    describe('CMD_LINE', () => {
      it('should remove backslash escapes', () => {
        const result = applyTransformation('hello\\ world', 'CMD_LINE');
        expect(result).toBe('hello world');
      });

      it('should remove quotes', () => {
        const result = applyTransformation('"hello" \'world\'', 'CMD_LINE');
        expect(result).toBe('hello world');
      });
    });

    describe('HEX_DECODE', () => {
      it('should decode \\x41 to A', () => {
        const result = applyTransformation('\\x41\\x42\\x43', 'HEX_DECODE');
        expect(result).toBe('ABC');
      });
    });

    describe('ESCAPE_SEQ_DECODE', () => {
      it('should decode \\n to newline', () => {
        const result = applyTransformation('line1\\nline2', 'ESCAPE_SEQ_DECODE');
        expect(result).toBe('line1\nline2');
      });

      it('should decode \\t to tab', () => {
        const result = applyTransformation('col1\\tcol2', 'ESCAPE_SEQ_DECODE');
        expect(result).toBe('col1\tcol2');
      });
    });

    describe('NORMALIZE_PATH', () => {
      it('should resolve .. segments', () => {
        const result = applyTransformation('/path/to/../file', 'NORMALIZE_PATH');
        expect(result).toBe('/path/file');
      });

      it('should remove . segments', () => {
        const result = applyTransformation('/path/./to/./file', 'NORMALIZE_PATH');
        expect(result).toBe('/path/to/file');
      });
    });

    describe('NORMALIZE_PATH_WIN', () => {
      it('should convert backslashes to forward slashes', () => {
        const result = applyTransformation('C:\\path\\to\\file', 'NORMALIZE_PATH_WIN');
        expect(result).toBe('C:/path/to/file');
      });
    });

    describe('REMOVE_NULLS', () => {
      it('should remove null bytes', () => {
        const result = applyTransformation('hello\0world', 'REMOVE_NULLS');
        expect(result).toBe('helloworld');
      });
    });

    describe('REPLACE_NULLS', () => {
      it('should replace null bytes with spaces', () => {
        const result = applyTransformation('hello\0world', 'REPLACE_NULLS');
        expect(result).toBe('hello world');
      });
    });
  });

  describe('transform', () => {
    it('should apply transformations in priority order', () => {
      const transformations: TextTransformation[] = [
        { priority: 2, type: 'LOWERCASE' },
        { priority: 1, type: 'URL_DECODE' },
      ];

      const result = transform('HELLO%20WORLD', transformations);

      expect(result.original).toBe('HELLO%20WORLD');
      expect(result.transformed).toBe('hello world');
      expect(result.steps).toHaveLength(2);

      // First step should be URL_DECODE (priority 1)
      expect(result.steps[0].transformation).toBe('URL_DECODE');
      expect(result.steps[0].input).toBe('HELLO%20WORLD');
      expect(result.steps[0].output).toBe('HELLO WORLD');

      // Second step should be LOWERCASE (priority 2)
      expect(result.steps[1].transformation).toBe('LOWERCASE');
      expect(result.steps[1].input).toBe('HELLO WORLD');
      expect(result.steps[1].output).toBe('hello world');
    });

    it('should chain transformations correctly', () => {
      const transformations: TextTransformation[] = [
        { priority: 1, type: 'URL_DECODE' },
        { priority: 2, type: 'HTML_ENTITY_DECODE' },
        { priority: 3, type: 'LOWERCASE' },
      ];

      const result = transform('%26lt%3Bscript%26gt%3B', transformations);

      // URL_DECODE: %26lt%3Bscript%26gt%3B -> &lt;script&gt;
      // HTML_ENTITY_DECODE: &lt;script&gt; -> <script>
      // LOWERCASE: <script> -> <script>
      expect(result.transformed).toBe('<script>');
      expect(result.steps).toHaveLength(3);
    });

    it('should handle empty transformation array', () => {
      const result = transform('unchanged', []);

      expect(result.original).toBe('unchanged');
      expect(result.transformed).toBe('unchanged');
      expect(result.steps).toHaveLength(0);
    });

    it('should handle single transformation', () => {
      const transformations: TextTransformation[] = [{ priority: 1, type: 'LOWERCASE' }];

      const result = transform('HELLO', transformations);

      expect(result.original).toBe('HELLO');
      expect(result.transformed).toBe('hello');
      expect(result.steps).toHaveLength(1);
    });

    it('should show intermediate steps for multiple transformations', () => {
      const transformations: TextTransformation[] = [
        { priority: 1, type: 'URL_DECODE' },
        { priority: 2, type: 'COMPRESS_WHITE_SPACE' },
      ];

      const result = transform('hello%20%20%20world', transformations);

      expect(result.steps).toHaveLength(2);
      expect(result.steps[0].output).toBe('hello   world');
      expect(result.steps[1].output).toBe('hello world');
      expect(result.transformed).toBe('hello world');
    });
  });

  describe('explainTransformation', () => {
    it('should provide explanation for URL_DECODE', () => {
      const explanation = explainTransformation('URL_DECODE');
      expect(explanation).toContain('percent-encoded');
    });

    it('should provide explanation for LOWERCASE', () => {
      const explanation = explainTransformation('LOWERCASE');
      expect(explanation).toContain('lowercase');
    });

    it('should provide explanation for HTML_ENTITY_DECODE', () => {
      const explanation = explainTransformation('HTML_ENTITY_DECODE');
      expect(explanation).toContain('HTML entities');
    });

    it('should provide explanation for BASE64_DECODE', () => {
      const explanation = explainTransformation('BASE64_DECODE');
      expect(explanation).toContain('base64');
    });

    it('should provide explanation for COMPRESS_WHITE_SPACE', () => {
      const explanation = explainTransformation('COMPRESS_WHITE_SPACE');
      expect(explanation).toContain('whitespace');
    });
  });
});
