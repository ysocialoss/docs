import { defineConfig } from "vitepress";

export default defineConfig({
  title: "ysocial",
  description: "Documentation for the ysocial platform.",
  lang: "en-US",
  cleanUrls: true,
  lastUpdated: true,
  sitemap: { hostname: "https://docs.ysocial.cc" },
  themeConfig: {
    nav: [
      { text: "Guide", link: "/getting-started/local-development" },
      { text: "Reference", link: "/reference/api" },
    ],
    sidebar: [
      {
        text: "Introduction",
        items: [
          { text: "Overview", link: "/" },
          { text: "What is ysocial", link: "/introduction/what-is-ysocial" },
          { text: "Architecture", link: "/introduction/architecture" },
          { text: "Repository layout", link: "/introduction/repository-layout" },
          { text: "Glossary", link: "/introduction/glossary" },
        ],
      },
      {
        text: "Getting started",
        items: [
          { text: "Prerequisites", link: "/getting-started/prerequisites" },
          { text: "Local development", link: "/getting-started/local-development" },
          { text: "Configuration", link: "/getting-started/configuration" },
          { text: "Tests and checks", link: "/getting-started/tests" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Authentication", link: "/guides/authentication" },
          { text: "Feed", link: "/guides/feed" },
          { text: "Direct messages", link: "/guides/direct-messages" },
          { text: "Media", link: "/guides/media" },
          { text: "Realtime", link: "/guides/realtime" },
        ],
      },
      {
        text: "Operations",
        items: [
          { text: "Deployment", link: "/operations/deployment" },
          { text: "Observability", link: "/operations/observability" },
        ],
      },
      {
        text: "Reference",
        items: [
          { text: "API", link: "/reference/api" },
          { text: "Error codes", link: "/reference/error-codes" },
          { text: "Environment variables", link: "/reference/environment" },
          { text: "Database", link: "/reference/database" },
        ],
      },
    ],
    outline: [2, 3],
    search: { provider: "local" },
  },
});
