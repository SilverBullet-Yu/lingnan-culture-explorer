import { chromium, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";

const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
const slugs = ["street","hall","role","beat","team","shrimp","rice","tofu"];
const home = new URL("index.html",import.meta.url).href;

async function openPage(width,height,phone = false) {
  const page = await browser.newPage({
    viewport: {width,height},
    hasTouch: phone,
    reducedMotion: phone ? "reduce" : "no-preference"
  });
  page.setDefaultTimeout(8000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => errors.push(request.url()));
  await page.goto(home);
  return page;
}

async function shot(page,name) {
  if (!process.argv.includes("--screenshots")) return;
  await page.waitForTimeout(550);
  await page.screenshot({path:fileURLToPath(new URL(name + ".jpg",import.meta.url)),quality:90});
}

async function visit(page,slug) {
  await page.evaluate(value => location.hash = value,slug);
  await expect(page.locator("#stops [aria-current]")).toHaveAttribute("href","#" + slug);
  await page.waitForFunction(() => document.querySelector(".picture img")?.naturalWidth > 0);
}

async function checkLayout(page) {
  const issues = await page.evaluate(() => {
    const issues = [];
    const rect = el => el.getBoundingClientRect();
    if (document.documentElement.scrollWidth > innerWidth) issues.push("整页横向溢出");
    const targets = document.querySelectorAll("main button,main a,main input,#guide,#place,#tally,.finder");
    for (const el of targets) {
      const r = rect(el);
      if (!r.width || !r.height) continue;
      if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) {
        issues.push("超出视口 " + (el.id || el.textContent));
      }
      if (!el.matches("button,a,input")) continue;
      const top = document.elementFromPoint(r.left + r.width / 2,r.top + r.height / 2);
      if (!el.contains(top)) issues.push("点击被遮挡 " + (el.id || el.textContent));
    }
    for (const row of ["header","footer",".overlay",".bowls"]) {
      const nodes = Array.from(document.querySelectorAll(row + " > :not(svg)")).filter(el => rect(el).width);
      for (let i=0; i<nodes.length; i++) {
        for (const sibling of nodes.slice(i+1)) {
          const a = rect(nodes[i]), b = rect(sibling);
          if (a.right > b.left+1 && a.left < b.right-1 && a.bottom > b.top+1 && a.top < b.bottom-1) {
            issues.push("控件重叠 " + row + " " + nodes[i].textContent + " / " + sibling.textContent);
          }
        }
      }
    }
    if (rect(document.querySelector("#place")).right > rect(document.querySelector("#topics")).left - 3) {
      issues.push("地名离主题过近");
    }
    return issues;
  });
  const {width,height} = page.viewportSize();
  if (issues.length) errors.push([width,height,page.url().split("#").pop(),issues]);
}

async function tour() {
  const page = await openPage(1440,900);
  const l = selector => page.locator(selector);
  const good = () => expect(l("#feedback")).toHaveClass("ok");
  const challenge = async station => {
    const order = [[1],[0],[2],[0],[1],[2,0,1],[1,2,0],[0,1,2]][station];
    await good();
    await expect(l("#challenge")).toHaveAccessibleName(station < 5 ? "挑战集印" : "制作集印");
    await l("#challenge").click();
    const answers = l("#answers button");
    await answers.nth((order[0]+1)%3).click();
    await expect(l(".miss")).toHaveCount(1);
    for (const i of order) await answers.nth(i).click();
    await expect(l("#tally")).toContainText((station+1)+" / 8");
    await expect(l("#next")).toBeFocused();
    if (station < 7) await l("#next").click();
  };
  await l(".overlay button").nth(0).click();
  await expect(l("#challenge")).toBeHidden();
  await l(".overlay button").nth(1).click();
  await good();
  await expect(l(".overlay button").nth(1)).toHaveAttribute("aria-pressed","true");
  await expect(l(".overlay button").nth(1)).toHaveCSS("background-color","rgb(20, 62, 58)");
  await shot(page,"street");
  await l("#controls .primary").click();
  const model = page.frameLocator("iframe");
  await model.locator("[data-view=walk]").click();
  await model.locator("#slider").fill("56");
  await shot(page,"model");
  await l("#controls .primary").click();
  await expect(l(".route")).toHaveCount(1);
  await challenge(0);
  await l(".overlay button").nth(0).click();
  await expect(l(".wrong")).toHaveCount(1);
  for (const i of [1,2,0]) await l(".overlay button").nth(i).click();
  await good();
  await l("#controls .primary").click();
  await model.locator("#reset").click();
  await challenge(1);
  await shot(page,"role");
  const run = l(".actions .primary");
  await run.click();
  await expect(l("#challenge")).toBeHidden();
  const frame = await l(".finder").boundingBox();
  const photo = await l(".picture").boundingBox();
  await page.mouse.move(frame.x+10,frame.y+10);
  await page.mouse.down();
  await page.mouse.move(photo.x+10,photo.y+10,{steps:8});
  await page.mouse.up();
  await l("input").fill("90");
  await l(".finder").press("ArrowRight");
  await l(".finder").press("ArrowLeft");
  await run.click();
  await challenge(2);
  await run.click();
  await l("#journal").click();
  await expect(l("#cue")).toHaveText("合练中断");
  await page.keyboard.press("Escape");
  await run.click();
  await shot(page,"beat");
  for (let i=1;i<=4;i++) {
    await page.waitForFunction(i => document.querySelector("#cue").textContent === "合拍　"+i,i);
    await page.keyboard.press("Space");
  }
  await expect(l("#cue")).toHaveText("合拍 4 / 4");
  await expect(l("#beats [data-offset]")).toHaveCount(4);
  await challenge(3);
  await l("input").nth(0).fill("1");
  await l("input").nth(1).fill("2");
  await run.click();
  await good();
  await expect(l("#gap")).toHaveText("相距 1 格");
  await challenge(4);
  for (const [i,items] of [[0,[1,2,4]],[1,[0,2,3]],[2,[1,2,4]]]) {
    await expect(run).toBeDisabled();
    for (const j of items) await l(".bowls button").nth(j).click();
    await l(".stoves button").nth((i+1)%3).click();
    await run.click();
    await expect(l("#challenge")).toBeHidden();
    await l(".stoves button").nth(i).click();
    await run.click();
    await good();
    if (!i) await shot(page,"food");
    await challenge(i+5);
  }
  await l("#journal").click();
  await expect(l("#imprints .earned")).toHaveCount(8);
  await page.keyboard.press("Escape");
  await expect(l("#journal")).toBeFocused();
  await l("#reset").click();
  await expect(l("#tally")).toContainText("8 / 8");
  await page.close();
}

async function smallScreens() {
  const page = await openPage(390,844,true);
  const l = selector => page.locator(selector);
  for (const [width,height] of [[320,568],[360,740],[390,844],[768,1024],[844,390],[1024,768],[1366,768],[1600,900],[1920,1200]]) {
    await page.setViewportSize({width,height});
    for (const slug of slugs) {
      await visit(page,slug);
      await checkLayout(page);
    }
  }
  await page.setViewportSize({width:390,height:844});
  await visit(page,"street");
  await l(".overlay button").nth(1).tap();
  await checkLayout(page);
  await l("#challenge").tap();
  await l("#trial form button").tap();
  await expect(l("#challenge")).toBeVisible();
  await l("#challenge").tap();
  await l("#answers button").nth(1).tap();
  await expect(l("#tally")).toContainText("1 / 8");
  await visit(page,"role");
  await l("input").fill("90");
  await l(".overlay").tap({position:{x:12,y:12}});
  await l(".actions .primary").tap();
  await expect(l("#challenge")).toBeVisible();
  await page.setViewportSize({width:320,height:568});
  for (const i of [1,5]) {
    await visit(page,slugs[i]);
    if (i === 1) {
      for (const n of [1,2,0]) await l(".overlay button").nth(n).tap();
    } else {
      for (const n of [1,2,4]) await l(".bowls button").nth(n).tap();
      await l(".stoves button").first().tap();
      await l(".actions .primary").tap();
    }
    await checkLayout(page);
    await l("#challenge").tap();
    await expect(l("#trial")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(l("#trial")).toBeHidden();
  }
  await page.close();
}

try {
  await tour();
  console.log("八站完成集印，三维对照、拖动取景、四拍合练、换位与备菜均通过");
  await smallScreens();
  expect(errors).toEqual([]);
  console.log("九种视口布局、触控和减少动效检查通过");
} finally {
  await browser.close();
}
