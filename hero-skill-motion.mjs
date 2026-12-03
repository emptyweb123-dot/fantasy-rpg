export async function animateUntilAbort(element, frames, options, signal) {
  if (signal.aborted) return;
  const animation = element.animate(frames, options);
  const cancel = () => animation.cancel();
  signal.addEventListener('abort', cancel, { once: true });
  try {
    await animation.finished;
  } catch (error) {
    if (!signal.aborted) throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

export function cardCenter(card) {
  const rect = card.querySelector('img').getBoundingClientRect();
  return [rect.left + rect.width / 2, rect.top + rect.height / 2];
}

function stoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 144;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  let seed = 321;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = seed >>> 24;
    const value = 68 + grain % 153;
    pixels.data.set([value, value, value + 8, 38 + grain % 47], i);
  }
  ctx.putImageData(pixels, 0, 0);

  const cracks = [
    [[0,27],[28,40],[36,64],[59,75],[68,98],[89,112],[94,141],[112,164],[144,172]],
    [[59,75],[79,60],[96,63],[116,39],[144,24]],
    [[68,98],[45,113],[48,127],[22,143],[7,165]],
    [[89,112],[110,102],[125,79],[144,73]],
  ];
  for (const points of cracks) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = '#31283ef2';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#e7beffa8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  return `url("${canvas.toDataURL()}")`;
}

let stonePattern;

export function heroSkillMotion(field, signal) {
  const stoneSkins = new Map();

  function poseAtPortrait(layer, card, container) {
    const bounds = container.getBoundingClientRect();
    const rect = card.querySelector('img').getBoundingClientRect();
    Object.assign(layer.style, {
      left: rect.left - bounds.left - container.clientLeft + 'px',
      top: rect.top - bounds.top - container.clientTop + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    });
  }

  function clearStone(card) {
    stoneSkins.get(card)?.remove();
    stoneSkins.delete(card);
  }

  signal.addEventListener('abort', () => {
    for (const card of stoneSkins.keys()) clearStone(card);
  }, { once: true });

  async function effect(kind, [x, y], frames, duration, symbol = '') {
    if (signal.aborted) return;
    const bounds = field.getBoundingClientRect();
    const node = document.createElement('span');
    node.className = 'hero-skill-motion ' + kind;
    node.style.left = x - bounds.left + 'px';
    node.style.top = y - bounds.top + 'px';
    node.setAttribute('aria-hidden', 'true');
    node.textContent = symbol;
    field.append(node);
    try {
      await animateUntilAbort(node, frames, { duration, easing: 'ease-out' }, signal);
    } finally {
      node.remove();
    }
  }

  function trail(kind, from, to, curve, duration) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    return effect(kind, from, [
      { transform: 'translate(-50%,-50%) scale(.5)', opacity: .35 },
      { transform: `translate(${dx * .5 + curve}px,${dy * .5}px) translate(-50%,-50%) translateZ(28px) scale(1.12)`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) translate(-50%,-50%) scale(.65)`, opacity: .9 },
    ], duration);
  }

  function seal(kind, card, symbol = '', duration = 370) {
    return effect(kind, cardCenter(card), [
      { transform: 'translate(-50%,-50%) rotateX(58deg) rotateZ(-35deg) scale(.38)', opacity: .2 },
      { transform: 'translate(-50%,-50%) rotateX(23deg) scale(.91)', opacity: 1, offset: .5 },
      { transform: 'translate(-50%,-50%) rotateX(5deg) rotateZ(28deg) scale(1.22)', opacity: 0 },
    ], duration, symbol);
  }

  function sparks(card, kind) {
    const position = cardCenter(card);
    return Promise.all(Array.from({ length: 12 }, (_, index) => {
      const angle = index * Math.PI / 6;
      const radius = 19 + index % 4 * 8;
      return effect(kind, position, [
        { transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * radius}px,${Math.sin(angle) * radius}px) translateZ(${index % 4 * 12}px) scale(.16)`, opacity: 0 },
      ], 340);
    }));
  }

  async function heal(card, restoreHealth) {
    if (signal.aborted) return;
    const layer = document.createElement('div');
    layer.className = 'healing-frame';
    layer.setAttribute('aria-hidden', 'true');
    poseAtPortrait(layer, card, field);
    const glow = document.createElement('span');
    const flash = document.createElement('span');
    glow.className = 'healing-uplight';
    flash.className = 'healing-flash';
    layer.append(glow, flash);
    field.append(layer);
    try {
      const rise = { duration: 185, easing: 'ease-out', fill: 'forwards' };
      await Promise.all([
        animateUntilAbort(glow, [
          { opacity: 0, transform: 'scaleY(.28)' },
          { opacity: 1, transform: 'scaleY(1)' },
        ], rise, signal),
        animateUntilAbort(flash, [
          { opacity: 0, transform: 'translateX(-50%) scale(.38)' },
          { opacity: 1, transform: 'translateX(-50%) scale(1)' },
        ], rise, signal),
      ]);
      if (signal.aborted) return;
      restoreHealth();
      const fade = { duration: 530, easing: 'ease-out', fill: 'forwards' };
      await Promise.all([
        animateUntilAbort(glow, [{ opacity: 1 }, { opacity: .42, offset: .5 }, { opacity: 0 }], fade, signal),
        animateUntilAbort(flash, [
          { opacity: 1, transform: 'translateX(-50%) scale(1)' },
          { opacity: 0, transform: 'translateX(-50%) scale(1.24,.7)' },
        ], fade, signal),
      ]);
    } finally {
      layer.remove();
    }
  }

  async function petrify(source, target) {
    await trail('hero-skill-curse', cardCenter(source), cardCenter(target), 20, 390);
    if (signal.aborted || stoneSkins.has(target)) return;
    const skin = document.createElement('div');
    skin.className = 'hero-stone-skin';
    skin.setAttribute('aria-hidden', 'true');
    poseAtPortrait(skin, target, target);
    const portrait = target.querySelector('img').cloneNode();
    portrait.removeAttribute('id');
    skin.append(portrait);
    stonePattern ??= stoneTexture();
    if (stonePattern) skin.style.setProperty('--stone-texture', stonePattern);
    target.append(skin);
    stoneSkins.set(target, skin);
    await Promise.all([
      seal('hero-skill-stone-ring', target),
      animateUntilAbort(skin, [
        { clipPath: 'polygon(0 100%,100% 100%,100% 100%,76% 100%,51% 100%,25% 100%,0 100%)', filter: 'brightness(1.9)' },
        { clipPath: 'polygon(0 100%,100% 100%,100% 48%,76% 32%,51% 54%,25% 37%,0 52%)', filter: 'brightness(1.35)', offset: .47 },
        { clipPath: 'polygon(0 100%,100% 100%,100% 0,76% 0,51% 0,25% 0,0 0)', filter: 'brightness(1)' },
      ], { duration: 590, easing: 'ease-out' }, signal),
    ]);
  }

  async function shatter(card) {
    const skin = stoneSkins.get(card);
    if (!skin || signal.aborted) return;
    const edges = [[0, 0], [49, 0], [100, 0], [100, 49], [100, 100], [47, 100], [0, 100], [0, 54]];
    const jobs = edges.map(async ([x, y], index) => {
      const [nx, ny] = edges[(index + 1) % edges.length];
      const fragment = skin.cloneNode(true);
      fragment.classList.add('hero-stone-fragment');
      fragment.style.clipPath = `polygon(${x}% ${y}%, ${nx}% ${ny}%, 53% 46%)`;
      card.append(fragment);
      const dx = ((x + nx) / 2 - 53) * .92;
      const dy = ((y + ny) / 2 - 46) * .58;
      try {
        await animateUntilAbort(fragment, [
          { transform: 'translate3d(0,0,0)', opacity: 1 },
          { transform: `translate3d(${dx * .32}px,${dy * .32}px,16px) rotate(${index % 2 ? -6 : 6}deg)`, opacity: 1, offset: .26 },
          { transform: `translate3d(${dx}px,${dy + 46}px,42px) rotate(${index % 2 ? -34 : 34}deg)`, opacity: 0 },
        ], { duration: 540, easing: 'ease-in' }, signal);
      } finally {
        fragment.remove();
      }
    });
    clearStone(card);
    await Promise.all(jobs);
  }

  return {
    heal, petrify, shatter, clearStone,
    heavy(target) {
      return Promise.all([seal('hero-skill-quake', target), sparks(target, 'hero-skill-debris')]);
    },
    async fortify(source, targets) {
      const from = cardCenter(source);
      await Promise.all(targets.filter(target => target !== source).map(target =>
        trail('hero-skill-ward-pulse', from, cardCenter(target), 0, 240)));
      await Promise.all(targets.map(target => seal('hero-skill-ward', target, '', 520)));
    },
    slash(target) {
      return Promise.all([sparks(target, 'hero-skill-spark'), effect('hero-skill-slash', cardCenter(target), [
        { transform: 'translate(-50%,-54%) rotateX(48deg) rotateZ(-70deg) scale(.55)', opacity: 0 },
        { transform: 'translate(-50%,-54%) rotateX(28deg) rotateZ(-24deg) scale(1)', opacity: 1, offset: .33 },
        { transform: 'translate(-50%,-54%) rotateX(16deg) rotateZ(28deg) scale(1.12)', opacity: 0 },
      ], 360)]);
    },
    async guard(source, target) {
      const shield = seal('hero-skill-shield', target, '⬟', 590);
      await trail('hero-skill-bolt', cardCenter(source), cardCenter(target), 23, 320);
      await Promise.all([shield, sparks(target, 'hero-skill-frost')]);
    },
    async enchant(source, targets) {
      const from = cardCenter(source);
      await Promise.all([seal('hero-skill-rune', source, '✦'), ...targets.map((target, index) =>
        trail('hero-skill-mote', from, cardCenter(target), index % 2 ? -22 : 22, 330 + index * 24))]);
      await Promise.all(targets.map(target => seal('hero-skill-rune', target, '✦')));
    },
    revive(source) {
      return Promise.all([seal('hero-skill-rebirth', source, '✧', 520), sparks(source, 'hero-skill-spark')]);
    },
    silvanShot(source, target, skilled) {
      return trail(skilled ? 'hero-skill-orb' : 'hero-skill-arcane', cardCenter(source), cardCenter(target), 23, 365);
    },
    silvanImpact(target, skilled) {
      return skilled ? seal('hero-skill-drain-ring', target) : sparks(target, 'hero-skill-frost');
    },
    async drain(source, target) {
      const from = cardCenter(target);
      const to = cardCenter(source);
      await Promise.all([-27, -13, 0, 13, 27].map((curve, i) =>
        trail('hero-skill-drain', from, to, curve, 290 + i * 27)));
      await seal('hero-skill-drain-ring', source);
    },
  };
}
