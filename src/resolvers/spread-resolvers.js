// Style 3: object factories. Each entity is `{ ...data, ...lazyFields }` built by a small function
// (compact and reusable, thanks to object spread). Every nested field issues its own request.
import { validateCommentInput } from './validation.js';

const Post = (data, ctx) => ({
  ...data,
  author: async () =>
    User(await ctx.upstream.get(`/users/${data.userId}`), ctx),
  comments: async () =>
    (await ctx.upstream.get('/comments', { postId: data.id })).map((c) =>
      Comment(c, ctx),
    ),
});

const Comment = (data, ctx) => ({
  ...data,
  post: async () => Post(await ctx.upstream.get(`/posts/${data.postId}`), ctx),
});

const User = (data, ctx) => ({
  ...data,
  posts: async () =>
    (await ctx.upstream.get('/posts', { userId: data.id })).map((p) =>
      Post(p, ctx),
    ),
});

export function createRoot() {
  return {
    hello: () => 'Hello GraphQL (spread resolvers)',
    posts: async (_args, ctx) =>
      (await ctx.upstream.get('/posts')).map((data) => Post(data, ctx)),
    post: async ({ id }, ctx) => {
      const data = await ctx.upstream.get(`/posts/${id}`, undefined, {
        allowNotFound: true,
      });
      return data && Post(data, ctx);
    },
    users: async (_args, ctx) =>
      (await ctx.upstream.get('/users')).map((data) => User(data, ctx)),
    addComment: async ({ postId, comment }, ctx) =>
      Comment(
        await ctx.upstream.post('/comments', {
          ...validateCommentInput(comment),
          postId,
        }),
        ctx,
      ),
    removeComment: async ({ id }, ctx) => {
      try {
        await ctx.upstream.delete(`/comments/${id}`);
        return true;
      } catch {
        return false;
      }
    },
  };
}
