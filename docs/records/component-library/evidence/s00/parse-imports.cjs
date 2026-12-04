// Parse syntax only. Upstream source is input data and is never evaluated or written to disk.
const ts = require('../../../../../showcase/app/node_modules/typescript');
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const result = JSON.parse(input).map(({ path, text }) => {
    const imports = [];
    if (path.endsWith('.css')) {
      for (const match of text.matchAll(/@import\s+(?:url\()?['"]([^'"]+)['"]/g)) imports.push({ specifier: match[1], typeOnly: false, bindings: [] });
      return { path, imports };
    }
    if (!/\.[jt]sx?$/.test(path)) return { path, imports };
    const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const clause = node.importClause;
        const bindings = [];
        if (clause?.name) bindings.push('default');
        if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) for (const binding of clause.namedBindings.elements) if (!binding.isTypeOnly) bindings.push((binding.propertyName ?? binding.name).text);
        if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) bindings.push('*');
        const allNamedTypes = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) && clause.namedBindings.elements.length > 0 && clause.namedBindings.elements.every(x => x.isTypeOnly);
        imports.push({ specifier: node.moduleSpecifier.text, typeOnly: Boolean(node.isTypeOnly || clause?.isTypeOnly || (allNamedTypes && !clause.name)), bindings });
      }
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require')) && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) imports.push({ specifier: node.arguments[0].text, typeOnly: false, bindings: ['dynamic'] });
      ts.forEachChild(node, visit);
    }
    visit(file);
    return { path, imports };
  });
  process.stdout.write(JSON.stringify(result));
});
