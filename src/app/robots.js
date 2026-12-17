import { SITE_URL } from "@/lib/site";

/**
 * robots.txt
 *
 * Read this before adding anything to the disallow list, because the two halves
 * of "don't index this" fight each other:
 *
 *   - `noindex` in a page's meta robots removes it from the index.
 *   - `Disallow` here stops the crawler from FETCHING the page, so it never sees
 *     the `noindex`, and the URL survives as a bare entry that Search Console
 *     reports as "Indexed, though blocked by robots.txt".
 *
 * This file used to disallow /dashboard, /my-dashboard, /profile/ and the whole
 * auth set. Every one of those pages already sent `noindex`, so the disallow was
 * actively defeating it: they could be hidden from fresh discovery but never
 * de-indexed. They are ALLOWED here so a crawler can fetch them, read the
 * `noindex`, and drop them - which is the actual goal.
 *
 * What is left disallowed costs nothing to leave indexable: the JSON API has no
 * indexable content, and the endless `?`/`&` filter permutations are not linked
 * and would otherwise be crawled in unbounded numbers.
 *
 * The previous version also blocked Googlebot-Image, Googlebot-Video,
 * Googlebot-News, Bingbot and YandexBot site-wide, to keep adult imagery out of
 * image search. Bingbot is Bing's main search crawler - it is what Copilot and a
 * large share of non-Google search traffic use - so that single rule was taking
 * the whole site out of Bing's index. Only the dedicated image crawler is
 * blocked now.
 *
 * Exception: Googlebot-Image is also the crawler Google uses to fetch favicons.
 * A blanket Disallow: / kept the icon out of Search results permanently, so the
 * favicon files are explicitly allowed below. They are the only images that
 * need to be reachable by the image crawler; listing photos stay blocked.
 */
export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: [
          /*
           * JSON API. Nothing here is a document and nothing is linkable.
           * Account, admin and auth pages are deliberately NOT listed: they
           * carry `noindex`, which is the only thing that actually removes a URL
           * from the index.
           */
          "/api/",

          // Filter and pagination permutations of the same listings. The
          // canonical page is the clean path; these are endless variants and
          // crawling them wastes budget and dilutes the canonical signal.
          "/*?",
          "/*&",
        ],
      },
      {
        /*
         * Image search only.
         *
         * Googlebot-Image is a separate crawler with its own index, so excluding
         * it leaves web search completely unaffected. The search engines
         * themselves (Googlebot, Bingbot) are deliberately NOT listed here.
         *
         * The favicon paths are allowed because Googlebot-Image is the fetcher
         * behind the favicon shown in Search results. Without these allows the
         * icon is never retrieved, no matter how correctly it is declared.
         */
        userAgent: "Googlebot-Image",
        allow: [
          "/favicon.ico",
          "/favicon-16.png",
          "/favicon-32.png",
          "/favicon-48.png",
          "/favicon-96.png",
          "/favicon-144.png",
          "/apple-touch-icon.png",
        ],
        disallow: ["/"],
      },
      {
        userAgent: "Googlebot-Video",
        disallow: ["/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
