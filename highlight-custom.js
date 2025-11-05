hljs.registerLanguage('javascript-custom', function(hljs) {
  const JS_KEYWORDS = {
    keyword: 'break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof new return super switch this throw try typeof var void while with yield',
    built_in: 'arguments await console Math JSON Date Promise Reflect Set Map WeakSet WeakMap Proxy Symbol Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float32Array Float64Array ArrayBuffer DataView',
    literal: 'true false null undefined',
    // ここにカスタムキーワードを追加
    'highlight-api': 'api' // 'api'という単語に'highlight-api'クラスを適用
  };

  const JSDOC_COMMENT = hljs.COMMENT(
    '\/\*\*(?!\/)',
    '\*\/',
    {
      relevance: 0,
      contains: [
        {
          begin: /(?=[^\n][\t ]*@)/,
          end: /(?=[^\n][\t ]*@|\s*$)/,
          contains: [
            {
              className: 'doctag',
              begin: /@[a-zA-Z]+/, 
              contains: [
                {
                  className: 'type',
                  begin: /{/, 
                  end: /}/,
                  excludeBegin: true,
                  excludeEnd: true
                },
                {
                  className: 'variable',
                  begin: /[a-zA-Z0-9_]+(?=\s*-)/ 
                },
                {
                  begin: /(?=[^\n][\t ]*@)/,
                  endsParent: true
                }
              ]
            }
          ]
        }
      ]
    }
  );

  const SUBST = {
    className: 'subst',
    begin: /\$\{[^}]*\}/,
    relevance: 10
  };

  const HTML_TEMPLATE = {
    className: 'template-variable',
    begin: /<[a-zA-Z0-9_]+/, 
    end: />/,
    contains: [
      {
        className: 'attr',
        begin: /[a-zA-Z0-9_]+/, 
        relevance: 0
      },
      {
        className: 'string',
        begin: /"/,
        end: /"/,
        contains: [SUBST]
      }
    ]
  };

  const CSS_TEMPLATE = {
    className: 'template-variable',
    begin: /`/, 
    end: /`/, 
    contains: [
      {
        className: 'variable',
        begin: /\$\{[^}]*\}/,
        relevance: 10
      }
    ]
  };

  const TEMPLATE_STRING = {
    className: 'string',
    begin: '`',
    end: '`',
    contains: [
      hljs.BACKSLASH_ESCAPE,
      SUBST,
      HTML_TEMPLATE,
      CSS_TEMPLATE
    ]
  };

  const REGEXP = {
    className: 'regexp',
    begin: /\//,
    end: /\/[gimuy]*/,
    illegal: /\n/,
    contains: [
      hljs.BACKSLASH_ESCAPE,
      {
        begin: /\s*\[/,
        end: /\]/,
        contains: [hljs.BACKSLASH_ESCAPE]
      }
    ]
  };

  const PARAMS = {
    className: 'params',
    begin: /\(/,
    end: /\)/,
    excludeBegin: true,
    excludeEnd: true,
    contains: [
      hljs.C_BLOCK_COMMENT_MODE,
      hljs.C_LINE_COMMENT_MODE,
      REGEXP,
      TEMPLATE_STRING
    ]
  };

  const ARGUMENTS = {
    className: 'params',
    begin: /\(/,
    end: /\)/,
    excludeBegin: true,
    excludeEnd: true,
    contains: [
      hljs.C_BLOCK_COMMENT_MODE,
      hljs.C_LINE_COMMENT_MODE,
      REGEXP,
      TEMPLATE_STRING
    ]
  };

  const FUNCTION_DEFINITION = {
    className: 'function',
    beginKeywords: 'function',
    end: /\{/, 
    excludeEnd: true,
    contains: [
      hljs.inherit(hljs.TITLE_MODE, {
        begin: /[A-Za-z$_][0-9A-Za-z$_]*/
      }),
      PARAMS
    ],
    illegal: /\s*\[|%/ 
  };

  const CLASS_DEFINITION = {
    className: 'class',
    beginKeywords: 'class',
    end: /\{/, 
    excludeEnd: true,
    contains: [
      hljs.inherit(hljs.TITLE_MODE, {
        begin: /[A-Za-z$_][0-9A-Za-z$_]*/
      }),
      {
        beginKeywords: 'extends',
        endsWithParent: true,
        illegal: /:/,
        contains: [
          hljs.inherit(hljs.TITLE_MODE, {
            begin: /[A-Za-z$_][0-9A-Za-z$_]*/
          })
        ]
      }
    ]
  };

  const METHOD_DEFINITION = {
    className: 'function',
    begin: /[A-Za-z$_][0-9A-Za-z$_]*\s*=\s*function\s*\(/,
    end: /\)/,
    excludeEnd: true,
    contains: [
      PARAMS
    ]
  };

  const PROPERTY_ACCESS = {
    className: 'property',
    begin: /(\.[A-Za-z$_][0-9A-Za-z$_]*)+/, 
    relevance: 0
  };

  return {
    name: 'JavaScript Custom',
    aliases: ['js-custom', 'jsx-custom'],
    keywords: JS_KEYWORDS,
    contains: [
      hljs.APOS_STRING_MODE,
      hljs.QUOTE_STRING_MODE,
      TEMPLATE_STRING,
      JSDOC_COMMENT,
      hljs.C_BLOCK_COMMENT_MODE,
      hljs.C_LINE_COMMENT_MODE,
      hljs.NUMBER_MODE,
      FUNCTION_DEFINITION,
      CLASS_DEFINITION,
      METHOD_DEFINITION,
      REGEXP,
      PROPERTY_ACCESS,
      {
        begin: /<(?=[A-Za-z])/, 
        end: />/,
        subLanguage: 'xml',
        contains: [
          {
            begin: /<[A-Za-z$_][0-9A-Za-z$_]*/,
            end: /\/>/,
            skip: true
          },
          {
            begin: /<[A-Za-z$_][0-9A-Za-z$_]*/,
            end: />/,
            skip: true
          }
        ]
      }
    ]
  };
});
