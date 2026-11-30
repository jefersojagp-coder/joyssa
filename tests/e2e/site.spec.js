import { expect, test } from "@playwright/test";

test("cardápio, delivery and responsive layout", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("#hero-title")).toContainText("VOCÊ MERECE");
  await expect(page.locator("#joy-menu-panel")).toBeHidden();
  if (await page.locator("#salvador-menu-panel").isHidden()) {
    await page.locator("#open-salvador-menu").click();
  }
  await page.locator("#open-joy-menu").click();
  await page.locator('[data-filter="temakis"]').click();
  await expect(page.locator(".menu-group:visible").first()).toHaveAttribute(
    "data-group",
    "temakis",
  );
  await page.locator('[data-filter="bebidas"]').click();
  await expect(page.locator("#category-photo")).toBeHidden();
  await expect(page.locator(".delivery-option")).toHaveCount(3);
  await expect(page.locator(".instagram-center")).toHaveAttribute(
    "href",
    "https://www.instagram.com/joysushibarssa/",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("motion replays up and down; pause remains functional", async ({
  page,
}) => {
  await page.goto("/");
  const el = page.locator(".experience-copy");
  await el.scrollIntoViewIfNeeded();
  await expect(el).toHaveClass(/in-view/);
  await page.locator("#tour-virtual").scrollIntoViewIfNeeded();
  await expect(el).toHaveClass(/reveal-ready/);
  await el.scrollIntoViewIfNeeded();
  await expect(el).toHaveClass(/in-view/);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.locator("#motion-toggle").click();
  await expect(page.locator("body")).toHaveClass(/motion-paused/);
  await expect(page.locator(".reading-progress")).toBeAttached();
});
test("reduced motion and keyboard navigation", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("#motion-toggle")).toBeDisabled();
  if (isMobile) {
    await page.locator(".menu-toggle").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#mobile-nav")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-nav")).toBeHidden();
    await expect(page.locator(".menu-toggle")).toBeFocused();
  }
  await page.locator("#open-salvador-menu").press("Enter");
  await page.locator("#open-joy-menu").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#joy-menu-panel-title")).toBeFocused();
  await page.locator('[data-filter="sushis"]').click();
  await expect(page.locator(".menu-group:visible").first()).toHaveAttribute(
    "data-group",
    "sushis",
  );
});
test("failed photographs leave loading state and preserve the page", async ({
  page,
}) => {
  await page.route("**/instagram-temaki.jpg", (route) => route.abort());
  await page.goto("/");
  const img = page.locator('img[src$="instagram-temaki.jpg"]');
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveAttribute("data-load-state", "error");
  await expect(page.locator("#tour-virtual")).toContainText("Em breve");
});

test("mobile delivery and Instagram retain their intended visual order", async ({
  page,
  isMobile,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".location-ribbon")).toHaveCount(0);
  expect(await page.locator("body").innerText()).not.toMatch(/[↗↓]/u);
  await expect(page.locator(".direction-icon").first()).toBeVisible();
  await page.locator("#delivery").scrollIntoViewIfNeeded();
  if (isMobile) {
    for (const option of await page.locator(".delivery-option").all()) {
      const center = await option.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const icon = el.querySelector(".delivery-icon").getBoundingClientRect();
        return Math.abs(rect.x + rect.width / 2 - icon.x - icon.width / 2);
      });
      expect(center).toBeLessThan(2);
    }
  }
  await testInfo.attach("delivery-layout", {
    body: await page.screenshot(),
    contentType: "image/png",
  });
  await page.locator(".instagram-gallery").scrollIntoViewIfNeeded();
  const order = await page
    .locator(".instagram-gallery")
    .evaluate((gallery) =>
      [...gallery.children]
        .sort(
          (a, b) =>
            a.getBoundingClientRect().left - b.getBoundingClientRect().left,
        )
        .map((item) => item.classList.contains("instagram-center")),
    );
  expect(order.indexOf(true)).toBe(isMobile ? 0 : 2);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await testInfo.attach("instagram-layout", {
    body: await page.screenshot(),
    contentType: "image/png",
  });
});

test("Joy gallery cycles through six products and presents freshness information", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const gallery = page.locator(".experience-slider");
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery.locator(".experience-slide")).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await gallery.locator("[data-experience-slide]").nth(i).click();
    await expect(gallery.locator(".experience-slide").nth(i)).toHaveClass(
      /active/,
    );
    await expect(gallery.locator(".experience-slide.active")).toHaveCount(1);
    await expect(
      gallery.locator("[data-experience-slide]").nth(i),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(gallery.locator(".experience-slide").nth(i)).toHaveJSProperty(
      "complete",
      true,
    );
    if ([0, 1, 3].includes(i)) {
      await testInfo.attach(`product-framing-${i}`, {
        body: await gallery.locator(".experience-stage").screenshot(),
        contentType: "image/png",
      });
    }
  }
  await gallery.locator("[data-experience-slide]").first().click();
  await testInfo.attach("experience-six-photos", {
    body: await page.screenshot(),
    contentType: "image/png",
  });
  await expect(page.locator(".faq-list details").first()).toContainText(
    "Recebemos salmão todos os dias",
  );
  await expect(page.locator(".faq-list details").first()).toHaveAttribute(
    "open",
    "",
  );
});

test("menu covers disclose products on request and preserve product shortcuts", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#cardapio");
  await expect(page.locator(".menu-edition")).toHaveCount(2);
  await expect(page.locator(".price").first()).toBeHidden();
  await expect(page.locator(".menu-edition-executive")).toContainText(
    "ALMOÇO EXECUTIVO",
  );
  await expect(page.locator("#salvador-menu-pdf")).toHaveAttribute(
    "href",
    "assets/cardapio-joy.pdf?v=17",
  );
  await page.locator("#open-salvador-menu").click();
  await page.locator(".menu-editions").scrollIntoViewIfNeeded();
  await expect(
    page.locator('img[src$="cardapio-capa-v15.webp"]'),
  ).toHaveJSProperty("complete", true);
  await testInfo.attach("menu-covers", {
    body: await page.locator(".menu-editions").screenshot(),
    contentType: "image/png",
  });
  if (await page.locator("#salvador-menu-panel").isHidden()) {
    await page.locator("#open-salvador-menu").click();
  }
  await page.locator("#open-joy-menu").click();
  await expect(page.locator("#joy-menu-panel")).toBeVisible();
  for (const category of [
    "combinados",
    "sushis",
    "temakis",
    "entradas",
    "quentes",
    "bebidas",
  ]) {
    await page.locator(`[data-filter="${category}"]`).click();
    await expect(page.locator(".menu-group:visible").first()).toHaveAttribute(
      "data-group",
      category,
    );
    await expect(page.locator(".price:visible").first()).toBeVisible();
  }
  await page.locator("#close-joy-menu").click();
  await expect(page.locator("#joy-menu-panel")).toBeHidden();
  await expect(page.locator("#open-joy-menu")).toBeFocused();
  await page.locator('[data-jump="temakis"]').first().click();
  await expect(page.locator("#joy-menu-panel")).toBeVisible();
  await expect(page.locator('[data-filter="temakis"]')).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("executive lunch opens independently with its own prices and PDF", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#cardapio");
  await expect(page.locator("#executive-menu-panel")).toBeHidden();
  if (await page.locator("#salvador-menu-panel").isHidden()) {
    await page.locator("#open-salvador-menu").click();
  }
  await page.locator("#open-joy-menu").click();
  await page.locator("#open-executive-menu").click();
  await expect(page.locator("#joy-menu-panel")).toBeHidden();
  const panel = page.locator("#executive-menu-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".executive-item")).toHaveCount(33);
  await expect(panel.locator(".executive-group")).toHaveCount(6);
  await expect(panel).toContainText("R$ 42,90");
  await expect(panel.locator(".executive-pdf")).toHaveAttribute(
    "href",
    "assets/menu-executivo-joy-v4.pdf",
  );
  const pdf = await page.request.get("/assets/menu-executivo-joy-v4.pdf");
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await testInfo.attach("executive-menu", {
    body: await panel.screenshot(),
    contentType: "image/png",
  });
  await page.locator("#close-executive-menu").click();
  await expect(panel).toBeHidden();
  await expect(page.locator("#open-executive-menu")).toBeFocused();
  await page.locator("#open-executive-menu").press("Enter");
  await expect(page.locator("#executive-menu-panel-title")).toBeFocused();
  if (await page.locator("#salvador-menu-panel").isHidden()) {
    await page.locator("#open-salvador-menu").click();
  }
  await page.locator("#open-joy-menu").click();
  await expect(panel).toBeHidden();
  await expect(page.locator("#joy-menu-panel")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("menus remain readable and PDFs reachable without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/#cardapio");
  await expect(page.locator("#joy-menu-panel")).toBeVisible();
  await expect(page.locator("#executive-menu-panel")).toBeVisible();
  await expect(page.locator(".menu-item")).toHaveCount(282);
  await expect(page.locator(".executive-item")).toHaveCount(33);
  await expect(page.locator(".executive-pdf")).toBeVisible();
  await expect(page.locator(".menu-editions")).toBeHidden();
  await context.close();
});

test("shows two locations with independent routes and WhatsApp contacts", async ({
  page,
}, testInfo) => {
  await page.goto("/#visite");
  await page.locator("#motion-toggle").click({ force: true });
  const section = page.locator("#visite");
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator(".location-card")).toHaveCount(2);
  await expect(section.locator(".eyebrow")).toHaveText("NOSSOS ENDEREÇOS");
  const alpha = page.locator("#unidade-alphaville");
  const praia = page.locator("#unidade-praia-do-forte");
  await expect(alpha).toContainText("11h às 23h");
  await expect(alpha.locator(".location-whatsapp")).toHaveAttribute(
    "href",
    /wa\.me\/5571981890965/,
  );
  await expect(praia).toContainText("Rua da Aurora, s/n");
  await expect(praia).toContainText("Mata de São João");
  await expect(praia).toContainText("Segunda a domingo");
  await expect(praia).toContainText("15h às 23h");
  await expect(praia.locator(".location-whatsapp")).toHaveAttribute(
    "href",
    /wa\.me\/5571993096140/,
  );
  await expect(praia.locator(".visit-photo")).toHaveAttribute(
    "href",
    /Rua%20da%20Aurora/,
  );
  await expect(praia.locator("img")).toHaveJSProperty("complete", true);
  expect(
    await praia.locator("img").evaluate((image) => image.naturalWidth),
  ).toBeGreaterThan(0);
  const a = await alpha.boundingBox();
  const b = await praia.boundingBox();
  if (page.viewportSize().width > 760) {
    expect(Math.abs(a.y - b.y)).toBeLessThan(2);
    expect(b.x).toBeGreaterThan(a.x + a.width);
  } else {
    expect(b.y).toBeGreaterThan(a.y + a.height);
    expect(Math.abs(a.x - b.x)).toBeLessThan(2);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await testInfo.attach("joy-locations", {
    body: await section.screenshot(),
    contentType: "image/png",
  });
});

test("location cards disclose only their own menus", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#cardapio");
  await expect(page.locator("#menu-title")).toHaveText("Cardápios do Joy.");
  await expect(page.locator("#salvador-menu-panel")).toBeHidden();
  await expect(page.locator("#praia-menu-panel")).toBeHidden();
  await expect(page.locator("#salvador-menu-pdf")).toBeHidden();
  await page.locator(".menu-locations").scrollIntoViewIfNeeded();
  await testInfo.attach("menu-locations", {
    body: await page.locator(".menu-locations").screenshot(),
    contentType: "image/png",
  });
  await page.locator('[data-jump="temakis"]').first().click();
  await expect(page.locator("#salvador-menu-panel")).toBeHidden();
  await expect(page.locator("#open-salvador-menu")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#joy-menu-panel")).toBeVisible();
  await expect(page.locator('[data-filter="temakis"]')).toBeFocused();
  await page.locator("#open-praia-menu").click();
  await expect(page.locator("#praia-menu-panel")).toBeVisible();
  await expect(page.locator("#praia-menu-panel")).toContainText(
    "Explore as categorias",
  );
  await expect(page.locator("#salvador-menu-panel")).toBeHidden();
  await expect(page.locator("#praia-menu-pizza .price:visible")).toHaveCount(4);
  await expect(page.locator(".pdf-link:visible")).toHaveCount(1);
  await expect(page.locator("#praia-menu-pdf")).toBeVisible();
  await page.locator('[data-close-location="praia"]').click();
  await expect(page.locator("#open-praia-menu")).toBeFocused();
  await page.locator("#open-salvador-menu").click();
  await expect(page.locator("#open-joy-menu")).toBeVisible();
  await expect(page.locator("#open-executive-menu")).toBeVisible();
  await expect(page.locator("#joy-menu-panel")).toBeHidden();
  await expect(page.locator("#executive-menu-panel")).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Praia menu shows category text, photos and local prices on desktop and mobile", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#cardapio");
  await page.locator("#open-praia-menu").click();
  const praia = page.locator("#praia-menu-panel");
  await expect(page.locator("#open-executive-menu")).toBeHidden();
  await expect(praia.locator("#praia-menu-pizza .price").first()).toHaveText(
    "R$ 63,90",
  );
  const categoryPhoto = praia.locator("#praia-category-photo");
  if (testInfo.project.name === "mobile") {
    await expect(categoryPhoto).toBeHidden();
  } else {
    await expect(categoryPhoto).toBeVisible();
  }
  for (const category of [
    "sushis",
    "combinados",
    "temakis",
    "quentes",
    "bebidas",
    "entradas",
  ]) {
    await praia.locator(`[data-praia-filter="${category}"]`).click();
    await expect(praia.locator(".menu-group:visible").first()).toHaveAttribute(
      "data-group",
      category,
    );
    await expect(page.locator("#salvador-menu-panel")).toBeHidden();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await praia.locator('[data-praia-filter="sushis"]').click();
  await praia.locator("#praia-menu-maki summary").click();
  await expect(
    praia
      .locator("#praia-menu-maki .menu-item")
      .filter({ hasText: "Uramaki Califórnia" }),
  ).toContainText("R$ 36,90");
  await praia.locator('[data-praia-filter="entradas"]').click();
  await praia.locator(".menu-layout").scrollIntoViewIfNeeded();
  await testInfo.attach("praia-menu", {
    body: await page.screenshot(),
    contentType: "image/png",
  });
  await page.locator("#open-salvador-menu").click();
  await page.locator("#open-joy-menu").click();
  await page.locator('[data-filter="entradas"]').click();
  await expect(page.locator("#menu-pizza .price").first()).toHaveText(
    "R$ 57,90",
  );
  const pdf = await page.request.get("/assets/cardapio-praia-do-forte.pdf");
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
});
