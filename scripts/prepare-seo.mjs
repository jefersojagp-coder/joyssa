import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

const mode = process.argv[2] || "preview";
if (!["preview", "production"].includes(mode))
  throw new Error("Use preview or production");
const production = mode === "production";
const target = production ? resolve("work/joy-production") : resolve("dist");
if (production) {
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  cpSync("dist", target, { recursive: true });
}
const url = production
  ? "https://joysushibar.com.br/"
  : "https://joy-sushi-bar-nova-versao.jefersojagp.chatgpt.site/";
const title = "Joy Sushi Bar | Japonês em Salvador e Praia do Forte";
const description =
  "Conheça o Joy Sushi Bar no Alpha Mall, em Alphaville, Salvador, e na Praia do Forte. Veja os cardápios, endereços, horários e WhatsApp de cada unidade.";
let html = readFileSync(`${target}/index.html`, "utf8");
const doc = new JSDOM(html).window.document;
const restaurant = {
  "@type": "Restaurant",
  "@id": `${url}#restaurante`,
  name: "Joy Sushi Bar — Alphaville",
  url: `${url}#unidade-alphaville`,
  branchOf: { "@id": `${url}#joy` },
  description:
    "Restaurante japonês no Shopping Alpha Mall, em Alphaville, Salvador.",
  telephone: "+5571981890965",
  servesCuisine: "Japonesa",
  address: {
    "@type": "PostalAddress",
    streetAddress:
      "Av. Alphaville, 151, Shopping Alpha Mall, loja 11 — Alphaville",
    addressLocality: "Salvador",
    addressRegion: "BA",
    addressCountry: "BR",
  },
  image: ["barca.jpg", "sashimi.jpg", "temaki.jpg"].map(
    (file) => `${url}assets/${file}`,
  ),
  logo: `${url}assets/logo.png`,
  hasMenu: [{ "@id": `${url}#menu-joy` }, { "@id": `${url}#menu-executivo` }],
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ].map((day) => `https://schema.org/${day}`),
      opens: "11:00",
      closes: "23:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "https://schema.org/Sunday",
      opens: "15:00",
      closes: "23:00",
    },
  ],
  hasMap: doc.querySelector("#unidade-alphaville .visit-photo").href,
  sameAs: [doc.querySelector(".instagram-center").href],
};
const praiaDoForte = {
  "@type": "Restaurant",
  "@id": `${url}#restaurante-praia-do-forte`,
  name: "Joy Sushi Bar — Praia do Forte",
  url: `${url}#unidade-praia-do-forte`,
  branchOf: { "@id": `${url}#joy` },
  description:
    "Restaurante japonês na Rua da Aurora, na Praia do Forte, em Mata de São João, Bahia.",
  telephone: "+5571993096140",
  servesCuisine: "Japonesa",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Rua da Aurora, s/n — Praia do Forte",
    addressLocality: "Mata de São João",
    addressRegion: "BA",
    addressCountry: "BR",
  },
  hasMenu: [{ "@id": `${url}#menu-praia-do-forte` }],
  image: `${url}assets/joy-praia-do-forte.png`,
  logo: `${url}assets/logo.png`,
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ].map((day) => `https://schema.org/${day}`),
      opens: "15:00",
      closes: "23:00",
    },
  ],
  hasMap: doc.querySelector("#unidade-praia-do-forte .visit-photo").href,
  sameAs: restaurant.sameAs,
};
const organization = {
  "@type": "Organization",
  "@id": `${url}#joy`,
  name: "Joy Sushi Bar",
  description:
    "Restaurante japonês em Salvador e Praia do Forte, com unidades no Alpha Mall, em Alphaville, e na Rua da Aurora, em Mata de São João.",
  url,
  logo: `${url}assets/logo.png`,
  sameAs: restaurant.sameAs,
};
const menus = [
  {
    id: "menu-joy",
    name: "Cardápio Joy",
    selector: "[data-filter]",
    pdf: "#salvador-menu-pdf",
  },
  {
    id: "menu-executivo",
    name: "Menu Executivo",
    selector: ".executive-group summary",
    pdf: ".executive-pdf",
  },
  {
    id: "menu-praia-do-forte",
    name: "Cardápio Joy — Praia do Forte",
    selector: ".praia-categories button",
    pdf: "#praia-menu-pdf",
  },
].map((menu) => ({
  "@type": "Menu",
  "@id": `${url}#${menu.id}`,
  name: menu.name,
  url: `${url}#cardapio`,
  inLanguage: "pt-BR",
  hasMenuSection: [...doc.querySelectorAll(menu.selector)].map((el) => ({
    "@type": "MenuSection",
    name: el.children[1].textContent.trim(),
  })),
  subjectOf: {
    "@type": "DigitalDocument",
    name: `${menu.name} em PDF`,
    encodingFormat: "application/pdf",
    url: new URL(doc.querySelector(menu.pdf).getAttribute("href"), url).href,
    inLanguage: "pt-BR",
  },
}));
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    organization,
    restaurant,
    praiaDoForte,
    ...menus,
    {
      "@type": "WebSite",
      "@id": `${url}#website`,
      name: "Joy Sushi Bar",
      url,
      inLanguage: "pt-BR",
      publisher: { "@id": organization["@id"] },
    },
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: "pt-BR",
      isPartOf: { "@id": `${url}#website` },
      mainEntity: [
        { "@id": restaurant["@id"] },
        { "@id": praiaDoForte["@id"] },
      ],
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${url}assets/barca.jpg`,
        width: 1600,
        height: 1000,
      },
    },
  ],
};
const robots = production
  ? "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
  : "noindex, nofollow";
const tags = `<!-- joy-seo:start -->
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Joy Sushi Bar">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}assets/barca.jpg">
<meta property="og:image:width" content="1600">
<meta property="og:image:height" content="1000">
<meta property="og:image:alt" content="Barca do Joy Sushi Bar com sushis e sashimis">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${url}assets/barca.jpg">
<meta name="twitter:image:alt" content="Barca do Joy Sushi Bar com sushis e sashimis">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll("<", "\\u003c")}</script>
<!-- joy-seo:end -->`;
html = html.replace(
  /<!-- joy-seo:start -->[\s\S]*?<!-- joy-seo:end -->\s*/g,
  "",
);
html = html
  .replace(/<title>[\s\S]*?<\/title>/g, "")
  .replace(/<meta name="description"[^>]*>/g, "");
html = html.replace("</head>", `${tags}\n</head>`);
writeFileSync(`${target}/index.html`, html);
const previewPdfRules = menus
  .map((menu) => `Disallow: ${new URL(menu.subjectOf.url).pathname}`)
  .join("\n");
writeFileSync(
  `${target}/robots.txt`,
  production
    ? `User-agent: *\nAllow: /\n\nSitemap: ${url}sitemap.xml\n`
    : `# Allow crawling so search engines can read the noindex meta tag.\nUser-agent: *\nAllow: /\n${previewPdfRules}\n`,
);
rmSync(`${target}/sitemap.xml`, { force: true });
if (production) {
  const imageEntries = [...restaurant.image, praiaDoForte.image]
    .map(
      (image) => `<image:image><image:loc>${image}</image:loc></image:image>`,
    )
    .join("");
  writeFileSync(
    `${target}/sitemap.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>${url}</loc>${imageEntries}</url></urlset>\n`,
  );
}
console.log(`SEO ${mode}: ${target}`);
