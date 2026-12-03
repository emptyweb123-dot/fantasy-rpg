const chargeEnd = 170;
const flightEnd = 490;
const effectEnd = 820;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const sparks = Array.from({ length: 34 }, (_, index) => {
  const z = 1 - 2 * (index + .5) / 34;
  const radius = Math.sqrt(1 - z * z);
  const angle = index * goldenAngle;
  return {
    x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, z,
    speed: .55 + (index % 7) * .095,
  };
});

function emberSprite() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const ink = sprite.getContext('2d');
  const glow = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#fffce4');
  glow.addColorStop(.16, '#fff099');
  glow.addColorStop(.34, '#ffa133');
  glow.addColorStop(.58, '#ff480bad');
  glow.addColorStop(1, '#ff220000');
  ink.fillStyle = glow;
  ink.fillRect(0, 0, 64, 64);
  return sprite;
}

let ember;

export async function playAshFlame3D(field, origin, targets, signal) {
  const bounds = field.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !bounds.width || !bounds.height) return false;
  if (signal.aborted) return true;
  ember ??= emberSprite();

  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.ceil(bounds.width * scale);
  canvas.height = Math.ceil(bounds.height * scale);
  canvas.className = 'battle-ash-flame-3d';
  canvas.setAttribute('aria-hidden', 'true');
  ctx.scale(scale, scale);
  const [fromX, fromY] = origin;
  const size = Math.min(1, bounds.width / 430);
  field.append(canvas);

  function drawEmber(x, y, z, radius, opacity) {
    const perspective = 225 / (225 - z);
    const px = (x - bounds.left - bounds.width / 2) * perspective + bounds.width / 2;
    const py = (y - bounds.top - bounds.height / 2) * perspective + bounds.height / 2;
    const r = radius * perspective;
    ctx.globalAlpha = opacity;
    ctx.drawImage(ember, px - r, py - r, r * 2, r * 2);
  }

  function drawCloud(x, y, z, radius, time, opacity, exploding = false) {
    const sin = Math.sin(time);
    const cos = Math.cos(time);
    if (!exploding) drawEmber(x, y, z, radius * 1.6, opacity);
    for (const spark of sparks) {
      const spread = radius * spark.speed;
      const depth = z + (spark.x * sin + spark.z * cos) * spread;
      drawEmber(x + (spark.x * cos - spark.z * sin) * spread,
        y + spark.y * spread, depth, (exploding ? 5 : 9) * size * spark.speed, opacity);
    }
  }

  const start = performance.now();
  let frame;
  try {
    await new Promise(resolve => {
      function finish() {
        cancelAnimationFrame(frame);
        signal.removeEventListener('abort', finish);
        resolve();
      }

      function render(now) {
        const time = now - start;
        if (time >= effectEnd || signal.aborted) {
          finish();
          return;
        }

        ctx.clearRect(0, 0, bounds.width, bounds.height);
        ctx.globalCompositeOperation = 'lighter';
        if (time < chargeEnd) {
          const charge = time / chargeEnd;
          drawCloud(fromX, fromY, 0, (6 + charge * 21) * size, time / 42, charge);
        } else if (time < flightEnd) {
          const progress = (time - chargeEnd) / (flightEnd - chargeEnd);
          targets.forEach(([x, y], index) => {
            for (let tail = 4; tail >= 0; tail--) {
              const t = Math.max(0, progress - tail * .065);
              const arc = Math.sin(Math.PI * t);
              const flightX = fromX + (x - fromX) * t + arc * (index % 2 ? -15 : 15);
              const flightY = fromY + (y - fromY) * t;
              const flightZ = arc * 57;
              if (tail) drawEmber(flightX, flightY, flightZ, (21 - tail * 3) * size, .58 - tail * .1);
              else drawCloud(flightX, flightY, flightZ, 15 * size, time / 33 + index, .88);
            }
          });
        } else {
          const age = (time - flightEnd) / (effectEnd - flightEnd);
          targets.forEach(([x, y], index) => {
            const opacity = (1 - age) ** 1.6;
            const ring = (11 + age * 48) * size;
            ctx.globalAlpha = opacity * .8;
            ctx.strokeStyle = '#ffaf52';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(x - bounds.left, y - bounds.top, ring, ring * .45,
              index % 2 ? -.32 : .32, 0, Math.PI * 2);
            ctx.stroke();
            drawEmber(x, y, 0, (21 + age * 23) * size, opacity);
            drawCloud(x, y, 0, (13 + age * 73) * size, index * 1.45, opacity, true);
          });
        }
        frame = requestAnimationFrame(render);
      }

      signal.addEventListener('abort', finish, { once: true });
      frame = requestAnimationFrame(render);
    });
  } finally {
    canvas.remove();
  }
  return true;
}
