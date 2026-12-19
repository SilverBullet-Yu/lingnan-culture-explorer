(() => {
  const tabs = [...document.querySelectorAll("[data-stage]")];
  const panes = [...document.querySelectorAll("[data-pane]")];
  const scene = document.querySelector(".workshop-scene");
  const hotspot = document.getElementById("hotspot-label");
  const folio = document.getElementById("folio-stage");
  const states = {
    weave: { name: "从织机开始", position: "50%", vertical: "58%", number: "01" },
    dye: { name: "走近染缸", position: "26%", vertical: "79%", number: "02" },
    yard: { name: "走到晾布架", position: "40%", vertical: "36%", number: "03" },
  };
  function select(stage, focus = false) {
    const current = states[stage];
    if (!current) return;
    for (const tab of tabs) {
      const selected = tab.dataset.stage === stage;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus();
    }
    for (const pane of panes) pane.hidden = pane.dataset.pane !== stage;
    scene.dataset.view = stage;
    scene.style.setProperty("--spot-x", current.position);
    scene.style.setProperty("--spot-y", current.vertical);
    hotspot.textContent = current.name;
    folio.textContent = current.number;
  }
  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener("click", () => select(tab.dataset.stage));
    tab.addEventListener("keydown", event => {
      const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
      if (delta) {
        event.preventDefault();
        const next = (i + delta + tabs.length) % tabs.length;
        select(tabs[next].dataset.stage, true);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const next = event.key === "Home" ? 0 : tabs.length - 1;
        select(tabs[next].dataset.stage, true);
      }
    });
  }
})();
