/* eslint-disable @typescript-eslint/no-explicit-any -- Test assertions require dynamic property access */
import { describe, it, expect } from '@jest/globals';
import { parseTemplate } from '../modules/TemplateParser';

describe('TemplateParser', () => {
  describe('YAML Parsing', () => {
    it('should successfully parse valid YAML CloudFormation template', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Description: Test WAF Template
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: TestWebACL
      Scope: REGIONAL
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.resources).toBeDefined();
    });

    it('should return descriptive error for invalid YAML syntax', () => {
      const invalidYaml = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL
    Type: AWS::WAFv2::WebACL
`;

      const result = parseTemplate(invalidYaml, 'yaml');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('YAML syntax error');
      expect(result.errors[0].line).toBeDefined();
      expect(result.errors[0].location).toBe('YAML');
    });

    it('should handle YAML with missing colon', () => {
      const invalidYaml = `
Resources
  MyWebACL:
    Type: AWS::WAFv2::WebACL
`;

      const result = parseTemplate(invalidYaml, 'yaml');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('syntax error');
    });

    it('should handle empty YAML content', () => {
      const result = parseTemplate('', 'yaml');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle YAML with only whitespace', () => {
      const result = parseTemplate('   \n  \n  ', 'yaml');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('JSON Parsing', () => {
    it('should successfully parse valid JSON CloudFormation template', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Description: 'Test WAF Template',
        Resources: {
          MyWebACL: {
            Type: 'AWS::WAFv2::WebACL',
            Properties: {
              Name: 'TestWebACL',
              Scope: 'REGIONAL',
            },
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.resources).toBeDefined();
    });

    it('should return descriptive error for invalid JSON syntax', () => {
      const invalidJson = `{
  "Resources": {
    "MyWebACL": {
      "Type": "AWS::WAFv2::WebACL",
    }
  }
}`;

      const result = parseTemplate(invalidJson, 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('JSON syntax error');
      expect(result.errors[0].location).toBe('JSON');
    });

    it('should handle JSON with trailing comma', () => {
      const invalidJson = `{
  "Resources": {
    "MyWebACL": {
      "Type": "AWS::WAFv2::WebACL",
    },
  }
}`;

      const result = parseTemplate(invalidJson, 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle JSON with missing closing brace', () => {
      const invalidJson = `{
  "Resources": {
    "MyWebACL": {
      "Type": "AWS::WAFv2::WebACL"
    }
  }`;

      const result = parseTemplate(invalidJson, 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle empty JSON content', () => {
      const result = parseTemplate('', 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle JSON with only whitespace', () => {
      const result = parseTemplate('   \n  \n  ', 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('Error Handling', () => {
    it('should include line and column information in YAML errors', () => {
      const invalidYaml = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: [unclosed array
`;

      const result = parseTemplate(invalidYaml, 'yaml');

      expect(result.success).toBe(false);
      expect(result.errors[0].line).toBeDefined();
      expect(result.errors[0].column).toBeDefined();
    });

    it('should include line information in JSON errors when possible', () => {
      const invalidJson = `{
  "Resources": {
    "MyWebACL": {
      "Type": "AWS::WAFv2::WebACL"
      "Name": "Test"
    }
  }
}`;

      const result = parseTemplate(invalidJson, 'json');

      expect(result.success).toBe(false);
      expect(result.errors[0].message).toContain('syntax error');
    });

    it('should handle non-object YAML content', () => {
      const result = parseTemplate('just a string', 'yaml');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('must be an object');
    });

    it('should handle non-object JSON content', () => {
      const result = parseTemplate('"just a string"', 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('must be an object');
    });

    it('should handle JSON array instead of object', () => {
      const result = parseTemplate('[]', 'json');

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('Template Structure', () => {
    it('should parse template with no Resources section', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Description: Template without resources
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(0);
    });

    it('should parse template with empty Resources section', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {},
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(0);
    });

    it('should parse complex nested YAML structure', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: TestWebACL
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules:
        - Name: Rule1
          Priority: 0
          Statement:
            ByteMatchStatement:
              SearchString: test
              FieldToMatch:
                UriPath: {}
              TextTransformations:
                - Priority: 0
                  Type: NONE
              PositionalConstraint: CONTAINS
          Action:
            Block: {}
          VisibilityConfig:
            SampledRequestsEnabled: true
            CloudWatchMetricsEnabled: true
            MetricName: Rule1Metric
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should parse complex nested JSON structure', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyWebACL: {
            Type: 'AWS::WAFv2::WebACL',
            Properties: {
              Name: 'TestWebACL',
              Scope: 'REGIONAL',
              DefaultAction: {
                Allow: {},
              },
              Rules: [
                {
                  Name: 'Rule1',
                  Priority: 0,
                  Statement: {
                    ByteMatchStatement: {
                      SearchString: 'test',
                      FieldToMatch: {
                        UriPath: {},
                      },
                      TextTransformations: [
                        {
                          Priority: 0,
                          Type: 'NONE',
                        },
                      ],
                      PositionalConstraint: 'CONTAINS',
                    },
                  },
                  Action: {
                    Block: {},
                  },
                  VisibilityConfig: {
                    SampledRequestsEnabled: true,
                    CloudWatchMetricsEnabled: true,
                    MetricName: 'Rule1Metric',
                  },
                },
              ],
            },
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Special Characters and Encoding', () => {
    it('should handle YAML with special characters', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: "Test-WebACL_123"
      Description: "WAF with special chars: @#$%"
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
    });

    it('should handle JSON with escaped characters', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyWebACL: {
            Type: 'AWS::WAFv2::WebACL',
            Properties: {
              Name: 'Test\nWebACL',
              Description: 'WAF with "quotes" and \\backslashes\\',
            },
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
    });

    it('should handle YAML with unicode characters', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: "Test-WebACL-🔒"
      Description: "Unicode: 你好"
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
    });
  });

  describe('WAF Resource Extraction', () => {
    it('should extract WebACL resources from template', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: TestWebACL
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].logicalId).toBe('MyWebACL');
      expect(result.resources[0].type).toBe('AWS::WAFv2::WebACL');
      expect(result.resources[0].properties).toHaveProperty('Name', 'TestWebACL');
    });

    it('should extract RuleGroup resources from template', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyRuleGroup: {
            Type: 'AWS::WAFv2::RuleGroup',
            Properties: {
              Name: 'TestRuleGroup',
              Scope: 'REGIONAL',
              Capacity: 100,
              Rules: [],
            },
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].logicalId).toBe('MyRuleGroup');
      expect(result.resources[0].type).toBe('AWS::WAFv2::RuleGroup');
      expect(result.resources[0].properties).toHaveProperty('Name', 'TestRuleGroup');
    });

    it('should extract multiple WAF resources from template', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  WebACL1:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: WebACL1
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
  RuleGroup1:
    Type: AWS::WAFv2::RuleGroup
    Properties:
      Name: RuleGroup1
      Scope: REGIONAL
      Capacity: 50
      Rules: []
  WebACL2:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: WebACL2
      Scope: CLOUDFRONT
      DefaultAction:
        Block: {}
      Rules: []
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(3);
      expect(result.resources[0].logicalId).toBe('WebACL1');
      expect(result.resources[1].logicalId).toBe('RuleGroup1');
      expect(result.resources[2].logicalId).toBe('WebACL2');
    });

    it('should return empty array for template with no WAF resources', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyBucket: {
            Type: 'AWS::S3::Bucket',
            Properties: {
              BucketName: 'test-bucket',
            },
          },
          MyFunction: {
            Type: 'AWS::Lambda::Function',
            Properties: {
              FunctionName: 'test-function',
            },
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(0);
    });

    it('should handle template with mixed WAF and non-WAF resources', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyBucket:
    Type: AWS::S3::Bucket
    Properties:
      BucketName: test-bucket
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: TestWebACL
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
  MyFunction:
    Type: AWS::Lambda::Function
    Properties:
      FunctionName: test-function
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].logicalId).toBe('MyWebACL');
      expect(result.resources[0].type).toBe('AWS::WAFv2::WebACL');
    });

    it('should extract rules array from WebACL properties', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyWebACL: {
            Type: 'AWS::WAFv2::WebACL',
            Properties: {
              Name: 'TestWebACL',
              Scope: 'REGIONAL',
              DefaultAction: {
                Allow: {},
              },
              Rules: [
                {
                  Name: 'Rule1',
                  Priority: 0,
                  Statement: {
                    ByteMatchStatement: {
                      SearchString: 'test',
                      FieldToMatch: {
                        UriPath: {},
                      },
                      TextTransformations: [
                        {
                          Priority: 0,
                          Type: 'NONE',
                        },
                      ],
                      PositionalConstraint: 'CONTAINS',
                    },
                  },
                  Action: {
                    Block: {},
                  },
                  VisibilityConfig: {
                    SampledRequestsEnabled: true,
                    CloudWatchMetricsEnabled: true,
                    MetricName: 'Rule1Metric',
                  },
                },
              ],
            },
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);

      const properties = result.resources[0].properties as any;
      expect(properties).toHaveProperty('Rules');
      expect(Array.isArray(properties.Rules)).toBe(true);
      expect(properties.Rules).toHaveLength(1);
      expect(properties.Rules[0]).toHaveProperty('Name', 'Rule1');
    });

    it('should extract rules array from RuleGroup properties', () => {
      const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyRuleGroup:
    Type: AWS::WAFv2::RuleGroup
    Properties:
      Name: TestRuleGroup
      Scope: REGIONAL
      Capacity: 100
      Rules:
        - Name: Rule1
          Priority: 0
          Statement:
            ByteMatchStatement:
              SearchString: test
              FieldToMatch:
                UriPath: {}
              TextTransformations:
                - Priority: 0
                  Type: NONE
              PositionalConstraint: CONTAINS
          Action:
            Block: {}
          VisibilityConfig:
            SampledRequestsEnabled: true
            CloudWatchMetricsEnabled: true
            MetricName: Rule1Metric
`;

      const result = parseTemplate(yamlContent, 'yaml');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);

      const properties = result.resources[0].properties as any;
      expect(properties).toHaveProperty('Rules');
      expect(Array.isArray(properties.Rules)).toBe(true);
      expect(properties.Rules).toHaveLength(1);
    });

    it('should handle WAF resource with empty properties', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyWebACL: {
            Type: 'AWS::WAFv2::WebACL',
            Properties: {},
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].properties).toBeDefined();
    });

    it('should handle WAF resource with missing Properties field', () => {
      const jsonContent = JSON.stringify({
        AWSTemplateFormatVersion: '2010-09-09',
        Resources: {
          MyWebACL: {
            Type: 'AWS::WAFv2::WebACL',
          },
        },
      });

      const result = parseTemplate(jsonContent, 'json');

      expect(result.success).toBe(true);
      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].properties).toBeDefined();
    });
  });
});

describe('CloudFormation Intrinsic Functions (Requirement 7.2)', () => {
  it('should detect and warn about Ref function', () => {
    const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Parameters:
  WebACLName:
    Type: String
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name:
        Ref: WebACLName
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
`;

    const result = parseTemplate(yamlContent, 'yaml');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.length).toBeGreaterThan(0);
    expect(result.warnings!.some((w) => w.type === 'Ref')).toBe(true);
    expect(result.warnings!.some((w) => w.reference === 'WebACLName')).toBe(true);

    // Verify placeholder value is used
    const properties = result.resources[0].properties as any;
    expect(properties.Name).toBe('${WebACLName}');
  });

  it('should detect and warn about Fn::GetAtt function', () => {
    const jsonContent = JSON.stringify({
      AWSTemplateFormatVersion: '2010-09-09',
      Resources: {
        MyIPSet: {
          Type: 'AWS::WAFv2::IPSet',
          Properties: {
            Name: 'TestIPSet',
          },
        },
        MyWebACL: {
          Type: 'AWS::WAFv2::WebACL',
          Properties: {
            Name: 'TestWebACL',
            Scope: 'REGIONAL',
            DefaultAction: {
              Allow: {},
            },
            Rules: [
              {
                Name: 'IPSetRule',
                Priority: 0,
                Statement: {
                  IPSetReferenceStatement: {
                    Arn: { 'Fn::GetAtt': ['MyIPSet', 'Arn'] },
                  },
                },
                Action: {
                  Block: {},
                },
                VisibilityConfig: {
                  SampledRequestsEnabled: true,
                  CloudWatchMetricsEnabled: true,
                  MetricName: 'IPSetRuleMetric',
                },
              },
            ],
          },
        },
      },
    });

    const result = parseTemplate(jsonContent, 'json');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.some((w) => w.type === 'GetAtt')).toBe(true);
    expect(result.warnings!.some((w) => w.reference === 'MyIPSet.Arn')).toBe(true);
  });

  it('should detect and warn about Fn::Sub function', () => {
    const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name:
        Fn::Sub: '\${AWS::StackName}-WebACL'
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
      VisibilityConfig:
        SampledRequestsEnabled: true
        CloudWatchMetricsEnabled: true
        MetricName:
          Fn::Sub: '\${AWS::StackName}-Metric'
`;

    const result = parseTemplate(yamlContent, 'yaml');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.some((w) => w.type === 'Sub')).toBe(true);
    expect(result.warnings!.some((w) => w.reference.includes('AWS::StackName'))).toBe(true);
  });

  it('should detect and warn about Fn::Join function', () => {
    const jsonContent = JSON.stringify({
      AWSTemplateFormatVersion: '2010-09-09',
      Resources: {
        MyWebACL: {
          Type: 'AWS::WAFv2::WebACL',
          Properties: {
            Name: {
              'Fn::Join': ['-', ['prefix', 'webacl', 'suffix']],
            },
            Scope: 'REGIONAL',
            DefaultAction: {
              Allow: {},
            },
            Rules: [],
          },
        },
      },
    });

    const result = parseTemplate(jsonContent, 'json');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.some((w) => w.type === 'Join')).toBe(true);

    // Verify joined value is used
    const properties = result.resources[0].properties as any;
    expect(properties.Name).toBe('prefix-webacl-suffix');
  });

  it('should handle nested intrinsic functions', () => {
    const jsonContent = JSON.stringify({
      AWSTemplateFormatVersion: '2010-09-09',
      Parameters: {
        Environment: {
          Type: 'String',
        },
      },
      Resources: {
        MyWebACL: {
          Type: 'AWS::WAFv2::WebACL',
          Properties: {
            Name: {
              'Fn::Join': [
                '-',
                ['webacl', { Ref: 'Environment' }, { 'Fn::Sub': '${AWS::Region}' }],
              ],
            },
            Scope: 'REGIONAL',
            DefaultAction: {
              Allow: {},
            },
            Rules: [],
          },
        },
      },
    });

    const result = parseTemplate(jsonContent, 'json');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.length).toBeGreaterThan(1);
    expect(result.warnings!.some((w) => w.type === 'Join')).toBe(true);
    expect(result.warnings!.some((w) => w.type === 'Ref')).toBe(true);
    expect(result.warnings!.some((w) => w.type === 'Sub')).toBe(true);
  });

  it('should handle template with no intrinsic functions', () => {
    const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name: StaticWebACLName
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
`;

    const result = parseTemplate(yamlContent, 'yaml');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeUndefined();
  });

  it('should provide descriptive warning messages', () => {
    const jsonContent = JSON.stringify({
      AWSTemplateFormatVersion: '2010-09-09',
      Resources: {
        MyWebACL: {
          Type: 'AWS::WAFv2::WebACL',
          Properties: {
            Name: { Ref: 'WebACLName' },
            Scope: 'REGIONAL',
            DefaultAction: {
              Allow: {},
            },
            Rules: [],
          },
        },
      },
    });

    const result = parseTemplate(jsonContent, 'json');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings![0].message).toContain('Unresolved');
    expect(result.warnings![0].location).toContain('Resources');
    expect(result.warnings![0].location).toContain('MyWebACL');
  });

  it('should handle multiple resources with intrinsic functions', () => {
    const yamlContent = `
AWSTemplateFormatVersion: '2010-09-09'
Parameters:
  WebACLName:
    Type: String
  RuleGroupName:
    Type: String
Resources:
  MyWebACL:
    Type: AWS::WAFv2::WebACL
    Properties:
      Name:
        Ref: WebACLName
      Scope: REGIONAL
      DefaultAction:
        Allow: {}
      Rules: []
  MyRuleGroup:
    Type: AWS::WAFv2::RuleGroup
    Properties:
      Name:
        Ref: RuleGroupName
      Scope: REGIONAL
      Capacity: 100
      Rules: []
`;

    const result = parseTemplate(yamlContent, 'yaml');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.length).toBeGreaterThanOrEqual(2);
    expect(result.warnings!.some((w) => w.reference === 'WebACLName')).toBe(true);
    expect(result.warnings!.some((w) => w.reference === 'RuleGroupName')).toBe(true);
  });

  it('should handle intrinsic functions in deeply nested properties', () => {
    const jsonContent = JSON.stringify({
      AWSTemplateFormatVersion: '2010-09-09',
      Resources: {
        MyWebACL: {
          Type: 'AWS::WAFv2::WebACL',
          Properties: {
            Name: 'TestWebACL',
            Scope: 'REGIONAL',
            DefaultAction: {
              Allow: {},
            },
            Rules: [
              {
                Name: 'Rule1',
                Priority: 0,
                Statement: {
                  ByteMatchStatement: {
                    SearchString: { Ref: 'SearchPattern' },
                    FieldToMatch: {
                      UriPath: {},
                    },
                    TextTransformations: [
                      {
                        Priority: 0,
                        Type: 'NONE',
                      },
                    ],
                    PositionalConstraint: 'CONTAINS',
                  },
                },
                Action: {
                  Block: {},
                },
                VisibilityConfig: {
                  SampledRequestsEnabled: true,
                  CloudWatchMetricsEnabled: true,
                  MetricName: { 'Fn::Sub': '${AWS::StackName}-Rule1' },
                },
              },
            ],
          },
        },
      },
    });

    const result = parseTemplate(jsonContent, 'json');

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings!.some((w) => w.reference === 'SearchPattern')).toBe(true);
    expect(result.warnings!.some((w) => w.reference.includes('AWS::StackName'))).toBe(true);
  });
});
