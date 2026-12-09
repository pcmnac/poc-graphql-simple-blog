import { GraphQLError, Kind } from 'graphql';

const INTROSPECTION_FIELDS = new Set(['__schema', '__type']);

function selectionDepth(selectionSet, fragments, visiting) {
  let max = 0;
  for (const selection of selectionSet?.selections ?? []) {
    let depth = 0;
    if (selection.kind === Kind.FIELD) {
      if (INTROSPECTION_FIELDS.has(selection.name.value)) continue;
      depth = 1 + selectionDepth(selection.selectionSet, fragments, visiting);
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      depth = selectionDepth(selection.selectionSet, fragments, visiting);
    } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const name = selection.name.value;
      const fragment = fragments.get(name);
      if (fragment && !visiting.has(name)) {
        visiting.add(name);
        depth = selectionDepth(fragment.selectionSet, fragments, visiting);
        visiting.delete(name);
      }
    }
    max = Math.max(max, depth);
  }
  return max;
}

/**
 * Validation rule that rejects operations nested deeper than `maxDepth` fields (fragments included).
 * The schema is cyclic (Post.comments.post.comments...), so without a limit a tiny query can fan out
 * into an enormous number of upstream requests. Introspection fields are not counted.
 */
export function depthLimit(maxDepth) {
  return (context) => {
    const fragments = new Map(
      context
        .getDocument()
        .definitions.filter(
          (definition) => definition.kind === Kind.FRAGMENT_DEFINITION,
        )
        .map((definition) => [definition.name.value, definition]),
    );
    return {
      OperationDefinition(node) {
        const depth = selectionDepth(node.selectionSet, fragments, new Set());
        if (depth > maxDepth) {
          context.reportError(
            new GraphQLError(
              `Query depth ${depth} exceeds the maximum allowed depth of ${maxDepth}`,
              {
                nodes: [node],
                extensions: { code: 'QUERY_TOO_DEEP' },
              },
            ),
          );
        }
      },
    };
  };
}
