// Turns MakeCode-style TypeScript/JavaScript into an async program body:
// every function becomes async, every call is awaited, every loop yields.
// This lets blocking MakeCode calls such as basic.pause() run cooperatively
// against the simulator's clock without Web Workers or SharedArrayBuffer.

function inParams(path) {
  let p = path;
  while (p && !p.isFunction()) {
    if (p.listKey === 'params' || p.key === 'params') return true;
    p = p.parentPath;
  }
  return false;
}

function asyncPlugin({ types: t }) {
  const yieldStmt = () => t.expressionStatement(t.awaitExpression(t.callExpression(t.identifier('__yield'), [])));
  return {
    visitor: {
      Function(path) { path.node.async = true; },
      CallExpression(path) {
        if (path.parentPath.isAwaitExpression()) return;
        if (inParams(path)) return;
        path.replaceWith(t.awaitExpression(path.node));
      },
      Loop(path) {
        const body = path.get('body');
        if (!body.isBlockStatement()) body.replaceWith(t.blockStatement([body.node]));
        path.get('body').unshiftContainer('body', yieldStmt());
      },
    },
  };
}

let registered = false;

export function transformProgram(source) {
  if (typeof Babel === 'undefined') throw new Error('Babel is not loaded');
  if (!registered) { Babel.registerPlugin('cutebot-async', asyncPlugin); registered = true; }
  const out = Babel.transform(source, {
    filename: 'main.ts',
    presets: [['typescript', { allExtensions: true, isTSX: false }]],
    plugins: ['cutebot-async'],
    sourceType: 'script',
    retainLines: true,
    compact: false,
    comments: false,
  });
  return out.code;
}
