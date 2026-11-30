export function installPraiaMenu(motionAllowed) {
  const reader = document.querySelector("#praia-reader");
  const image = reader.querySelector("#praia-page-image");
  const stage = reader.querySelector("#praia-page-stage");
  const select = reader.querySelector("#praia-page-select");
  const zoom = reader.querySelector("#praia-zoom");
  const error = reader.querySelector("#praia-page-error");
  const previous = reader.querySelector("#praia-page-prev");
  const next = reader.querySelector("#praia-page-next");
  const categories = [...reader.querySelectorAll("[data-praia-page]")];
  let current = 1;
  let animation;
  function showPage(page) {
    const index = Math.max(1, Math.min(select.options.length, page));
    if (index === current) return;
    current = index;
    select.value = String(index);
    const label = select.selectedOptions[0].textContent.slice(5);
    error.hidden = true;
    stage.setAttribute("aria-busy", "true");
    image.dataset.loadState = "loading";
    image.src = `assets/praia-menu/${String(index).padStart(2, "0")}.webp`;
    image.alt = `Cardápio Joy Praia do Forte: ${label}, página ${index} de 16`;
    reader.querySelector("#praia-reader-status").textContent =
      `Página ${index} de 16 · ${label}`;
    previous.disabled = index === 1;
    next.disabled = index === select.options.length;
    stage.classList.remove("is-zoomed");
    zoom.setAttribute("aria-pressed", "false");
    zoom.textContent = "Ampliar página";
    stage.scrollLeft = 0;
    const categoryPages = [
      [3, 4],
      [5, 11, 12],
      [6, 7, 8],
      [9, 10],
      [13, 14],
      [15],
    ];
    categories.forEach((button, i) => {
      button.setAttribute(
        "aria-pressed",
        String(categoryPages[i].includes(index)),
      );
    });
    animation?.cancel();
    if (motionAllowed() && image.animate) {
      animation = image.animate([{ opacity: 0.4 }, { opacity: 1 }], {
        duration: 180,
      });
    }
    reader.scrollIntoView({ behavior: "instant", block: "start" });
  }
  image.addEventListener("load", () => {
    stage.setAttribute("aria-busy", "false");
    image.dataset.loadState = "ready";
  });
  image.addEventListener("error", () => {
    stage.setAttribute("aria-busy", "false");
    image.dataset.loadState = "error";
    error.hidden = false;
  });
  select.addEventListener("change", () => showPage(Number(select.value)));
  previous.addEventListener("click", () => {
    showPage(current - 1);
    select.focus({ preventScroll: true });
  });
  next.addEventListener("click", () => {
    showPage(current + 1);
    select.focus({ preventScroll: true });
  });
  for (const button of categories)
    button.addEventListener("click", () =>
      showPage(Number(button.dataset.praiaPage)),
    );
  zoom.addEventListener("click", () => {
    const enlarged = stage.classList.toggle("is-zoomed");
    zoom.setAttribute("aria-pressed", String(enlarged));
    zoom.textContent = enlarged ? "Ajustar à tela" : "Ampliar página";
  });
  stage.addEventListener("keydown", (event) => {
    if (stage.classList.contains("is-zoomed")) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      showPage(current + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
}
