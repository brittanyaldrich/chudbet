(() => {
  "use strict";

  /* ============ CONFIG ============ */
  const SYMBOLS = [
    { id: "wife-beater-chud",    src: "assets/cats/wife-beater-chud.png",    weight: 28, mult: 2,   name: "Wife Beater Chud" },
    { id: "durag-chud",          src: "assets/cats/durag-chud.png",          weight: 24, mult: 3,   name: "Durag Chud" },
    { id: "chinese-chud",        src: "assets/cats/chinese-chud.png",        weight: 18, mult: 6,   name: "Chinese Chud" },
    { id: "pimp-chud",           src: "assets/cats/pimp-chud.png",           weight: 14, mult: 10,  name: "Pimp Chud" },
    { id: "genie-chud",          src: "assets/cats/genie-chud.png",          weight: 10, mult: 20,  name: "Genie Chud" },
    { id: "tier-3-wizard-chud",  src: "assets/cats/tier-3-wizard-chud.png",  weight: 5,  mult: 50,  name: "Tier 3 Wizard Chud" },
    { id: "perturbed-chud",      src: "assets/cats/perturbed-chud.png",      weight: 1,  mult: 200, name: "JACKPOT: Perturbed Chud" },
  ];
  const JACKPOT_ID = "perturbed-chud";
  const TOTAL_WEIGHT = SYMBOLS.reduce((s, x) => s + x.weight, 0);
  const SYMBOL_H = window.innerWidth < 360 ? 86 : 106;
  const STRIP_LEN = 24;
  const TARGET_INDEX = STRIP_LEN - 2; // second-to-last slot lands centered
  const REEL_DELAYS = [0, 250, 500];
  const SPIN_DURATION = 1500;

  const START_BALANCE = 1000;
  const BET_STEPS = [5, 10, 25, 50, 100, 250];

  /* ============ STATE ============ */
  let balance = Number(localStorage.getItem("chudsino_balance")) || START_BALANCE;
  let betIndex = 1;
  let spinning = false;
  let muted = localStorage.getItem("chudsino_muted") === "1";
  let musicMuted = localStorage.getItem("chudsino_music_muted") === "1";

  /* ============ DOM ============ */
  const $ = (sel) => document.querySelector(sel);
  const balanceEl = $("#balance");
  const betAmountEl = $("#bet-amount");
  const spinBtn = $("#spin-btn");
  const spinLabel = $("#spin-label");
  const resultBanner = $("#result-banner");
  const machine = $("#machine");
  const app = $("#app");
  const muteBtn = $("#mute-btn");
  const musicBtn = $("#music-btn");
  const reelEls = [...document.querySelectorAll(".reel")];

  function currentBet() { return BET_STEPS[betIndex]; }

  function renderBalance(bump) {
    balanceEl.textContent = balance.toLocaleString();
    if (bump) {
      balanceEl.classList.remove("bump");
      void balanceEl.offsetWidth;
      balanceEl.classList.add("bump");
    }
    localStorage.setItem("chudsino_balance", String(balance));
  }
  function renderBet() { betAmountEl.textContent = currentBet(); }

  /* ============ WEIGHTED RNG ============ */
  function pickSymbol() {
    let r = Math.random() * TOTAL_WEIGHT;
    for (const s of SYMBOLS) {
      if (r < s.weight) return s;
      r -= s.weight;
    }
    return SYMBOLS[0];
  }
  function pickRandomFiller() {
    return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  }

  /* ============ REEL RENDER ============ */
  function buildStrip(reelEl, target) {
    const strip = reelEl.querySelector(".strip");
    strip.style.transition = "none";
    strip.style.transform = "translateY(0px)";
    strip.innerHTML = "";
    void strip.offsetWidth; // reflow

    const symbols = [];
    for (let i = 0; i < STRIP_LEN; i++) {
      if (i === TARGET_INDEX) symbols.push(target);
      else symbols.push(pickRandomFiller());
    }
    symbols.forEach((s, i) => {
      const div = document.createElement("div");
      div.className = "symbol symbol--" + s.id + (s.id === JACKPOT_ID ? " jackpot" : "") + (i === TARGET_INDEX ? " center" : "");
      const tile = document.createElement("div");
      tile.className = "tile";
      const img = document.createElement("img");
      img.src = s.src;
      img.alt = s.name;
      img.draggable = false;
      tile.appendChild(img);
      div.appendChild(tile);
      strip.appendChild(div);
    });
    return strip;
  }

  function spinReel(reelEl, target, delay) {
    return new Promise((resolve) => {
      const strip = buildStrip(reelEl, target);
      const finalY = -(TARGET_INDEX - 1) * SYMBOL_H;
      requestAnimationFrame(() => {
        setTimeout(() => {
          strip.style.transition = `transform ${SPIN_DURATION}ms cubic-bezier(.15,.85,.25,1)`;
          strip.style.transform = `translateY(${finalY}px)`;
          Sound.tick();
        }, delay);
        setTimeout(() => { Sound.reelLand(); resolve(); }, SPIN_DURATION + delay);
      });
    });
  }

  /* ============ GAME FLOW ============ */
  function setResultBanner(text, cls) {
    resultBanner.textContent = text;
    resultBanner.className = cls;
  }

  async function spin() {
    if (spinning) return;
    const bet = currentBet();
    if (balance < bet) {
      showBrokeModal();
      return;
    }
    spinning = true;
    balance -= bet;
    renderBalance(true);
    spinBtn.disabled = true;
    spinBtn.classList.add("spinning");
    setResultBanner("", "hidden");
    reelEls.forEach(r => r.classList.remove("win"));

    const results = [pickSymbol(), pickSymbol(), pickSymbol()];
    Sound.spinStart();
    chudBurst();

    await Promise.all(reelEls.map((el, i) => spinReel(el, results[i], REEL_DELAYS[i])));

    evaluateResult(results, bet);

    spinning = false;
    spinBtn.disabled = false;
    spinBtn.classList.remove("spinning");
  }

  function evaluateResult(results, bet) {
    const [a, b, c] = results;
    const allMatch = a.id === b.id && b.id === c.id;

    let matchedSymbol = null;
    let matchedReels = [];
    if (allMatch) {
      matchedSymbol = a; matchedReels = [0, 1, 2];
    } else if (a.id === b.id) {
      matchedSymbol = a; matchedReels = [0, 1];
    } else if (b.id === c.id) {
      matchedSymbol = b; matchedReels = [1, 2];
    } else if (a.id === c.id) {
      matchedSymbol = a; matchedReels = [0, 2];
    }

    if (matchedSymbol) {
      // a full 3-of-a-kind pays the listed multiplier; two matching reels pay half (min 1x) as a smaller, more frequent win
      const mult = allMatch ? matchedSymbol.mult : Math.max(1, Math.round(matchedSymbol.mult / 2));
      const payout = bet * mult;
      balance += payout;
      renderBalance(true);
      matchedReels.forEach(i => reelEls[i].classList.add("win"));

      if (allMatch && matchedSymbol.id === JACKPOT_ID) {
        setResultBanner(`🚨 JACKPOT!! +${payout.toLocaleString()} 🚨`, "jackpot");
        bigCelebration();
        Sound.jackpot();
        setTimeout(() => Sound.coinDrop(16), 500);
      } else {
        setResultBanner(`WINNER! +${payout.toLocaleString()} COINS`, "win");
        smallCelebration();
        Sound.win();
        Sound.coinDrop(Math.min(4 + mult, 12));
      }
    } else {
      const msgs = ["NO WIN", "TRY AGAIN", "SO CLOSE", "BETTER LUCK NEXT TIME", "SPIN AGAIN"];
      setResultBanner(msgs[Math.floor(Math.random() * msgs.length)], "lose");
      Sound.lose();
    }

    if (balance < currentBet()) {
      setTimeout(showBrokeModal, 900);
    }
  }

  function smallCelebration() {
    machine.classList.add("shake");
    setTimeout(() => machine.classList.remove("shake"), 400);
    Confetti.burst(40);
  }
  function bigCelebration() {
    machine.classList.add("shake");
    app.classList.add("flash");
    setTimeout(() => { machine.classList.remove("shake"); app.classList.remove("flash"); }, 900);
    Confetti.burst(180);
  }

  /* ============ SPIN BURST ============ */
  function chudBurst(count = 14) {
    const layer = $("#burst-layer");
    if (!layer) return;
    const rect = machine.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    for (let i = 0; i < count; i++) {
      const img = document.createElement("img");
      img.src = "assets/cats/chud.png";
      img.alt = "";
      img.className = "burst-chud";
      const angle = Math.random() * Math.PI * 2;
      const dist = 110 + Math.random() * 190;
      const size = 30 + Math.random() * 28;
      img.style.width = size + "px";
      img.style.left = originX + "px";
      img.style.top = originY + "px";
      img.style.setProperty("--tx", (Math.cos(angle) * dist).toFixed(0) + "px");
      img.style.setProperty("--ty", (Math.sin(angle) * dist).toFixed(0) + "px");
      img.style.setProperty("--rot", (Math.random() * 360 - 180).toFixed(0) + "deg");
      img.addEventListener("animationend", () => img.remove());
      layer.appendChild(img);
    }
  }

  /* ============ AMBIENT FLOATERS ============ */
  function spawnFloaters() {
    const layer = $("#floaters");
    if (!layer) return;
    const CHUD_COUNT = 7;
    const GLITTER_COUNT = 35;
    for (let i = 0; i < CHUD_COUNT; i++) {
      const img = document.createElement("img");
      img.src = "assets/cats/chud.png";
      img.alt = "";
      img.className = "floater-chud";
      const size = 28 + Math.random() * 38;
      img.style.width = size + "px";
      img.style.left = Math.random() * 100 + "%";
      img.style.animationDuration = (16 + Math.random() * 12) + "s";
      img.style.animationDelay = (-Math.random() * 25) + "s";
      layer.appendChild(img);
    }
    for (let i = 0; i < GLITTER_COUNT; i++) {
      const dot = document.createElement("span");
      dot.className = "glitter-dot";
      dot.style.left = Math.random() * 100 + "%";
      dot.style.top = Math.random() * 100 + "%";
      dot.style.animationDuration = (2 + Math.random() * 3.5) + "s";
      dot.style.animationDelay = (-Math.random() * 6) + "s";
      layer.appendChild(dot);
    }
  }

  /* ============ BROKE / BAILOUT ============ */
  function showBrokeModal() {
    if (balance >= currentBet()) return;
    $("#broke-modal").classList.remove("hidden");
  }
  $("#bailout-btn").addEventListener("click", () => {
    balance = START_BALANCE;
    renderBalance(true);
    $("#broke-modal").classList.add("hidden");
  });

  /* ============ CONTROLS ============ */
  $("#spin-btn").addEventListener("click", spin);
  $("#bet-up").addEventListener("click", () => {
    if (betIndex < BET_STEPS.length - 1) { betIndex++; renderBet(); Sound.click(); }
  });
  $("#bet-down").addEventListener("click", () => {
    if (betIndex > 0) { betIndex--; renderBet(); Sound.click(); }
  });
  $("#max-bet").addEventListener("click", () => {
    betIndex = BET_STEPS.length - 1; renderBet(); Sound.click();
  });
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    localStorage.setItem("chudsino_muted", muted ? "1" : "0");
    muteBtn.textContent = muted ? "🔇" : "🔊";
    Sound.setMuted(muted);
    if (!muted) Sound.click();
  });
  musicBtn.addEventListener("click", () => {
    musicMuted = !musicMuted;
    localStorage.setItem("chudsino_music_muted", musicMuted ? "1" : "0");
    musicBtn.textContent = musicMuted ? "🎵" : "🎶";
    musicBtn.classList.toggle("muted-icon", musicMuted);
    Sound.setMusicMuted(musicMuted);
    Sound.click();
  });

  // browsers block audio until a user gesture — kick off background music on the first tap/click
  function armMusicStart() {
    if (!musicMuted) Sound.startMusic();
    document.removeEventListener("pointerdown", armMusicStart);
    document.removeEventListener("keydown", armMusicStart);
  }
  document.addEventListener("pointerdown", armMusicStart);
  document.addEventListener("keydown", armMusicStart);

  // spacebar to spin on desktop testing
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); spin(); }
  });

  /* ============ INIT ============ */
  renderBalance(false);
  renderBet();
  muteBtn.textContent = muted ? "🔇" : "🔊";
  Sound.setMuted(muted);
  musicBtn.textContent = musicMuted ? "🎵" : "🎶";
  musicBtn.classList.toggle("muted-icon", musicMuted);
  Sound.setMusicMuted(musicMuted);

  // pre-fill reels with a static idle frame
  reelEls.forEach((el) => buildStrip(el, pickRandomFiller()));
  spawnFloaters();

})();
