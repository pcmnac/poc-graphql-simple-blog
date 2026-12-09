// Style 4 (default): object factories + DataLoader. Entities are fetched by id through batched loaders,
// so e.g. the authors of 100 posts cost one `/users?id=..&id=..` request instead of 100.
// Loaders cache per request (see `createLoaders`), never across requests.
import DataLoader from 'dataloader';
import { validateCommentInput } from './validation.js';

// The upstream does not guarantee the order of `?id=` results: DataLoader needs one value per key, in order.
const batchById = (upstream, path) => async (ids) => {
  const items = await upstream.get(path, { id: ids });
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.map((id) => byId.get(id) ?? null);
};

export function createLoaders(upstream) {
  return {
    users: new DataLoader(batchById(upstream, '/users')),
    posts: new DataLoader(batchById(upstream, '/posts')),
    comments: new DataLoader(batchById(upstream, '/comments')),
  };
}

// `loadMany` would return failures as array items; Promise.all makes the field fail as a whole instead.
const loadAll = (loader, refs) =>
  Promise.all(refs.map(({ id }) => loader.load(id)));

const wrap = (factory, data, ctx) => data && factory(data, ctx);
const wrapAll = (factory, items, ctx) =>
  items.map((data) => wrap(factory, data, ctx));

const Post = (data, ctx) => ({
  ...data,
  author: async () =>
    wrap(User, await ctx.loaders.users.load(data.userId), ctx),
  comments: async () => {
    const refs = await ctx.upstream.get('/comments', { postId: data.id });
    return wrapAll(Comment, await loadAll(ctx.loaders.comments, refs), ctx);
  },
});

const Comment = (data, ctx) => ({
  ...data,
  post: async () => wrap(Post, await ctx.loaders.posts.load(data.postId), ctx),
});

const User = (data, ctx) => ({
  ...data,
  posts: async () => {
    const refs = await ctx.upstream.get('/posts', { userId: data.id });
    return wrapAll(Post, await loadAll(ctx.loaders.posts, refs), ctx);
  },
});

export function createRoot() {
  return {
    hello: () => 'Hello GraphQL (spread resolvers + data loader)',
    posts: async (_args, ctx) => {
      const refs = await ctx.upstream.get('/posts');
      return wrapAll(Post, await loadAll(ctx.loaders.posts, refs), ctx);
    },
    post: async ({ id }, ctx) =>
      wrap(Post, await ctx.loaders.posts.load(id), ctx),
    users: async (_args, ctx) => {
      const refs = await ctx.upstream.get('/users');
      return wrapAll(User, await loadAll(ctx.loaders.users, refs), ctx);
    },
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
        ctx.loaders.comments.clear(id);
        return true;
      } catch {
        return false;
      }
    },
  };
}
