/** Preserve the bracket notation for component-written attributes in the docs manifest. */
export function computedAttributesPlugin() {
  const computedByModule = new WeakMap();

  return {
    name: 'rc-computed-attributes',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node) || !node.name) {
        return;
      }

      const computed = new Set();

      for (const tag of ts.getJSDocTags(node)) {
        const match =
          tag.tagName.text === 'attr' &&
          typeof tag.comment === 'string' &&
          /^\[([\w-]+)\]/.exec(tag.comment);

        if (match) {
          computed.add(match[1]);
        }
      }

      if (computed.size) {
        let classes = computedByModule.get(moduleDoc);

        if (!classes) {
          classes = new Map();
          computedByModule.set(moduleDoc, classes);
        }

        classes.set(node.name.text, computed);
      }
    },
    moduleLinkPhase({ moduleDoc }) {
      const classes = computedByModule.get(moduleDoc);

      for (const declaration of moduleDoc.declarations ?? []) {
        const computed = classes?.get(declaration.name);

        for (const attribute of declaration.attributes ?? []) {
          if (computed?.has(attribute.name)) {
            attribute.computed = true;
          }
        }
      }
    },
  };
}
