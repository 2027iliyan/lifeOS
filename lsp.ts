/**
 * ZortScript Language Server
 * Minimal LSP providing syntax highlighting support, autocomplete, and hover.
 * Run: node dist/lsp.js --stdio
 */
import {
  createConnection,
  TextDocuments,
  ProposedFeatures,
  InitializeParams,
  TextDocumentSyncKind,
  CompletionItem,
  CompletionItemKind,
  Hover,
  MarkupKind
} from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';

// ZortScript keywords and built-ins
const KEYWORDS = [
  'fn', 'let', 'return', 'if', 'else', 'while', 'for', 'break', 'continue',
  'i32', 'f64', 'bool', 'void'
];

const BUILTINS = [
  { name: 'add', detail: 'fn add(a: i32, b: i32) -> i32', doc: 'Adds two integers.' },
  { name: 'mul', detail: 'fn mul(a: i32, b: i32) -> i32', doc: 'Multiplies two integers.' },
  { name: 'print', detail: 'fn print(val: i32) -> void', doc: 'Prints a value to the console.' },
  { name: 'sqrt', detail: 'fn sqrt(x: f64) -> f64', doc: 'Returns the square root.' },
];

// Create a connection for the server
const connection = createConnection(ProposedFeatures.all);

// Create a simple text document manager
const documents: TextDocuments<TextDocument> = new TextDocuments(TextDocument);

connection.onInitialize((params: InitializeParams) => {
  return {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      completionProvider: {
        resolveProvider: true,
        triggerCharacters: ['.', ':']
      },
      hoverProvider: true,
    },
  };
});

connection.onInitialized(() => {
  console.log('ZortScript LSP initialized.');
});

// Autocomplete
connection.onCompletion((params): CompletionItem[] => {
  const items: CompletionItem[] = [];

  KEYWORDS.forEach((kw) => {
    items.push({
      label: kw,
      kind: CompletionItemKind.Keyword,
      data: { type: 'keyword' },
    });
  });

  BUILTINS.forEach((b) => {
    items.push({
      label: b.name,
      kind: CompletionItemKind.Function,
      detail: b.detail,
      documentation: {
        kind: MarkupKind.Markdown,
        value: b.doc,
      },
      data: { type: 'builtin' },
    });
  });

  return items;
});

connection.onCompletionResolve((item: CompletionItem): CompletionItem => {
  if (item.data?.type === 'builtin') {
    item.detail = BUILTINS.find((b) => b.name === item.label)?.detail;
  }
  return item;
});

// Hover
connection.onHover((params): Hover | null => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const position = params.position;
  const line = doc.getText().split('\n')[position.line] || '';
  const word = line.slice(position.character).match(/^[a-zA-Z_]\w*/)?.[0];
  if (!word) return null;

  const builtin = BUILTINS.find((b) => b.name === word);
  if (builtin) {
    return {
      contents: {
        kind: MarkupKind.Markdown,
        value: `**${builtin.name}**\n\n\`\`\`zort\n${builtin.detail}\n\`\`\`\n\n${builtin.doc}`,
      },
    };
  }

  return null;
});

// Start
documents.listen(connection);
connection.listen();
