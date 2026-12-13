/**
 * ZortScript Compiler
 * Translates .zort source code to WAT (WebAssembly Text Format),
 * then uses wabt to compile to WASM.
 * 
 * Usage: node dist/compiler.js <file.zort>
 */
import * as fs from 'fs';
import * as path from 'path';

// Minimal lexer and parser for demonstration
export interface ZortAST {
  type: 'Function';
  name: string;
  params: { name: string; type: string }[];
  returnType: string;
  body: ZortAST[];
}

/**
 * A very simple parser. In reality, use a robust parser like chevrotain.
 * This parses a simple function: fn add(a: i32, b: i32) -> i32 { return a + b; }
 */
export function parseZort(source: string): ZortAST {
  // For brevity, this uses regex. A real parser is required.
  const fnMatch = source.match(/fn\s+(\w+)\s*\(([^)]*)\)\s*->\s*(\w+)\s*\{([^}]*)\}/);
  if (!fnMatch) throw new Error('Invalid ZortScript syntax');

  const [, name, paramsStr, returnType, bodyStr] = fnMatch;
  const params = paramsStr.split(',').map(p => {
    const [paramName, paramType] = p.trim().split(':');
    return { name: paramName.trim(), type: paramType.trim() };
  });

  // For simplicity, we don't parse the body into AST; just keep it as a string.
  const body = [{ type: 'Return', value: bodyStr.trim() }] as any;

  return { type: 'Function', name, params, returnType, body };
}

/**
 * Generate WAT from AST.
 */
export function generateWAT(ast: ZortAST): string {
  let wat = '(module\n';

  // Define the function
  wat += `  (func $${ast.name} `;
  ast.params.forEach(p => {
    wat += `(param $${p.name} ${p.type}) `;
  });
  wat += `(result ${ast.returnType})\n`;

  // For simplicity, we assume body is a simple return statement with a binary op.
  // e.g., return a + b;
  const returnMatch = ast.body[0].value.match(/(\w+)\s*([+\-*/])\s*(\w+)/);
  if (returnMatch) {
    const [, left, op, right] = returnMatch;
    wat += `    local.get $${left}\n`;
    wat += `    local.get $${right}\n`;
    switch (op) {
      case '+': wat += '    i32.add\n'; break;
      case '-': wat += '    i32.sub\n'; break;
      case '*': wat += '    i32.mul\n'; break;
      case '/': wat += '    i32.div_s\n'; break;
    }
  } else {
    // Just return the value (e.g., return a;)
    wat += `    local.get $${ast.body[0].value}\n`;
  }

  wat += '  )\n';
  wat += `  (export "${ast.name}" (func $${ast.name}))\n`;
  wat += ')\n';

  return wat;
}

// Example usage
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error('Usage: zort-compile <file.zort>');
    process.exit(1);
  }

  const filePath = args[0];
  const source = fs.readFileSync(filePath, 'utf-8');
  const ast = parseZort(source);
  const wat = generateWAT(ast);

  const outputPath = path.join(path.dirname(filePath), path.basename(filePath, '.zort') + '.wat');
  fs.writeFileSync(outputPath, wat);
  console.log(`Generated WAT: ${outputPath}`);

  // To compile WAT to WASM, you need `wat2wasm` from WABT:
  // wat2wasm output.wat -o output.wasm
}
