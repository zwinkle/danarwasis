import { g as getNotionPosts } from '../../../chunks/notion_WGoXYyK3.mjs';
export { renderers } from '../../../renderers.mjs';

const prerender = false;
async function GET() {
  try {
    const posts = await getNotionPosts();
    return new Response(JSON.stringify({ posts }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store, no-cache, must-revalidate"
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load posts";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: {
        "content-type": "application/json"
      }
    });
  }
}

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
	__proto__: null,
	GET,
	prerender
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
