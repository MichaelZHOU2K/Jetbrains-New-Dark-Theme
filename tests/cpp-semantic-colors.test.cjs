const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const theme = JSON.parse(readFileSync(join(__dirname, '..', 'themes', 'Clion_Dark.json'), 'utf8'));

function resolveStyle(type, modifiers, language) {
  const result = {};
  const scores = {};
  for (const [selector, value] of Object.entries(theme.semanticTokenColors)) {
    const [token, selectorLanguage] = selector.split(':');
    const [selectorType, ...selectorModifiers] = token.split('.');
    if (selectorType !== type || (selectorLanguage && selectorLanguage !== language) ||
        !selectorModifiers.every(modifier => modifiers.includes(modifier))) continue;

    // VS Code scores type, modifiers, and language separately for each style property.
    const score = 100 + selectorModifiers.length * 100 + (selectorLanguage ? 10 : 0);
    const style = typeof value === 'string' ? { foreground: value } : value;
    for (const [property, setting] of Object.entries(style)) {
      if (score >= (scores[property] ?? -1)) {
        result[property] = setting;
        scores[property] = score;
      }
    }
  }
  return result;
}

test('C++ readonly local variables are plain, unlike global constants', () => {
  assert.deepEqual(resolveStyle('variable', ['readonly', 'functionScope'], 'cpp'), {
    foreground: '#bcbec4',
    italic: false,
    underline: false,
  });
  assert.deepEqual(resolveStyle('variable', ['readonly', 'globalScope'], 'cpp'), {
    foreground: '#c77dbb',
    italic: true,
    underline: false,
  });
  assert.deepEqual(resolveStyle('variable', ['readonly', 'functionScope'], 'c'), {
    foreground: '#c77dbb',
    italic: true,
  });
});

test('C++ static members and methods do not inherit generic italic styling', () => {
  assert.deepEqual(resolveStyle('variable', ['static', 'classScope'], 'cpp'), {
    foreground: '#9373a5',
    italic: false,
    underline: false,
  });
  assert.deepEqual(resolveStyle('function', ['static', 'classScope'], 'cpp'), {
    foreground: '#bcbec4',
    italic: false,
  });
  assert.deepEqual(resolveStyle('function', ['static', 'classScope', 'declaration'], 'cpp'), {
    foreground: '#56a8f5',
    italic: false,
  });
});

test('C++ local variables and parameters do not inherit reassignment underlines', () => {
  for (const type of ['variable', 'parameter']) {
    assert.deepEqual(resolveStyle(type, ['modification'], 'cpp'), {
      foreground: '#bcbec4',
      underline: false,
    });
    assert.deepEqual(resolveStyle(type, ['modification'], 'c'), {
      foreground: '#bcbec4',
      underline: true,
    });
  }
});
