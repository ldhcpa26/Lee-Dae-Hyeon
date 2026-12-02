"use strict";

(() => {
  const halfCycle = 5000;
  const fullCycle = 2 * halfCycle;
  const target = 3;
  const room = document.getElementById("room");
  const play = document.getElementById("play");
  const pauseButton = document.getElementById("pause");
  const instruction = document.getElementById("instruction");
  const tip = document.getElementById("tip");
  const dial = document.getElementById("dial-label");
  const countdown = document.getElementById("dial-time");
  const counter = document.getElementById("counter");
  const status = document.getElementById("announce");
  const lights = Array.from(document.querySelectorAll(".lights i"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let mode = "ready";
  let collected = 0;
  let tapped = false;
  let cycleStart = 0;
  let pausedAt = 0;
  let frame = 0;
  let lastPaint = 0;
  let lastCue = "";
  let lastSecond = -1;

  function changeMode(next) {
    mode = next;
    room.dataset.mode = next;
    pauseButton.hidden = next !== "running";
  }

  function setCounter() {
    counter.textContent = "숨결 " + collected + " / " + target;
    lights.forEach((light, i) => light.classList.toggle("lit", i < collected));
  }

  function setLight(intensity) {
    room.style.setProperty("--light", (.55 + .58 * intensity).toFixed(3));
    room.style.setProperty("--ring", (.58 + .42 * intensity).toFixed(3));
    room.style.setProperty("--halo", (.14 + .50 * intensity).toFixed(3));
  }

  function cueFor(t) {
    if (t < 4000) return "inhale";
    if (t < halfCycle) return "near";
    if (t <= 6600) return "turn";
    return "exhale";
  }

  function showCue(cue, inhale) {
    const phase = inhale ? "들이쉬기" : "내쉬기";
    dial.textContent = phase;
    if (tapped) {
      instruction.textContent = inhale ? "숨결 하나가 켜졌어요." : "이제 빛을 따라 천천히 내쉬어요.";
      tip.textContent = collected === target ? "이 날숨이 끝나면 세 번의 호흡이 완성돼요." : "날숨이 끝나면 다음 빛이 차올라요.";
    } else if (cue === "near" || cue === "turn") {
      instruction.textContent = "지금, 숨결을 남겨 보세요.";
      tip.textContent = "조명이나 ‘숨결 남기기’를 한 번 눌러주세요.";
    } else if (inhale) {
      instruction.textContent = "빛이 차오르는 동안 들이쉬어요.";
      tip.textContent = "원이 바깥 테두리에 닿을 때 한 번 눌러주세요.";
    } else {
      instruction.textContent = "빛이 잦아드는 동안 내쉬어요.";
      tip.textContent = "다음 들숨에도 숨결을 남길 수 있어요.";
    }
    status.textContent = phase + ". " + instruction.textContent;
  }

  function finish() {
    changeMode("done");
    cancelAnimationFrame(frame);
    setLight(.53);
    dial.textContent = "호흡 완료";
    countdown.textContent = "세 번의 숨결";
    instruction.textContent = "세 번의 숨결이 모였어요.";
    tip.textContent = "잠시 머물다가 편안할 때 다시 시작해 보세요.";
    play.textContent = "다시 호흡하기";
    status.textContent = instruction.textContent;
  }

  function update(now) {
    let elapsed = Math.max(0, now - cycleStart);
    if (elapsed >= fullCycle) {
      if (collected === target) {
        finish();
        return null;
      }
      cycleStart += Math.floor(elapsed / fullCycle) * fullCycle;
      elapsed = now - cycleStart;
      tapped = false;
      lastCue = "";
    }

    const inhale = elapsed < halfCycle;
    const phaseTime = inhale ? elapsed : elapsed - halfCycle;
    setLight((1 - Math.cos(2 * Math.PI * elapsed / fullCycle)) / 2);
    const second = Math.ceil((halfCycle - phaseTime) / 1000);
    if (second !== lastSecond) {
      countdown.textContent = second + "초";
      lastSecond = second;
    }
    const cue = cueFor(elapsed);
    const cueKey = cue + (tapped ? "-captured" : "");
    if (cueKey !== lastCue) {
      lastCue = cueKey;
      showCue(cue, inhale);
    }
    return elapsed;
  }

  function tick(now) {
    if (mode !== "running") return;
    if (now - lastPaint >= (reduced.matches ? 160 : 33)) {
      lastPaint = now;
      update(now);
    }
    if (mode === "running") frame = requestAnimationFrame(tick);
  }

  function run(resume) {
    const now = performance.now();
    if (!resume) {
      collected = 0;
      tapped = false;
      setCounter();
    }
    cycleStart = now - (resume ? pausedAt : 0);
    lastCue = "";
    lastSecond = -1;
    lastPaint = now;
    changeMode("running");
    play.textContent = "숨결 남기기";
    update(now);
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    if (mode !== "running") return;
    const elapsed = update(performance.now());
    if (elapsed === null) return;
    pausedAt = elapsed;
    cancelAnimationFrame(frame);
    changeMode("paused");
    dial.textContent = "잠시 멈춤";
    countdown.textContent = "이어갈 수 있어요";
    instruction.textContent = "편안할 때 이어가세요.";
    tip.textContent = "모은 숨결과 멈춘 위치가 남아 있어요.";
    play.textContent = "호흡 이어가기";
    status.textContent = "일시정지. " + instruction.textContent;
    if (!document.hidden) play.focus({preventScroll:true});
  }

  function capture() {
    const t = update(performance.now());
    if (t === null || tapped) return;
    const cue = cueFor(t);
    if (cue === "near" || cue === "turn") {
      tapped = true;
      collected++;
      setCounter();
      update(performance.now());
      status.textContent = counter.textContent + ". " + instruction.textContent;
    } else {
      tip.textContent = cue === "inhale" ? "조금 더 기다려 보세요. 빛이 가득 차면 눌러주세요." : "다음 빛이 가장 밝아질 때 눌러보세요.";
      status.textContent = tip.textContent;
    }
  }

  function act() {
    if (mode === "running") capture();
    else run(mode === "paused");
  }

  play.addEventListener("click", act);
  pauseButton.addEventListener("click", pause);
  room.addEventListener("click", () => { if (mode === "running") capture(); });
  document.addEventListener("keydown", event => {
    if (event.code !== "Space" || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.repeat) {event.preventDefault(); return;}
    if (event.target.closest("a, button, input, textarea, [contenteditable=true]")) return;
    event.preventDefault();
    act();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("pagehide", pause);
})();
