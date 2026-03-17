// AWS WAF Rule Debugger Type Definitions

// ============================================================================
// CloudFormation Template Types
// ============================================================================

export interface CloudFormationTemplate {
  AWSTemplateFormatVersion?: string;
  Description?: string;
  Resources: Record<string, CloudFormationResource>;
  Parameters?: Record<string, unknown>;
  Outputs?: Record<string, unknown>;
}

export interface CloudFormationResource {
  Type: string;
  Properties: Record<string, unknown>;
  DependsOn?: string | string[];
  Condition?: string;
}

export interface WAFResource {
  logicalId: string;
  type: 'AWS::WAFv2::WebACL' | 'AWS::WAFv2::RuleGroup';
  properties: WebACLProperties | RuleGroupProperties;
}

export interface WebACLProperties {
  name: string;
  scope: 'REGIONAL' | 'CLOUDFRONT';
  defaultAction: DefaultAction;
  rules: Rule[];
  visibilityConfig?: VisibilityConfig;
  description?: string;
  customResponseBodies?: Record<string, CustomResponseBody>;
  captchaConfig?: CaptchaConfig;
  challengeConfig?: ChallengeConfig;
}

export interface RuleGroupProperties {
  name: string;
  scope: 'REGIONAL' | 'CLOUDFRONT';
  capacity: number;
  rules: Rule[];
  visibilityConfig?: VisibilityConfig;
  description?: string;
  customResponseBodies?: Record<string, CustomResponseBody>;
}

export interface DefaultAction {
  Allow?: Record<string, unknown>;
  Block?: {
    CustomResponse?: CustomResponse;
  };
}

// ============================================================================
// Core Rule Types
// ============================================================================

export interface Rule {
  name: string;
  priority: number;
  statement: Statement;
  action: Action;
  visibilityConfig?: VisibilityConfig;
  ruleLabels?: Label[];
  captchaConfig?: CaptchaConfig;
  challengeConfig?: ChallengeConfig;
}

export interface Action {
  type: 'ALLOW' | 'BLOCK' | 'COUNT' | 'CAPTCHA' | 'CHALLENGE';
  block?: {
    customResponse?: CustomResponse;
  };
  allow?: {
    customRequestHandling?: CustomRequestHandling;
  };
  count?: {
    customRequestHandling?: CustomRequestHandling;
  };
  captcha?: {
    customRequestHandling?: CustomRequestHandling;
  };
  challenge?: {
    customRequestHandling?: CustomRequestHandling;
  };
}

export interface VisibilityConfig {
  sampledRequestsEnabled: boolean;
  cloudWatchMetricsEnabled: boolean;
  metricName: string;
}

export interface Label {
  name: string;
}

export interface CaptchaConfig {
  immunityTimeProperty?: {
    immunityTime: number;
  };
}

export interface ChallengeConfig {
  immunityTimeProperty?: {
    immunityTime: number;
  };
}

export interface CustomResponse {
  responseCode: number;
  customResponseBodyKey?: string;
  responseHeaders?: ResponseHeader[];
}

export interface CustomResponseBody {
  contentType: 'TEXT_PLAIN' | 'TEXT_HTML' | 'APPLICATION_JSON';
  content: string;
}

export interface CustomRequestHandling {
  insertHeaders: ResponseHeader[];
}

export interface ResponseHeader {
  name: string;
  value: string;
}

// ============================================================================
// Statement Types
// ============================================================================

export type StatementType =
  | 'ByteMatchStatement'
  | 'SqliMatchStatement'
  | 'XssMatchStatement'
  | 'SizeConstraintStatement'
  | 'GeoMatchStatement'
  | 'IPSetReferenceStatement'
  | 'RegexPatternSetReferenceStatement'
  | 'RegexMatchStatement'
  | 'RateBasedStatement'
  | 'AndStatement'
  | 'OrStatement'
  | 'NotStatement'
  | 'ManagedRuleGroupStatement'
  | 'RuleGroupReferenceStatement'
  | 'LabelMatchStatement';

export interface Statement {
  type?: StatementType;
  byteMatchStatement?: ByteMatchStatement;
  sqliMatchStatement?: SqliMatchStatement;
  xssMatchStatement?: XssMatchStatement;
  sizeConstraintStatement?: SizeConstraintStatement;
  geoMatchStatement?: GeoMatchStatement;
  ipSetReferenceStatement?: IPSetReferenceStatement;
  regexPatternSetReferenceStatement?: RegexPatternSetReferenceStatement;
  regexMatchStatement?: RegexMatchStatement;
  rateBasedStatement?: RateBasedStatement;
  andStatement?: AndStatement;
  orStatement?: OrStatement;
  notStatement?: NotStatement;
  managedRuleGroupStatement?: ManagedRuleGroupStatement;
  ruleGroupReferenceStatement?: RuleGroupReferenceStatement;
  labelMatchStatement?: LabelMatchStatement;
}

// ============================================================================
// Specific Statement Types
// ============================================================================

export interface ByteMatchStatement {
  searchString: string;
  fieldToMatch: FieldToMatch;
  textTransformations: TextTransformation[];
  positionalConstraint: PositionalConstraint;
}

export type PositionalConstraint =
  | 'EXACTLY'
  | 'STARTS_WITH'
  | 'ENDS_WITH'
  | 'CONTAINS'
  | 'CONTAINS_WORD';

export interface SqliMatchStatement {
  fieldToMatch: FieldToMatch;
  textTransformations: TextTransformation[];
  sensitivityLevel?: 'LOW' | 'HIGH';
}

export interface XssMatchStatement {
  fieldToMatch: FieldToMatch;
  textTransformations: TextTransformation[];
}

export interface SizeConstraintStatement {
  fieldToMatch: FieldToMatch;
  comparisonOperator: ComparisonOperator;
  size: number;
  textTransformations: TextTransformation[];
}

export type ComparisonOperator = 'EQ' | 'NE' | 'LE' | 'LT' | 'GE' | 'GT';

export interface GeoMatchStatement {
  countryCodes: string[];
  forwardedIPConfig?: ForwardedIPConfig;
}

export interface IPSetReferenceStatement {
  arn: string;
  ipSetForwardedIPConfig?: IPSetForwardedIPConfig;
}

export interface RegexPatternSetReferenceStatement {
  arn: string;
  fieldToMatch: FieldToMatch;
  textTransformations: TextTransformation[];
}

export interface RegexMatchStatement {
  regexString: string;
  fieldToMatch: FieldToMatch;
  textTransformations: TextTransformation[];
}

export interface RateBasedStatement {
  limit: number;
  aggregateKeyType: AggregateKeyType;
  scopeDownStatement?: Statement;
  forwardedIPConfig?: ForwardedIPConfig;
  customKeys?: RateBasedStatementCustomKey[];
  evaluationWindowSec?: number;
}

export type AggregateKeyType = 'IP' | 'FORWARDED_IP' | 'CUSTOM_KEYS' | 'CONSTANT';

export interface RateBasedStatementCustomKey {
  header?: RateLimitHeader;
  cookie?: RateLimitCookie;
  queryArgument?: RateLimitQueryArgument;
  queryString?: RateLimitQueryString;
  httpMethod?: Record<string, never>;
  forwardedIP?: Record<string, never>;
  ip?: Record<string, never>;
  labelNamespace?: RateLimitLabelNamespace;
  uriPath?: RateLimitUriPath;
}

export interface RateLimitHeader {
  name: string;
  textTransformations: TextTransformation[];
}

export interface RateLimitCookie {
  name: string;
  textTransformations: TextTransformation[];
}

export interface RateLimitQueryArgument {
  name: string;
  textTransformations: TextTransformation[];
}

export interface RateLimitQueryString {
  textTransformations: TextTransformation[];
}

export interface RateLimitLabelNamespace {
  namespace: string;
}

export interface RateLimitUriPath {
  textTransformations: TextTransformation[];
}

export interface AndStatement {
  statements: Statement[];
}

export interface OrStatement {
  statements: Statement[];
}

export interface NotStatement {
  statement: Statement;
}

export interface ManagedRuleGroupStatement {
  vendorName: string;
  name: string;
  version?: string;
  excludedRules?: ExcludedRule[];
  scopeDownStatement?: Statement;
  managedRuleGroupConfigs?: ManagedRuleGroupConfig[];
  ruleActionOverrides?: RuleActionOverride[];
}

export interface ExcludedRule {
  name: string;
}

export interface ManagedRuleGroupConfig {
  loginPath?: string;
  payloadType?: 'JSON' | 'FORM_ENCODED';
  usernameField?: FieldIdentifier;
  passwordField?: FieldIdentifier;
  awsManagedRulesBotControlRuleSet?: AWSManagedRulesBotControlRuleSet;
  awsManagedRulesATPRuleSet?: AWSManagedRulesATPRuleSet;
  awsManagedRulesACFPRuleSet?: AWSManagedRulesACFPRuleSet;
}

export interface FieldIdentifier {
  identifier: string;
}

export interface AWSManagedRulesBotControlRuleSet {
  inspectionLevel: 'COMMON' | 'TARGETED';
}

export interface AWSManagedRulesATPRuleSet {
  loginPath: string;
  requestInspection?: RequestInspection;
  responseInspection?: ResponseInspection;
}

export interface AWSManagedRulesACFPRuleSet {
  creationPath: string;
  registrationPagePath: string;
  requestInspection: RequestInspection;
  responseInspection?: ResponseInspection;
}

export interface RequestInspection {
  payloadType: 'JSON' | 'FORM_ENCODED';
  usernameField: FieldIdentifier;
  passwordField: FieldIdentifier;
}

export interface ResponseInspection {
  statusCode?: ResponseInspectionStatusCode;
  header?: ResponseInspectionHeader;
  bodyContains?: ResponseInspectionBodyContains;
  json?: ResponseInspectionJson;
}

export interface ResponseInspectionStatusCode {
  successCodes: number[];
  failureCodes: number[];
}

export interface ResponseInspectionHeader {
  name: string;
  successValues: string[];
  failureValues: string[];
}

export interface ResponseInspectionBodyContains {
  successStrings: string[];
  failureStrings: string[];
}

export interface ResponseInspectionJson {
  identifier: string;
  successValues: string[];
  failureValues: string[];
}

export interface RuleActionOverride {
  name: string;
  actionToUse: Action;
}

export interface RuleGroupReferenceStatement {
  arn: string;
  excludedRules?: ExcludedRule[];
  ruleActionOverrides?: RuleActionOverride[];
}

export interface LabelMatchStatement {
  scope: 'LABEL' | 'NAMESPACE';
  key: string;
}

// ============================================================================
// Field Matching Types
// ============================================================================

export type FieldToMatchType =
  | 'URI_PATH'
  | 'QUERY_STRING'
  | 'HEADER'
  | 'METHOD'
  | 'BODY'
  | 'JSON_BODY'
  | 'SINGLE_QUERY_ARG'
  | 'ALL_QUERY_ARGS'
  | 'COOKIES'
  | 'SINGLE_HEADER';

export interface FieldToMatch {
  type?: FieldToMatchType;
  uriPath?: Record<string, never>;
  queryString?: Record<string, never>;
  singleHeader?: SingleHeader;
  singleQueryArgument?: SingleQueryArgument;
  allQueryArguments?: Record<string, never>;
  body?: BodyField;
  method?: Record<string, never>;
  jsonBody?: JsonBodyField;
  headers?: HeadersField;
  cookies?: CookiesField;
}

export interface SingleHeader {
  name: string;
}

export interface SingleQueryArgument {
  name: string;
}

export interface BodyField {
  oversizeHandling?: OversizeHandling;
}

export interface JsonBodyField {
  matchPattern: JsonMatchPattern;
  matchScope: 'ALL' | 'KEY' | 'VALUE';
  invalidFallbackBehavior?: 'MATCH' | 'NO_MATCH' | 'EVALUATE_AS_STRING';
  oversizeHandling?: OversizeHandling;
}

export interface JsonMatchPattern {
  all?: Record<string, never>;
  includedPaths?: string[];
}

export interface HeadersField {
  matchPattern: HeaderMatchPattern;
  matchScope: 'ALL' | 'KEY' | 'VALUE';
  oversizeHandling: OversizeHandling;
}

export interface HeaderMatchPattern {
  all?: Record<string, never>;
  includedHeaders?: string[];
  excludedHeaders?: string[];
}

export interface CookiesField {
  matchPattern: CookieMatchPattern;
  matchScope: 'ALL' | 'KEY' | 'VALUE';
  oversizeHandling: OversizeHandling;
}

export interface CookieMatchPattern {
  all?: Record<string, never>;
  includedCookies?: string[];
  excludedCookies?: string[];
}

export type OversizeHandling = 'CONTINUE' | 'MATCH' | 'NO_MATCH';

export interface ForwardedIPConfig {
  headerName: string;
  fallbackBehavior: 'MATCH' | 'NO_MATCH';
}

export interface IPSetForwardedIPConfig {
  headerName: string;
  fallbackBehavior: 'MATCH' | 'NO_MATCH';
  position: 'FIRST' | 'LAST' | 'ANY';
}

// ============================================================================
// Text Transformation Types
// ============================================================================

export interface TextTransformation {
  priority: number;
  type: TransformationType;
}

export type TransformationType =
  | 'NONE'
  | 'COMPRESS_WHITE_SPACE'
  | 'HTML_ENTITY_DECODE'
  | 'LOWERCASE'
  | 'CMD_LINE'
  | 'URL_DECODE'
  | 'BASE64_DECODE'
  | 'HEX_DECODE'
  | 'MD5'
  | 'REPLACE_COMMENTS'
  | 'ESCAPE_SEQ_DECODE'
  | 'SQL_HEX_DECODE'
  | 'CSS_DECODE'
  | 'JS_DECODE'
  | 'NORMALIZE_PATH'
  | 'NORMALIZE_PATH_WIN'
  | 'REMOVE_NULLS'
  | 'REPLACE_NULLS'
  | 'BASE64_DECODE_EXT'
  | 'URL_DECODE_UNI'
  | 'UTF8_TO_UNICODE';

// ============================================================================
// Application State and Results Types (Task 2.2)
// ============================================================================

// Test Payload Types (Requirements 3.1-3.6)
export interface TestPayload {
  uri: string;
  queryParams: Record<string, string>;
  headers: Record<string, string>;
  body: string;
  method: string;
  sourceIp?: string;
}

// Evaluation Result Types (Requirements 4.1-4.6)
export interface EvaluationResult {
  rule: Rule;
  matched: boolean;
  action: 'ALLOW' | 'BLOCK' | 'COUNT' | 'CAPTCHA' | 'CHALLENGE';
  matchedStatements: StatementMatch[];
  priority: number;
}

export interface StatementMatch {
  statementType: string;
  fieldMatched: string;
  originalValue: string;
  transformedValue: string;
  matchDetails: string;
}

// Parse Result Types
export interface ParseResult {
  success: boolean;
  resources: WAFResource[];
  errors: ParseError[];
  warnings?: IntrinsicFunctionWarning[];
}

export interface IntrinsicFunctionWarning {
  type: 'Ref' | 'GetAtt' | 'Sub' | 'Join' | 'Other';
  reference: string;
  message: string;
  location: string;
}

export interface ParseError {
  message: string;
  line?: number;
  column?: number;
  location?: string;
}

// Validation Result Types
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'ERROR' | 'WARNING';
}

// Best Practice Analysis Types (Requirements 6.1-6.10)
export interface AnalysisResult {
  violations: Violation[];
  warnings: Warning[];
  suggestions: Suggestion[];
  totalWCU: number;
}

export interface Violation {
  severity: 'ERROR' | 'WARNING' | 'INFO';
  ruleId: string;
  violationType: ViolationType;
  description: string;
  location: string;
  suggestion: string;
}

export type ViolationType =
  | 'NOT_IN_OR_STATEMENT'
  | 'EXCESSIVE_TEXT_TRANSFORMATIONS'
  | 'OVERLY_BROAD_PATTERN'
  | 'INEFFICIENT_RULE_ORDER'
  | 'UNSCOPED_NOT_STATEMENT'
  | 'COUNT_WITHOUT_MONITORING'
  | 'MISSING_RATE_LIMIT'
  | 'DUPLICATE_RULES'
  | 'WCU_LIMIT_EXCEEDED'
  | 'MISSING_SCOPE_DOWN';

export interface Warning {
  ruleId: string;
  message: string;
  details?: string;
}

export interface Suggestion {
  ruleId: string;
  type: 'OPTIMIZATION' | 'CORRECTNESS' | 'SECURITY' | 'PERFORMANCE';
  message: string;
  example?: string;
}

// WCU Calculation Types
export interface WCUBreakdown {
  totalWCU: number;
  components: WCUComponent[];
}

export interface WCUComponent {
  statementType: string;
  wcu: number;
  explanation: string;
}
