(() => {
  const hero = document.getElementById('curtain-hero');
  const canvas = document.getElementById('theater-curtains-canvas');
  const introEl = document.getElementById('curtain-intro');
  const revealedEl = document.getElementById('hero-revealed');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // =========================================================================
  // Exact port of TheaterCurtainsCanvas.jsx from mabete.js, driven by scroll
  // =========================================================================
  if (hero && canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let targetProgress = 0;
      let currentProgress = 0;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const computeScrollTarget = () => {
        const rect = hero.getBoundingClientRect();
        const scrollable = Math.max(hero.offsetHeight - window.innerHeight, 1);
        const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
        targetProgress = scrolled / scrollable;
      };

      resize();
      computeScrollTarget();
      window.addEventListener('resize', () => {
        resize();
        computeScrollTarget();
      });
      window.addEventListener('scroll', computeScrollTarget, { passive: true });

      const drawBackVerticalCurtain = (p, time) => {
        const linearBack = Math.max(0, Math.min(1, (p - 0.14) / 0.84));
        const backP = linearBack * linearBack * (3 - 2 * linearBack);
        const bottomY = height * (1 - backP * 1.06);
        if (bottomY <= -18) return;

        const foldCount = 22;
        const foldW = width / foldCount;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(width, -10);
        ctx.lineTo(width, bottomY);
        for (let i = foldCount; i >= 0; i -= 1) {
          const x = i * foldW;
          const sway = Math.sin(time * 0.0014 + i * 0.65) * 3 * (1 - backP * 0.7);
          const sag = (i % 2 === 0 ? 5 : -3) + sway;
          ctx.lineTo(x, bottomY + sag);
        }
        ctx.closePath();
        ctx.clip();

        for (let i = 0; i < foldCount; i += 1) {
          const x0 = i * foldW;
          const grad = ctx.createLinearGradient(x0, 0, x0 + foldW, 0);
          grad.addColorStop(0, '#040406');
          grad.addColorStop(0.28, '#101016');
          grad.addColorStop(0.5, '#171720');
          grad.addColorStop(0.76, '#0a0a0f');
          grad.addColorStop(1, '#030305');
          ctx.fillStyle = grad;
          ctx.fillRect(x0 - 0.5, -10, foldW + 1, bottomY + 24);
        }

        const vGrad = ctx.createLinearGradient(0, 0, 0, Math.max(10, bottomY));
        vGrad.addColorStop(0, 'rgba(0,0,0,0.65)');
        vGrad.addColorStop(0.3, 'rgba(0,0,0,0.12)');
        vGrad.addColorStop(0.85, 'rgba(0,0,0,0.28)');
        vGrad.addColorStop(1, 'rgba(0,0,0,0.75)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, -10, width, bottomY + 24);
        ctx.restore();
      };

      const drawSideDrape = (side, p, time) => {
        if (p >= 0.995) return;
        const isLeft = side === -1;

        const restTop = width * 0.21;
        const restTie = width * 0.13;
        const restBot = width * 0.18;

        const sweepT = Math.max(0, Math.min(1, p / 0.78));
        const sweepEase = sweepT * sweepT * (3 - 2 * sweepT);
        const offscreenOffset = sweepEase * (width * 0.27);

        const tieY = height * (0.62 - sweepEase * 0.08);
        const innerTopX = isLeft
          ? restTop - offscreenOffset
          : width - restTop + offscreenOffset;
        const innerTieX = isLeft
          ? restTie - offscreenOffset * 0.95
          : width - restTie + offscreenOffset * 0.95;
        const innerBotX = isLeft
          ? restBot - offscreenOffset
          : width - restBot + offscreenOffset;

        const outerX = isLeft ? -24 - offscreenOffset * 0.3 : width + 24 + offscreenOffset * 0.3;
        const folds = 8;
        const ripple = Math.sin(time * 0.0016 + (isLeft ? 0 : 2.1)) * (3 * (1 - p * 0.6));
        const layerAlpha = Math.max(0, Math.min(1, (1 - p) / 0.18));

        ctx.save();
        ctx.globalAlpha = layerAlpha;

        for (let i = 0; i < folds; i += 1) {
          const t0 = i / folds;
          const t1 = (i + 1) / folds;
          const lerp = (a, b, t) => a + (b - a) * t;
          const wave0 = Math.sin(time * 0.0018 + i * 0.9) * 2.2 * (1 - p * 0.6);
          const wave1 = Math.sin(time * 0.0018 + (i + 1) * 0.9) * 2.2 * (1 - p * 0.6);

          const top0 = lerp(outerX, innerTopX, t0);
          const top1 = lerp(outerX, innerTopX, t1);
          const mid0 = lerp(outerX, innerTieX + ripple, t0) + wave0;
          const mid1 = lerp(outerX, innerTieX + ripple, t1) + wave1;
          const bot0 = lerp(outerX, innerBotX + ripple * 0.6, t0) + wave0 * 1.2;
          const bot1 = lerp(outerX, innerBotX + ripple * 0.6, t1) + wave1 * 1.2;

          ctx.beginPath();
          ctx.moveTo(top0, -10);
          ctx.bezierCurveTo(
            lerp(top0, mid0, 0.35),
            tieY * 0.45,
            mid0,
            tieY * 0.82,
            mid0,
            tieY
          );
          ctx.bezierCurveTo(
            mid0,
            tieY + (height - tieY) * 0.35,
            lerp(mid0, bot0, 0.7),
            height * 0.86,
            bot0,
            height + 16
          );
          ctx.lineTo(bot1, height + 16);
          ctx.bezierCurveTo(
            lerp(mid1, bot1, 0.7),
            height * 0.86,
            mid1,
            tieY + (height - tieY) * 0.35,
            mid1,
            tieY
          );
          ctx.bezierCurveTo(
            mid1,
            tieY * 0.82,
            lerp(top1, mid1, 0.35),
            tieY * 0.45,
            top1,
            -10
          );
          ctx.closePath();

          const gx0 = Math.min(mid0, mid1);
          const gx1 = Math.max(mid0, mid1) + 0.1;
          const grad = ctx.createLinearGradient(gx0, 0, gx1, 0);
          grad.addColorStop(0, '#040406');
          grad.addColorStop(0.32, '#13131b');
          grad.addColorStop(0.52, '#1d1d28');
          grad.addColorStop(0.78, '#0b0b10');
          grad.addColorStop(1, '#030305');
          ctx.fillStyle = grad;
          ctx.fill();
        }

        // Soft inner edge velvet highlight
        ctx.beginPath();
        ctx.moveTo(innerTopX, -10);
        ctx.bezierCurveTo(
          innerTopX + (innerTieX - innerTopX) * 0.35,
          tieY * 0.45,
          innerTieX + ripple,
          tieY * 0.82,
          innerTieX + ripple,
          tieY
        );
        ctx.bezierCurveTo(
          innerTieX + ripple,
          tieY + (height - tieY) * 0.35,
          innerBotX + ripple * 0.6,
          height * 0.86,
          innerBotX + ripple * 0.6,
          height + 16
        );
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Braided Tie-Back Rope (Abraçadeira)
        const ropeAlpha = Math.max(0, Math.min(1, (0.82 - p) / 0.2));
        if (ropeAlpha > 0.02) {
          const wallX = isLeft ? -offscreenOffset * 0.4 : width + offscreenOffset * 0.4;
          const wallY = tieY - 78;
          const knotX = innerTieX + ripple + (isLeft ? 5 : -5);
          const knotY = tieY + 6;
          const ctrlX = wallX + (knotX - wallX) * 0.46;
          const ctrlY = knotY + 30;
          const dir = isLeft ? 1 : -1;

          ctx.save();
          ctx.globalAlpha = ropeAlpha * layerAlpha;

          // Cast shadow
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 6;
          ctx.beginPath();
          ctx.moveTo(wallX, wallY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, knotX, knotY);
          ctx.strokeStyle = '#6f5424';
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();

          // Main warm gold braided cord body
          ctx.beginPath();
          ctx.moveTo(wallX, wallY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, knotX, knotY);
          ctx.strokeStyle = '#b48f44';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Twisted braid ridges
          ctx.beginPath();
          ctx.moveTo(wallX, wallY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, knotX, knotY);
          ctx.strokeStyle = '#e4c67a';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.setLineDash([6, 6]);
          ctx.stroke();

          // Specular silk glint
          ctx.beginPath();
          ctx.moveTo(wallX, wallY - 1);
          ctx.quadraticCurveTo(ctrlX, ctrlY - 1, knotX, knotY - 1);
          ctx.strokeStyle = 'rgba(255, 244, 204, 0.75)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([2.5, 9.5]);
          ctx.stroke();
          ctx.setLineDash([]);

          const drawTassel = (tx, ty, scale, shadeAlpha) => {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(scale, scale);

            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(0, 4);
            ctx.strokeStyle = '#a8843b';
            ctx.lineWidth = 3.5;
            ctx.lineCap = 'round';
            ctx.stroke();

            const capGrad = ctx.createRadialGradient(-2.5, 4, 1, 0, 7, 10);
            capGrad.addColorStop(0, '#f7e4a8');
            capGrad.addColorStop(0.55, '#c49d4b');
            capGrad.addColorStop(1, '#5c4418');
            ctx.fillStyle = capGrad;
            ctx.beginPath();
            ctx.ellipse(0, 8, 7.5, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#e5c97f';
            ctx.beginPath();
            ctx.roundRect(-8.5, 11.5, 17, 4, 2);
            ctx.fill();
            ctx.strokeStyle = '#6b4f1d';
            ctx.lineWidth = 1;
            ctx.stroke();

            const skirtGrad = ctx.createLinearGradient(0, 15, 0, 56);
            skirtGrad.addColorStop(0, '#dfc06e');
            skirtGrad.addColorStop(0.45, '#b08b3e');
            skirtGrad.addColorStop(1, '#5e4519');
            ctx.fillStyle = skirtGrad;
            ctx.beginPath();
            ctx.moveTo(-7.5, 15);
            ctx.lineTo(7.5, 15);
            ctx.quadraticCurveTo(10.5, 36, 12.5, 55);
            ctx.quadraticCurveTo(0, 58, -12.5, 55);
            ctx.quadraticCurveTo(-10.5, 36, -7.5, 15);
            ctx.closePath();
            ctx.fill();

            for (let i = -4; i <= 4; i += 1) {
              const topX = i * 1.65;
              const botX = i * 2.6;
              ctx.beginPath();
              ctx.moveTo(topX, 16);
              ctx.lineTo(botX, 55);
              ctx.strokeStyle =
                i % 2 === 0
                  ? 'rgba(255, 241, 196, 0.34)'
                  : 'rgba(42, 28, 8, 0.45)';
              ctx.lineWidth = 1;
              ctx.stroke();
            }

            if (shadeAlpha > 0) {
              ctx.fillStyle = `rgba(0, 0, 0, ${shadeAlpha})`;
              ctx.fill();
            }
            ctx.restore();
          };

          drawTassel(knotX - dir * 7, knotY + 24, 0.88, 0.22);
          drawTassel(knotX + dir * 2, knotY + 20, 1.0, 0);

          // Large Sculpted Theater Knot
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 4;

          const backLoopGrad = ctx.createRadialGradient(
            knotX - dir * 5,
            knotY - 2,
            2,
            knotX - dir * 3,
            knotY + 2,
            13
          );
          backLoopGrad.addColorStop(0, '#ebd086');
          backLoopGrad.addColorStop(0.55, '#ad883c');
          backLoopGrad.addColorStop(1, '#523b14');
          ctx.fillStyle = backLoopGrad;
          ctx.beginPath();
          ctx.ellipse(knotX - dir * 3, knotY + 2, 11.5, 8.5, dir * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#4e3813';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          const frontLoopGrad = ctx.createRadialGradient(
            knotX + dir * 2,
            knotY - 3,
            2,
            knotX + dir * 1,
            knotY + 2,
            13
          );
          frontLoopGrad.addColorStop(0, '#fff0be');
          frontLoopGrad.addColorStop(0.42, '#d8b663');
          frontLoopGrad.addColorStop(0.8, '#96722d');
          frontLoopGrad.addColorStop(1, '#4a3512');
          ctx.fillStyle = frontLoopGrad;
          ctx.beginPath();
          ctx.ellipse(knotX + dir * 1.5, knotY + 2, 11, 8.5, -dir * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#5a4217';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          const coreGrad = ctx.createRadialGradient(
            knotX - 2,
            knotY - 1,
            1,
            knotX,
            knotY + 2,
            8
          );
          coreGrad.addColorStop(0, '#fff5d1');
          coreGrad.addColorStop(0.5, '#cfa852');
          coreGrad.addColorStop(1, '#644a1b');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(knotX, knotY + 2, 6.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 246, 214, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(knotX, knotY + 2, 4.5, -Math.PI * 0.75, Math.PI * 0.1);
          ctx.stroke();

          ctx.restore();
          ctx.restore();
        }

        ctx.restore();
      };

      const drawTopValance = (p) => {
        const liftY = p * 115;
        const valanceH = 68;
        if (valanceH - liftY <= -24) return;

        const swags = 3;
        const swagW = width / swags;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (1 - p) / 0.2));
        ctx.translate(0, -liftY);

        for (let s = 0; s < swags; s += 1) {
          const x0 = s * swagW - 10;
          const x1 = (s + 1) * swagW + 10;
          const cx = (x0 + x1) * 0.5;
          const depth = s === 1 ? valanceH + 14 : valanceH;

          ctx.beginPath();
          ctx.moveTo(x0, -10);
          ctx.lineTo(x1, -10);
          ctx.lineTo(x1, 14);
          ctx.quadraticCurveTo(cx, depth + 22, x0, 14);
          ctx.closePath();

          const grad = ctx.createLinearGradient(cx, 0, cx, depth);
          grad.addColorStop(0, '#050507');
          grad.addColorStop(0.55, '#14141d');
          grad.addColorStop(0.85, '#0b0b10');
          grad.addColorStop(1, '#040406');
          ctx.fillStyle = grad;
          ctx.fill();

          for (let r = 1; r <= 3; r += 1) {
            ctx.beginPath();
            ctx.moveTo(x0 + r * 14, 4);
            ctx.quadraticCurveTo(cx, depth * (0.45 + r * 0.16), x1 - r * 14, 4);
            ctx.strokeStyle = 'rgba(255,255,255,0.035)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }

        ctx.restore();
      };

      const render = (now) => {
        // Smooth damping toward scroll progress
        currentProgress += (targetProgress - currentProgress) * 0.14;
        if (Math.abs(targetProgress - currentProgress) < 0.0005) {
          currentProgress = targetProgress;
        }

        const p = currentProgress;
        ctx.clearRect(0, 0, width, height);

        drawBackVerticalCurtain(p, now);
        drawSideDrape(-1, p, now);
        drawSideDrape(1, p, now);
        drawTopValance(p);

        if (introEl) {
          const introOpacity = Math.max(0, 1 - p * 3.2);
          introEl.style.opacity = introOpacity.toFixed(3);
          introEl.style.transform = `translateY(${(-p * 36).toFixed(1)}px)`;
        }

        if (revealedEl) {
          const revP = Math.max(0, Math.min(1, (p - 0.18) / 0.65));
          revealedEl.style.opacity = revP.toFixed(3);
          revealedEl.style.transform = `translateY(${((1 - revP) * 24).toFixed(1)}px)`;
        }

        requestAnimationFrame(render);
      };

      requestAnimationFrame(render);
    }
  }

  // Scroll-reveal for cards and sections
  const revealTargets = document.querySelectorAll('.card, .pillar-card, .audience-item, .cta-box');
  revealTargets.forEach((el) => el.setAttribute('data-reveal', ''));

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.setAttribute('data-reveal', 'visible'));
  }

  // Interactive terminal preview
  const demoLog = document.getElementById('demo-log');
  const demoForm = document.getElementById('demo-form');
  const demoInput = document.getElementById('demo-input');
  const demoReset = document.getElementById('demo-reset');

  const initialHTML = demoLog ? demoLog.innerHTML : '';

  const responses = {
    'examinar mesa':
      'A mesa tem marcas de café e um roteiro impresso. Perto da borda, uma chave pequena reflete a luz do monitor.',
    'abrir gaveta':
      'Você puxa a gaveta entreaberta. Dentro há um disquete etiquetado como "Cartucho Demo" e um bilhete dobrado.',
    'conversar lau':
      'Lau levanta os olhos do caderno: "Cada sala que você cria aqui vira um palco. O leitor só precisa clicar ou perguntar."'
  };

  const runCommand = (raw) => {
    if (!demoLog) return;
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    const reply =
      responses[cmd] ||
      `Comando "${raw.trim()}" recebido. No editor da MABeTe, você define a resposta exata para cada ação do leitor.`;

    const pCmd = document.createElement('p');
    pCmd.style.color = '#10B981';
    pCmd.style.fontFamily = 'var(--font-mono)';
    pCmd.style.fontSize = '13px';
    pCmd.textContent = `> ${raw.trim()}`;

    const pReply = document.createElement('p');
    pReply.textContent = reply;

    demoLog.appendChild(pCmd);
    demoLog.appendChild(pReply);
    demoLog.scrollTop = demoLog.scrollHeight;
  };

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-cmd]');
    if (!target) return;
    runCommand(target.getAttribute('data-cmd') || '');
  });

  if (demoForm && demoInput) {
    demoForm.addEventListener('submit', (event) => {
      event.preventDefault();
      runCommand(demoInput.value);
      demoInput.value = '';
    });
  }

  if (demoReset && demoLog) {
    demoReset.addEventListener('click', () => {
      demoLog.innerHTML = initialHTML;
    });
  }
})();
