import type { APIContext } from "astro";
import { ogImage } from "../../og";
import { getPosts } from "../../posts";
import { site, topics } from "../../site";

export async function getStaticPaths() {
  const posts = await getPosts();
  return [
    { params: { id: "home" }, props: { title: site.intro } },
    ...posts.map((post) => ({
      params: { id: post.id },
      props: { title: post.data.title, tag: topics[post.data.topic] },
    })),
  ];
}

export const GET = ({ props }: APIContext) => ogImage(props.title, props.tag);
