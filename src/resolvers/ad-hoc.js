// Style 1: ad-hoc resolvers. Plain objects built inline, nested fields are closures.
// Only implements the `posts` and `post` queries (users and mutations resolve to null).

const post = (data, { upstream }) => ({
  ...data,
  author: () => upstream.get(`/users/${data.userId}`),
  comments: () => upstream.get('/comments', { postId: data.id }),
});

export function createRoot() {
  return {
    hello: () => 'Hello GraphQL',
    posts: async (_args, ctx) =>
      (await ctx.upstream.get('/posts')).map((data) => post(data, ctx)),
    post: async ({ id }, ctx) => {
      const data = await ctx.upstream.get(`/posts/${id}`, undefined, {
        allowNotFound: true,
      });
      return data && post(data, ctx);
    },
  };
}
