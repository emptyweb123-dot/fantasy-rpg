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

export function heroSkillMotion(field, signal) {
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

  return {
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
