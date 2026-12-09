import { GraphQLError } from 'graphql';

const LIMITS = { name: 200, body: 5000, email: 254 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function invalid(message) {
  return new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });
}

/** Validates and trims a `CommentInput` (the schema only guarantees the types, not the content). */
export function validateCommentInput({ name, body, email }) {
  const cleaned = { name: name.trim(), body: body.trim() };
  if (!cleaned.name || cleaned.name.length > LIMITS.name) {
    throw invalid(`comment.name must have 1 to ${LIMITS.name} characters`);
  }
  if (!cleaned.body || cleaned.body.length > LIMITS.body) {
    throw invalid(`comment.body must have 1 to ${LIMITS.body} characters`);
  }
  if (email !== undefined && email !== null) {
    const trimmed = email.trim();
    if (trimmed.length > LIMITS.email || !EMAIL.test(trimmed)) {
      throw invalid('comment.email must be a valid e-mail address');
    }
    cleaned.email = trimmed;
  }
  return cleaned;
}
