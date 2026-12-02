"use strict";

const byId = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const turn = document.querySelector(".page-turn");
let turnController;

function jumpToChapter(link, target) {
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  target.scrollIntoView({behavior: "instant", block: "start"});
  const title = target.querySelector("h2");
  if (title) {
    title.tabIndex = -1;
    title.focus({preventScroll: true});
  }
}

document.querySelectorAll("[data-turn]").forEach((link) => {
  link.addEventListener("click", async (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = byId(link.hash.slice(1));
    if (!target || typeof turn.animate !== "function") return;
    event.preventDefault();
    turnController?.abort();
    const controller = new AbortController();
    turnController = controller;
    const verb = link.dataset.turn.toUpperCase();
    turn.dataset.verb = verb;
    turn.firstElementChild.textContent = verb;
    if (reducedMotion.matches) {
      jumpToChapter(link, target);
      return;
    }
    turn.style.visibility = "visible";
    turn.style.transform = "none";
    const closed = verb === "GO" ? "inset(0 100% 0 0)" : "inset(49.9% 0)";
    const open = "inset(0 0 0 0)";
    const out = verb === "GO" ? "inset(0 0 0 100%)" : "inset(0 49.9%)";
    let animation;
    controller.signal.addEventListener("abort", () => animation?.cancel(), {once: true});
    try {
      animation = turn.animate([{clipPath: closed}, {clipPath: open}], {duration: 220, easing: "ease-in", fill: "both"});
      await animation.finished;
      jumpToChapter(link, target);
      animation.cancel();
      animation = turn.animate([{clipPath: open}, {clipPath: out}], {duration: 295, easing: "cubic-bezier(.3,.7,.2,1)", fill: "both"});
      await animation.finished;
    } catch (error) {
      if (!controller.signal.aborted) jumpToChapter(link, target);
    } finally {
      animation?.cancel();
      if (turnController === controller) {
        turn.style.visibility = "";
        turn.style.transform = "";
      }
    }
  });
});

const routeSteps = [
  {name: "가까운 스테이션에서", text: "앱에서 가까운 공유 스테이션을 찾고, 사용할 카밀을 골라 대여합니다."},
  {name: "주차된 차까지", text: "손잡이를 잡고 배터리 발판에 올라, 차가 있는 주차면까지 이동합니다."},
  {name: "차량 충전구에 연결", text: "차 옆에 정차한 뒤 발판 옆의 커넥터를 꺼내 뒷바퀴 위 충전구에 꽂습니다. 발판에 실린 배터리가 전력을 공급합니다."},
  {name: "도킹 공간으로 반납", text: "충전이 끝나면 케이블을 정리하고, 카밀을 타고 스테이션으로 돌아가 도킹합니다. 반납한 배터리는 다음 대여를 위해 충전됩니다."}
];
const senses = [
  {mode: "LULL / HEAT", name: "손바닥에 닿는 온기", text: "오브제를 가볍게 쥐고 손바닥에 전해지는 온도 변화에 맞춰 숨을 쉽니다.", file: "hygge-hand", alt: "손으로 쥔 아이보리색 명상 오브제"},
  {mode: "LOOM / LIGHT", name: "밝아지고 잦아드는 빛", text: "조명의 밝기가 천천히 달라지는 모습을 보며 들숨과 날숨의 속도를 맞춥니다.", file: "hygge-lamp", alt: "침대 옆에서 따뜻한 빛을 내는 휘게 조명"},
  {mode: "LOOP / TWIST", name: "손끝으로 느끼는 회전", text: "오브제의 회전 리듬을 손끝으로 느끼며 호흡에 집중합니다. 받침의 반복되는 물결은 이 움직임을 형태에 담은 것입니다.", file: "hygge", alt: "반복되는 물결 무늬 받침과 휘게 오브제"}
];

function bindChoices(attribute, select) {
  const buttons = [...document.querySelectorAll("[data-" + attribute + "]")];
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      select(index);
    });
    button.addEventListener("keydown", (event) => {
      const offset = {ArrowLeft: -1, ArrowRight: 1}[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = buttons[(index + offset + buttons.length) % buttons.length];
      next.focus();
      next.click();
    });
  });
}
function changeImage(img, item) {
  img.src = "assets/" + item.file + ".webp";
  img.alt = item.alt;
  if (!reducedMotion.matches && img.animate) {
    img.getAnimations().forEach((animation) => animation.cancel());
    img.animate([{opacity: .67}, {opacity: 1}], {duration: 200});
  }
}

bindChoices("route", (index) => {
  const item = routeSteps[index];
  byId("route-title").textContent = item.name;
  byId("route-copy").textContent = item.text;
  const link = byId("route-film");
  link.hidden = index === 3;
  link.dataset.seek = index === 2 ? "11.55" : "0";
  link.firstChild.textContent = index === 2 ? "충전 연결 장면 재생 " : "주행 장면 재생 ";
});

function setLight(enabled) {
  byId("sense-frame").classList.toggle("breathing", enabled);
  byId("light").setAttribute("aria-pressed", String(enabled));
  byId("light").textContent = enabled ? "빛의 리듬 멈추기" : "빛의 리듬 켜기";
}
byId("light").addEventListener("click", () => setLight(byId("light").getAttribute("aria-pressed") !== "true"));
bindChoices("sense", (index) => {
  const item = senses[index];
  setLight(false);
  byId("light").hidden = index !== 1;
  byId("sense-frame").dataset.mode = ["heat", "light", "twist"][index];
  byId("sense-mode").textContent = item.mode;
  byId("sense-caption").textContent = item.name;
  byId("sense-copy").textContent = item.text;
  changeImage(byId("sense-img"), item);
});

const film = document.querySelector("#film video");
const openChargeScene = new URLSearchParams(location.search).get("scene") === "charge";
let queuedTime = openChargeScene ? 11.55 : null;
film.addEventListener("loadedmetadata", () => {
  if (queuedTime !== null) {
    film.currentTime = queuedTime;
    queuedTime = null;
  }
});
if (openChargeScene) film.preload = "metadata";
document.querySelectorAll("[data-seek]").forEach((action) => {
  action.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const seconds = Number(action.dataset.seek);
    if (film.readyState > 0) film.currentTime = seconds;
    else queuedTime = seconds;
    film.play().catch(() => film.focus({preventScroll: true}));
  });
});
if ("IntersectionObserver" in window) {
  const navLinks = [...document.querySelectorAll('.mast nav a[href^="#"]')];
  const currentNav = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const link = navLinks.find((item) => item.hash === "#" + entry.target.id);
      if (entry.isIntersecting) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, {rootMargin: "-12% 0px -40% 0px"});
  navLinks.forEach((link) => currentNav.observe(byId(link.hash.slice(1))));
}
