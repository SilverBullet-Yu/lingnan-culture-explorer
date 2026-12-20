(() => {
  "use strict";
  window.LingnanScenes.indigo = ({stop, scene, controls, button, mainAction, say, signal, reduced, sound, engage, state, reset}) => {
    const stage = ["weave","dye","dry"].indexOf(stop.id);
    scene.innerHTML = '<div class="indigo-frame"><canvas width="900" height="900" tabindex="0" role="group" aria-describedby="feedback"></canvas></div>';
    const canvas = scene.querySelector("canvas");
    const view = button(controls, "", () => loom.choose(state.style === "photo" ? "render" : "photo"));
    const yarn = !stage && button(controls, "", () => loom.yarn(!state.blue));
    const again = stage === 1 && button(controls, "再浸", () => loom.act());
    const action = mainAction("", () => loom.act());
    const directory = "../../workshop/immersive/";
    const loom = window.mountIndigo({
      canvas, stage, state, reset, directory, reduced, signal, sound, engage,
      update(info) {
        document.body.style.setProperty("--background", "url('" + directory + info.style + ".png')");
        view.textContent = info.style === "photo" ? "三维" : "摄影";
        view.setAttribute("aria-label", "切换到" + view.textContent + "版");
        if (yarn) {
          yarn.hidden = info.done;
          yarn.textContent = info.blue ? "蓝线" : "白线";
          yarn.className = "indigo-yarn";
          yarn.dataset.blue = String(info.blue);
          yarn.setAttribute("aria-label", info.blue ? "当前靛蓝线，换原棉白" : "当前原棉白，换靛蓝线");
        }
        if (again) again.hidden = !info.again;
        action.textContent = info.label;
        action.disabled = info.busy;
        say(info.message, info.done, info.title, !info.own);
      }
    });
  };
})();
