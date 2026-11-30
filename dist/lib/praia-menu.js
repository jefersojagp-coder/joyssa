export function installPraiaMenu(motionAllowed) {
  const panel = document.querySelector("#praia-menu-panel");
  const filters = [...panel.querySelectorAll("[data-praia-filter]")];
  const groups = [...panel.querySelectorAll(".menu-group")];
  const photo = panel.querySelector("#praia-category-photo");
  const photos = {
    entradas: ["shimeji-premium.webp", "Shimeji do Joy"],
    sushis: ["sashimi-premium.webp", "Sushis e sashimis do Joy"],
    combinados: ["barca-premium.webp", "Barca especial do Joy"],
    temakis: ["temaki-premium.webp", "Temaki de salmão do Joy"],
    quentes: [
      "yakisoba-joy-preto.webp",
      "Yakisoba do Joy com camarão, carnes e legumes",
    ],
    bebidas: null,
  };
  let animation;
  function choose(category, keyboard = false) {
    const selected = filters.find(
      (button) => button.dataset.praiaFilter === category,
    );
    if (!selected) return;
    let count = 0;
    let first = true;
    for (const button of filters)
      button.setAttribute("aria-pressed", String(button === selected));
    for (const group of groups) {
      group.hidden = group.dataset.group !== category;
      if (!group.hidden) {
        group.open = first;
        first = false;
        count += group.querySelectorAll(".menu-item").length;
      }
    }
    panel.querySelector("#praia-menu-status").textContent =
      `${selected.children[1].textContent} · ${count} opções`;
    const image = photos[category];
    photo.parentElement.hidden = !image;
    if (image) {
      photo.src = `assets/${image[0]}`;
      photo.alt = image[1];
    }
    animation?.cancel();
    const content = panel.querySelector(".menu-content");
    if (motionAllowed() && !keyboard && content.animate) {
      animation = content.animate(
        [
          { opacity: 0.35, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 220, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
  }
  for (const button of filters)
    button.addEventListener("click", (event) =>
      choose(button.dataset.praiaFilter, event.detail === 0),
    );
  choose("entradas", true);
}
