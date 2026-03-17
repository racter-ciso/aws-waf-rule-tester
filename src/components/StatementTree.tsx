import type { Statement, AndStatement, OrStatement, NotStatement } from '../types';

interface StatementTreeProps {
  statement: Statement;
  level?: number;
}

export function StatementTree({ statement }: StatementTreeProps) {
  const renderStatement = (stmt: Statement, lvl: number): React.ReactElement => {
    const indentPx = lvl * 24;

    // Logical operators
    if (stmt.type === 'AndStatement') {
      const andStmt = stmt as AndStatement;
      return (
        <div style={{ marginLeft: `${indentPx}px` }} className="my-2">
          <div className="font-semibold text-blue-700 mb-1">AND</div>
          <div className="border-l-2 border-blue-300 pl-2">
            {andStmt.statements.map((s, idx) => (
              <div key={idx}>{renderStatement(s, lvl + 1)}</div>
            ))}
          </div>
        </div>
      );
    }

    if (stmt.type === 'OrStatement') {
      const orStmt = stmt as OrStatement;
      return (
        <div style={{ marginLeft: `${indentPx}px` }} className="my-2">
          <div className="font-semibold text-purple-700 mb-1">OR</div>
          <div className="border-l-2 border-purple-300 pl-2">
            {orStmt.statements.map((s, idx) => (
              <div key={idx}>{renderStatement(s, lvl + 1)}</div>
            ))}
          </div>
        </div>
      );
    }

    if (stmt.type === 'NotStatement') {
      const notStmt = stmt as NotStatement;
      return (
        <div style={{ marginLeft: `${indentPx}px` }} className="my-2">
          <div className="font-semibold text-red-700 mb-1">NOT</div>
          <div className="border-l-2 border-red-300 pl-2">
            {renderStatement(notStmt.statement, lvl + 1)}
          </div>
        </div>
      );
    }

    // Leaf statements
    return (
      <div
        style={{ marginLeft: `${indentPx}px` }}
        className="my-2 p-2 bg-gray-50 rounded border border-gray-200"
      >
        <div className="font-medium text-gray-900">{stmt.type}</div>

        <>
          {/* Field to match */}
          {'fieldToMatch' in stmt &&
            stmt.fieldToMatch &&
            typeof stmt.fieldToMatch === 'object' &&
            'type' in stmt.fieldToMatch && (
              <div className="text-sm text-gray-600 mt-1">
                Field: {String(stmt.fieldToMatch.type)}
                {stmt.fieldToMatch.type === 'SingleHeader' && 'name' in stmt.fieldToMatch && (
                  <span> ({String(stmt.fieldToMatch.name)})</span>
                )}
              </div>
            )}

          {/* Text transformations */}
          {'textTransformations' in stmt &&
            Array.isArray(stmt.textTransformations) &&
            stmt.textTransformations.length > 0 && (
              <div className="text-sm text-gray-600 mt-1">
                Transformations:{' '}
                {stmt.textTransformations
                  .map((t: { type: string }) => t.type)
                  .join(' → ')}
              </div>
            )}

          {/* Search string for ByteMatch */}
          {'searchString' in stmt && typeof stmt.searchString === 'string' && (
            <div className="text-sm text-gray-600 mt-1">
              Pattern: <code className="bg-gray-200 px-1 rounded">{stmt.searchString}</code>
            </div>
          )}

          {/* Positional constraint */}
          {'positionalConstraint' in stmt && typeof stmt.positionalConstraint === 'string' && (
            <div className="text-sm text-gray-600 mt-1">Position: {stmt.positionalConstraint}</div>
          )}

          {/* Size constraint */}
          {'comparisonOperator' in stmt && typeof stmt.comparisonOperator === 'string' && (
            <div className="text-sm text-gray-600 mt-1">
              Operator: {stmt.comparisonOperator}{' '}
              {'size' in stmt && typeof stmt.size === 'number' ? stmt.size : ''}
            </div>
          )}
        </>
      </div>
    );
  };

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Statement Structure</h2>
      <div className="font-mono text-sm">{renderStatement(statement, 0)}</div>
    </div>
  );
}
