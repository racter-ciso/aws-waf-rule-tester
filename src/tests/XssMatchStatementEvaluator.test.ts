import { XssMatchStatementEvaluator } from '../modules/evaluators/XssMatchStatementEvaluator';
import type { Statement, TestPayload } from '../types';

describe('XssMatchStatementEvaluator', () => {
  let evaluator: XssMatchStatementEvaluator;

  beforeEach(() => {
    evaluator = new XssMatchStatementEvaluator();
  });

  describe('type', () => {
    it('should have correct type', () => {
      expect(evaluator.type).toBe('XssMatchStatement');
    });
  });

  describe('evaluate', () => {
    it('should detect <script> tag in query string', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'QUERY_STRING' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/search',
        queryParams: { q: '<script>alert(1)</script>' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('QUERY_STRING');
      expect(result.matchDetails).toContain('XSS pattern');
    });

    it('should detect onerror= event handler', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/comment',
        queryParams: {},
        headers: {},
        body: '<img src=x onerror=alert(1)>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('BODY');
      expect(result.originalValue).toBe('<img src=x onerror=alert(1)>');
    });

    it('should detect javascript: protocol', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/redirect?url=javascript:alert(1)',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('URI_PATH');
    });

    it('should detect onclick= event handler', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<div onclick=alert(1)>Click me</div>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('BODY');
    });

    it('should detect onload= event handler', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<body onload=alert(1)>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should not match clean input', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'QUERY_STRING' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/search',
        queryParams: { q: 'hello world' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.matchDetails).toContain('No XSS patterns detected');
    });

    it('should apply text transformations before matching', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'LOWERCASE' },
          ],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '%3CSCRIPT%3Ealert(1)%3C%2FSCRIPT%3E',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.transformedValue).toContain('<script>');
    });

    it('should detect XSS in single header', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'X-Custom-Header' },
          },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: { 'X-Custom-Header': '<script>alert(1)</script>' },
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('SINGLE_HEADER[X-Custom-Header]');
    });

    it('should detect XSS in single query argument', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: {
            type: 'SINGLE_QUERY_ARG',
            singleQueryArgument: { name: 'callback' },
          },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api/data',
        queryParams: { callback: 'alert(1)' },
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('SINGLE_QUERY_ARG[callback]');
    });

    it('should detect iframe tag', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<iframe src="http://evil.com"></iframe>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect SVG-based XSS', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<svg onload=alert(1)>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect eval() function', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'eval(userInput)',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect document.write', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'document.write("<script>alert(1)</script>")',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect document.cookie', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'var c = document.cookie',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect window.location', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'window.location = "http://evil.com"',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect setTimeout with string', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'setTimeout("alert(1)", 1000)',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect encoded script tags', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '&lt;script&gt;alert(1)&lt;/script&gt;',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect vbscript: protocol', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<a href="vbscript:msgbox(1)">Click</a>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect data:text/html protocol', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<iframe src="data:text/html,<script>alert(1)</script>">',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should handle missing xssMatchStatement property', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.error).toContain('missing xssMatchStatement property');
    });

    it('should handle missing header gracefully', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: {
            type: 'SINGLE_HEADER',
            singleHeader: { name: 'Missing-Header' },
          },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '',
        method: 'GET',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(false);
      expect(result.error).toContain('not found in payload');
    });

    it('should detect expression() CSS function', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'width: expression(alert(1))',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect String.fromCharCode', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: 'String.fromCharCode(88,83,83)',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should handle JSON body field', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: {
            type: 'JSON_BODY',
            jsonBody: { matchPattern: { all: {} }, matchScope: 'ALL' },
          },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '{"comment": "<script>alert(1)</script>"}',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
      expect(result.fieldMatched).toBe('JSON_BODY');
    });

    it('should detect embed tag', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<embed src="http://evil.com/xss.swf">',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect object tag', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<object data="http://evil.com/xss.swf">',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect meta tag', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });

    it('should detect style tag', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [],
        },
      };

      const payload: TestPayload = {
        uri: '/api',
        queryParams: {},
        headers: {},
        body: '<style>body { background: url(javascript:alert(1)) }</style>',
        method: 'POST',
      };

      const result = evaluator.evaluate(statement, payload);

      expect(result.matched).toBe(true);
    });
  });

  describe('explain', () => {
    it('should explain XssMatchStatement for URI path', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'URI_PATH' },
          textTransformations: [],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('Detects cross-site scripting (XSS) patterns');
      expect(explanation).toContain('URI path');
    });

    it('should explain XssMatchStatement with transformations', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
        xssMatchStatement: {
          fieldToMatch: { type: 'BODY' },
          textTransformations: [
            { priority: 0, type: 'URL_DECODE' },
            { priority: 1, type: 'HTML_ENTITY_DECODE' },
          ],
        },
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toContain('after applying 2 text transformation(s)');
    });

    it('should handle invalid statement', () => {
      const statement: Statement = {
        type: 'XssMatchStatement',
      };

      const explanation = evaluator.explain(statement);

      expect(explanation).toBe('Invalid XssMatchStatement');
    });
  });
});
