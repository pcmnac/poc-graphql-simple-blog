// Style 2: class-based resolvers. Entities are classes whose methods resolve the nested fields.
// Only implements the `posts` and `post` queries (users and mutations resolve to null).

export class Post {
  constructor({ id, title, body, userId }, ctx) {
    Object.assign(this, { id, title, body, userId });
    this.ctx = ctx;
  }

  async author() {
    return new User(
      await this.ctx.upstream.get(`/users/${this.userId}`),
      this.ctx,
    );
  }

  async comments() {
    const comments = await this.ctx.upstream.get('/comments', {
      postId: this.id,
    });
    return comments.map((comment) => new Comment(comment));
  }
}

export class Comment {
  constructor({ id, postId, name, email, body }) {
    Object.assign(this, { id, postId, name, email, body });
  }
}

export class User {
  constructor({ id, name, email }, ctx) {
    Object.assign(this, { id, name, email });
    this.ctx = ctx;
  }

  async posts() {
    const posts = await this.ctx.upstream.get('/posts', { userId: this.id });
    return posts.map((post) => new Post(post, this.ctx));
  }
}

export function createRoot() {
  return {
    hello: () => 'Hello GraphQL (class resolvers)',
    posts: async (_args, ctx) =>
      (await ctx.upstream.get('/posts')).map((data) => new Post(data, ctx)),
    post: async ({ id }, ctx) => {
      const data = await ctx.upstream.get(`/posts/${id}`, undefined, {
        allowNotFound: true,
      });
      return data && new Post(data, ctx);
    },
  };
}
