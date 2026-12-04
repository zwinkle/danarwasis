import rss from "@astrojs/rss";
import { getCollection, render } from "astro:content";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { SITE_DESCRIPTION, SITE_TITLE } from "../consts";

export async function GET(context) {
  const container = await AstroContainer.create();

  const posts = (await getCollection("blog", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );

  const items = await Promise.all(
    posts.map(async (post) => {
      const { Content } = await render(post);

      return {
        categories: post.data.tags,
        author: "Zwinkle",
        link: `/blog/${post.id}/`,
        title: post.data.title,
        pubDate: post.data.date,
        description: post.data.description,
        content: await container.renderToString(Content),
      };
    }),
  );

  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site: context.site,
    customData: "<language>en-us</language>",
    items,
  });
}
