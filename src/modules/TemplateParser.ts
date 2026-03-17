/* eslint-disable @typescript-eslint/no-explicit-any -- CloudFormation templates are dynamically typed YAML/JSON */
import * as yaml from 'js-yaml';
import type {
  ParseResult,
  ParseError,
  CloudFormationTemplate,
  WAFResource,
  IntrinsicFunctionWarning,
} from '../types';

/**
 * TemplateParser Module
 *
 * Parses CloudFormation templates in YAML or JSON format and extracts WAF resources.
 * Validates: Requirements 1.1, 1.2, 1.3
 */

/**
 * Parse a CloudFormation template from string content
 *
 * @param content - The template content as a string
 * @param format - The format of the template ('yaml' or 'json')
 * @returns ParseResult with success flag, resources array, and any errors
 */
export function parseTemplate(content: string, format: 'yaml' | 'json'): ParseResult {
  const errors: ParseError[] = [];

  try {
    // Parse based on format
    let template: CloudFormationTemplate;

    if (format === 'yaml') {
      template = parseYAML(content);
    } else {
      template = parseJSON(content);
    }

    // Extract WAF resources from the parsed template
    const resources = extractWAFResources(template);

    // Process intrinsic functions and collect warnings (Requirement 7.2)
    const { resources: processedResources, warnings } = processIntrinsicFunctions(resources);

    return {
      success: errors.length === 0,
      resources: processedResources,
      errors,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  } catch (error) {
    // Handle parsing errors
    const parseError = createParseError(error, format);
    errors.push(parseError);

    return {
      success: false,
      resources: [],
      errors,
    };
  }
}

/**
 * Parse YAML content into a CloudFormation template
 *
 * @param content - YAML string content
 * @returns Parsed CloudFormation template
 * @throws Error if YAML is invalid
 */
function parseYAML(content: string): CloudFormationTemplate {
  try {
    // Define custom YAML types for CloudFormation intrinsic functions
    const CFN_TAG = new yaml.Type('!', {
      kind: 'scalar',
      multi: true,
      representName: (object: any) => object.name,
      represent: (object: any) => object.value,
      instanceOf: Object,
      construct: (data: any, type?: string) => {
        // Handle CloudFormation intrinsic functions as tags
        // !Ref becomes { Ref: value }
        // !GetAtt becomes { 'Fn::GetAtt': value }
        // !Sub becomes { 'Fn::Sub': value }
        const tagName = type?.replace(/^!/, '') || '';

        if (tagName === 'Ref') {
          return { Ref: data };
        } else if (tagName === 'GetAtt') {
          return { 'Fn::GetAtt': data };
        } else if (tagName === 'Sub') {
          return { 'Fn::Sub': data };
        } else if (tagName === 'Join') {
          return { 'Fn::Join': data };
        } else if (tagName === 'Select') {
          return { 'Fn::Select': data };
        } else if (tagName === 'Split') {
          return { 'Fn::Split': data };
        } else if (tagName === 'FindInMap') {
          return { 'Fn::FindInMap': data };
        } else if (tagName === 'ImportValue') {
          return { 'Fn::ImportValue': data };
        } else if (tagName === 'If') {
          return { 'Fn::If': data };
        } else if (tagName === 'Equals') {
          return { 'Fn::Equals': data };
        } else if (tagName === 'And') {
          return { 'Fn::And': data };
        } else if (tagName === 'Or') {
          return { 'Fn::Or': data };
        } else if (tagName === 'Not') {
          return { 'Fn::Not': data };
        } else if (tagName === 'Base64') {
          return { 'Fn::Base64': data };
        } else if (tagName === 'Cidr') {
          return { 'Fn::Cidr': data };
        } else if (tagName === 'GetAZs') {
          return { 'Fn::GetAZs': data };
        }

        // Unknown tag - return as-is
        return data;
      },
    });

    const CFN_SCHEMA = yaml.CORE_SCHEMA.extend([CFN_TAG]);

    const parsed = yaml.load(content, { schema: CFN_SCHEMA });

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid YAML: template must be an object');
    }

    return parsed as CloudFormationTemplate;
  } catch (error) {
    if (error instanceof yaml.YAMLException) {
      // Enhance YAML error with location information
      throw new Error(
        `YAML syntax error at line ${error.mark?.line ?? 'unknown'}, ` +
          `column ${error.mark?.column ?? 'unknown'}: ${error.reason}`
      );
    }
    throw error;
  }
}

/**
 * Parse JSON content into a CloudFormation template
 *
 * @param content - JSON string content
 * @returns Parsed CloudFormation template
 * @throws Error if JSON is invalid
 */
function parseJSON(content: string): CloudFormationTemplate {
  try {
    const parsed = JSON.parse(content);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid JSON: template must be an object');
    }

    return parsed as CloudFormationTemplate;
  } catch (error) {
    if (error instanceof SyntaxError) {
      // Extract line/column information from JSON error message
      const match = error.message.match(/position (\d+)/);
      const position = match ? parseInt(match[1], 10) : undefined;

      let lineInfo = '';
      if (position !== undefined) {
        const lines = content.substring(0, position).split('\n');
        const line = lines.length;
        const column = lines[lines.length - 1].length + 1;
        lineInfo = ` at line ${line}, column ${column}`;
      }

      throw new Error(`JSON syntax error${lineInfo}: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Extract WAF resources from a CloudFormation template
 *
 * Finds all AWS::WAFv2::WebACL and AWS::WAFv2::RuleGroup resources
 * and extracts their rules arrays.
 *
 * Validates: Requirements 1.4, 7.3
 *
 * @param template - Parsed CloudFormation template
 * @returns Array of WAF resources with extracted rules
 */
function extractWAFResources(template: CloudFormationTemplate): WAFResource[] {
  const wafResources: WAFResource[] = [];

  // Handle templates with no Resources section (Requirement 1.4)
  if (!template.Resources || typeof template.Resources !== 'object') {
    return wafResources;
  }

  // Iterate through all resources in the template (Requirement 7.3)
  for (const [logicalId, resource] of Object.entries(template.Resources)) {
    // Check if this is a WAF resource
    if (resource.Type === 'AWS::WAFv2::WebACL' || resource.Type === 'AWS::WAFv2::RuleGroup') {
      // Extract the resource with its properties (handle missing Properties)
      wafResources.push({
        logicalId,
        type: resource.Type as 'AWS::WAFv2::WebACL' | 'AWS::WAFv2::RuleGroup',
        properties: (resource.Properties || {}) as any,
      });
    }
  }

  return wafResources;
}

/**
 * Create a ParseError from a caught error
 *
 * @param error - The caught error
 * @param format - The format being parsed
 * @returns ParseError object with descriptive message
 */
function createParseError(error: unknown, format: string): ParseError {
  if (error instanceof Error) {
    // Extract line and column from error message if available
    const lineMatch = error.message.match(/line (\d+)/);
    const columnMatch = error.message.match(/column (\d+)/);

    return {
      message: error.message,
      line: lineMatch ? parseInt(lineMatch[1], 10) : undefined,
      column: columnMatch ? parseInt(columnMatch[1], 10) : undefined,
      location: format.toUpperCase(),
    };
  }

  return {
    message: `Unknown error parsing ${format.toUpperCase()} template`,
    location: format.toUpperCase(),
  };
}

/**
 * Intrinsic function handling utilities
 * Validates: Requirement 7.2
 */

/**
 * Resolve CloudFormation intrinsic functions in a value
 *
 * Detects and handles Ref, Fn::GetAtt, Fn::Sub, Fn::Join functions.
 * Returns warnings for unresolved references and provides placeholder values.
 *
 * Validates: Requirement 7.2
 *
 * @param value - The value that may contain intrinsic functions
 * @param location - Location context for warning messages
 * @param warnings - Array to collect warnings
 * @returns Resolved value with placeholders for intrinsic functions
 */
export function resolveIntrinsicFunctions(
  value: any,
  location: string,
  warnings: IntrinsicFunctionWarning[]
): any {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return value;
  }

  // Handle primitive types
  if (typeof value !== 'object') {
    return value;
  }

  // Handle arrays - recursively resolve each element
  if (Array.isArray(value)) {
    return value.map((item, index) =>
      resolveIntrinsicFunctions(item, `${location}[${index}]`, warnings)
    );
  }

  // Handle objects - check for intrinsic functions
  const keys = Object.keys(value);

  // Detect Ref function
  if (keys.length === 1 && keys[0] === 'Ref') {
    const refName = value.Ref;
    warnings.push({
      type: 'Ref',
      reference: refName,
      message: `Unresolved reference to parameter or resource: ${refName}`,
      location,
    });
    return `\${${refName}}`; // Placeholder value
  }

  // Detect Fn::GetAtt function
  if (keys.length === 1 && keys[0] === 'Fn::GetAtt') {
    const getAttValue = value['Fn::GetAtt'];
    let reference: string;

    // GetAtt can be array [LogicalId, AttributeName] or string "LogicalId.AttributeName"
    if (Array.isArray(getAttValue)) {
      reference = getAttValue.join('.');
    } else {
      reference = String(getAttValue);
    }

    warnings.push({
      type: 'GetAtt',
      reference,
      message: `Unresolved attribute reference: ${reference}`,
      location,
    });
    return `\${${reference}}`; // Placeholder value
  }

  // Detect Fn::Sub function
  if (keys.length === 1 && keys[0] === 'Fn::Sub') {
    const subValue = value['Fn::Sub'];
    let template: string;

    // Sub can be string or array [template, variables]
    if (Array.isArray(subValue)) {
      template = subValue[0];
    } else {
      template = String(subValue);
    }

    // Extract variable references from template
    const variableMatches = template.match(/\$\{[^}]+\}/g) || [];
    const variables = variableMatches.map((v) => v.slice(2, -1));

    warnings.push({
      type: 'Sub',
      reference: variables.join(', '),
      message: `Unresolved string substitution with variables: ${variables.join(', ')}`,
      location,
    });
    return template; // Return template as-is with ${} placeholders
  }

  // Detect Fn::Join function
  if (keys.length === 1 && keys[0] === 'Fn::Join') {
    const joinValue = value['Fn::Join'];

    if (Array.isArray(joinValue) && joinValue.length === 2) {
      const delimiter = joinValue[0];
      const values = joinValue[1];

      // Recursively resolve values in the join array
      const resolvedValues = Array.isArray(values)
        ? values.map((v, i) =>
            resolveIntrinsicFunctions(v, `${location}.Fn::Join[1][${i}]`, warnings)
          )
        : [values];

      warnings.push({
        type: 'Join',
        reference: `Join with delimiter "${delimiter}"`,
        message: `Unresolved join operation with ${resolvedValues.length} values`,
        location,
      });

      // Return joined string with resolved values
      return resolvedValues.join(String(delimiter));
    }
  }

  // Detect other intrinsic functions (Fn::Select, Fn::Split, etc.)
  const intrinsicFunctions = [
    'Fn::Select',
    'Fn::Split',
    'Fn::FindInMap',
    'Fn::ImportValue',
    'Fn::If',
    'Fn::Equals',
    'Fn::And',
    'Fn::Or',
    'Fn::Not',
    'Fn::Base64',
    'Fn::Cidr',
    'Fn::GetAZs',
    'Fn::Transform',
  ];

  for (const fn of intrinsicFunctions) {
    if (keys.length === 1 && keys[0] === fn) {
      warnings.push({
        type: 'Other',
        reference: fn,
        message: `Unresolved intrinsic function: ${fn}`,
        location,
      });
      return `\${${fn}}`; // Generic placeholder
    }
  }

  // Regular object - recursively resolve all properties
  const resolved: any = {};
  for (const key of keys) {
    resolved[key] = resolveIntrinsicFunctions(value[key], `${location}.${key}`, warnings);
  }
  return resolved;
}

/**
 * Process WAF resources to resolve intrinsic functions
 *
 * @param resources - Array of WAF resources
 * @returns Object with processed resources and warnings
 */
export function processIntrinsicFunctions(resources: WAFResource[]): {
  resources: WAFResource[];
  warnings: IntrinsicFunctionWarning[];
} {
  const warnings: IntrinsicFunctionWarning[] = [];

  const processedResources = resources.map((resource) => {
    const resolvedProperties = resolveIntrinsicFunctions(
      resource.properties,
      `Resources.${resource.logicalId}.Properties`,
      warnings
    );

    return {
      ...resource,
      properties: resolvedProperties,
    };
  });

  return {
    resources: processedResources,
    warnings,
  };
}
