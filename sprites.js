// Crisp Pixel-Art Canvas Renderer for «Тамагочи Нахал» (160x108 logical pixels)
class PixelRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.W = canvas.width;
    this.H = canvas.height;
    this.ink = '#1b2818';
    this.inkMid = '#3d5237';
    this.inkLight = '#6e8463';
    this.particles = [];
  }

  px(x, y, w = 1, h = 1, color = this.ink) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  spawnParticles(type, x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        type,
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -0.4 - Math.random() * 0.8,
        life: 36 + Math.random() * 20
      });
    }
  }

  drawRoom(state, tick) {
    // Floor line
    this.px(0, 88, this.W, 2, this.ink);
    // Subtle pixel floorboards
    for (let x = 8; x < this.W; x += 22) {
      this.px(x, 94, 10, 1, this.inkLight);
      this.px(x + 8, 101, 10, 1, this.inkLight);
    }

    // Window on left wall
    this.px(10, 12, 26, 22, this.ink);
    this.px(12, 14, 22, 18, '#b8c9a3');
    this.px(22, 14, 2, 18, this.ink);
    this.px(12, 22, 22, 2, this.ink);
    // Tiny cloud moving in window
    const cx = 14 + Math.floor((tick / 20) % 14);
    this.px(cx, 17, 5, 2, this.inkMid);

    // Luxury Item 1: Cat Bed OR Cardboard Box (left bottom)
    if (state.owned.includes('bed')) {
      // Plush royal cat bed
      this.px(12, 76, 30, 12, this.ink);
      this.px(14, 78, 26, 8, this.inkLight);
      this.px(16, 74, 22, 4, this.inkMid);
      // Little crown icon on bed
      this.px(24, 80, 6, 3, this.ink);
    } else {
      // Humble cardboard box
      this.px(12, 74, 24, 14, this.ink);
      this.px(14, 76, 20, 10, '#b8c9a3');
      this.px(12, 74, 24, 3, this.inkMid);
      // Tape stripe
      this.px(22, 74, 4, 12, this.inkLight);
    }

    // Luxury Item 2: Cat Tower (right side)
    if (state.owned.includes('tower')) {
      // Base
      this.px(126, 82, 26, 6, this.ink);
      // Pole
      this.px(137, 44, 5, 38, this.inkMid);
      this.px(138, 44, 1, 38, this.ink);
      // Mid shelf
      this.px(124, 62, 22, 4, this.ink);
      // Top perch
      this.px(126, 40, 26, 5, this.ink);
      this.px(128, 36, 22, 4, this.inkLight);
    }

    // Luxury Item 3: Golden Wi-Fi Litterbox (far right / shining)
    if (state.owned.includes('goldbox')) {
      this.px(116, 76, 22, 12, this.ink);
      this.px(118, 78, 18, 8, this.inkLight);
      // Wi-Fi waves pulsing above!
      if (Math.floor(tick / 12) % 2 === 0) {
        this.px(125, 70, 4, 1, this.ink);
        this.px(123, 67, 8, 1, this.ink);
        this.px(126, 73, 2, 2, this.ink);
      }
      // Sparkles
      if (Math.floor(tick / 8) % 2 === 0) {
        this.px(113, 73, 3, 1, this.ink);
        this.px(114, 72, 1, 3, this.ink);
      }
    }

    // Mess / Poop on floor if state.mess > 0
    for (let i = 0; i < state.mess; i++) {
      const mx = 42 + i * 24;
      const my = 80;
      this.px(mx + 2, my, 4, 2, this.ink);
      this.px(mx + 1, my + 2, 6, 3, this.ink);
      this.px(mx, my + 5, 8, 3, this.ink);
      // Stink lines
      const wave = Math.floor(tick / 10 + i) % 2;
      this.px(mx + 1 + wave, my - 5, 1, 3, this.inkMid);
      this.px(mx + 5 - wave, my - 6, 1, 3, this.inkMid);
    }
  }

  drawCat(state, tick) {
    const mood = state.mood; // idle, smug, eating, angry, fake_dead, phone, happy
    const bob = mood === 'fake_dead' ? 0 : Math.round(Math.sin(tick * 0.1) * 1.4);
    const x = Math.round(state.catX);
    const y = 52 + bob;

    if (mood === 'fake_dead') {
      // Cat dramatically upside down with X_X eyes
      this.px(x - 14, y + 18, 28, 14, this.ink);
      this.px(x - 12, y + 20, 24, 10, '#b8c9a3');
      // Paws sticking straight up
      this.px(x - 11, y + 10, 4, 8, this.ink);
      this.px(x - 4, y + 10, 4, 8, this.ink);
      this.px(x + 4, y + 10, 4, 8, this.ink);
      this.px(x + 10, y + 10, 4, 8, this.ink);
      // Head on left
      this.px(x - 24, y + 18, 12, 12, this.ink);
      this.px(x - 22, y + 20, 8, 8, '#b8c9a3');
      // X eyes
      this.px(x - 21, y + 22, 2, 2, this.ink);
      this.px(x - 19, y + 24, 2, 2, this.ink);
      this.px(x - 19, y + 22, 2, 2, this.ink);
      this.px(x - 21, y + 24, 2, 2, this.ink);
      // Little ghost floating up
      const gy = y - 2 - (tick % 24) * 0.5;
      this.px(x - 20, gy, 6, 6, this.inkMid);
      this.px(x - 19, gy + 2, 1, 1, '#b8c9a3');
      this.px(x - 16, gy + 2, 1, 1, '#b8c9a3');
      return;
    }

    // Shadow under cat
    this.px(x - 14, 86, 28, 2, this.inkMid);

    // Animated Tail
    const tailWag = Math.round(Math.sin(tick * 0.16) * 4);
    this.px(x + 12, y + 24, 6, 3, this.ink);
    this.px(x + 16, y + 18 + tailWag, 4, 8, this.ink);
    this.px(x + 18, y + 14 + tailWag, 4, 5, this.ink);

    // Chubby Cat Body
    this.px(x - 12, y + 14, 24, 18, this.ink);
    this.px(x - 10, y + 16, 20, 14, '#b8c9a3');
    // Stripes on belly
    this.px(x - 10, y + 20, 4, 2, this.inkMid);
    this.px(x + 6, y + 20, 4, 2, this.inkMid);
    this.px(x - 10, y + 25, 3, 2, this.inkMid);
    this.px(x + 7, y + 25, 3, 2, this.inkMid);

    // Paws
    this.px(x - 11, y + 31, 6, 4, this.ink);
    this.px(x + 5, y + 31, 6, 4, this.ink);

    // Head
    this.px(x - 14, y - 2, 28, 18, this.ink);
    this.px(x - 12, y, 24, 14, '#b8c9a3');

    // Ears
    this.px(x - 14, y - 8, 7, 6, this.ink);
    this.px(x - 12, y - 6, 3, 4, this.inkLight);
    this.px(x + 7, y - 8, 7, 6, this.ink);
    this.px(x + 9, y - 6, 3, 4, this.inkLight);

    // Crown if owns Golden Litterbox!
    if (state.owned.includes('goldbox')) {
      this.px(x - 6, y - 10, 12, 4, this.ink);
      this.px(x - 6, y - 13, 2, 3, this.ink);
      this.px(x - 1, y - 14, 2, 4, this.ink);
      this.px(x + 4, y - 13, 2, 3, this.ink);
    }

    // Whiskers
    this.px(x - 18, y + 7, 4, 1, this.ink);
    this.px(x - 18, y + 10, 4, 1, this.ink);
    this.px(x + 14, y + 7, 4, 1, this.ink);
    this.px(x + 14, y + 10, 4, 1, this.ink);

    // Eyes & Expression
    const blink = tick % 95 < 4;
    if (mood === 'smug' || state.audacity >= 80) {
      // Deal-with-it pixel sunglasses!
      this.px(x - 12, y + 3, 24, 2, this.ink);
      this.px(x - 10, y + 5, 8, 4, this.ink);
      this.px(x + 2, y + 5, 8, 4, this.ink);
      // Glint on glasses
      this.px(x - 8, y + 6, 2, 1, '#b8c9a3');
      this.px(x + 4, y + 6, 2, 1, '#b8c9a3');
      // Cheeky smirk
      this.px(x - 2, y + 11, 6, 2, this.ink);
      this.px(x + 4, y + 10, 2, 2, this.ink);
    } else if (mood === 'angry') {
      // Angry furrowed eyebrows
      this.px(x - 9, y + 3, 5, 2, this.ink);
      this.px(x - 6, y + 5, 3, 3, this.ink);
      this.px(x + 4, y + 3, 5, 2, this.ink);
      this.px(x + 3, y + 5, 3, 3, this.ink);
      // Open hissing mouth
      this.px(x - 4, y + 10, 8, 4, this.ink);
      this.px(x - 2, y + 11, 4, 2, '#b8c9a3');
      // Anger vein symbol
      if (Math.floor(tick / 6) % 2 === 0) {
        this.px(x + 15, y - 8, 5, 2, this.ink);
        this.px(x + 17, y - 10, 2, 6, this.ink);
      }
    } else if (mood === 'eating') {
      // Happy squint eyes
      this.px(x - 9, y + 5, 5, 2, this.ink);
      this.px(x + 4, y + 5, 5, 2, this.ink);
      // Chomp mouth
      if (Math.floor(tick / 8) % 2 === 0) {
        this.px(x - 3, y + 9, 6, 4, this.ink);
      } else {
        this.px(x - 3, y + 10, 6, 2, this.ink);
      }
      // Food bowl in front
      this.px(x - 24, y + 26, 12, 6, this.ink);
      this.px(x - 22, y + 24, 8, 2, this.inkMid);
    } else if (mood === 'happy') {
      // ^ ^ eyes
      this.px(x - 9, y + 6, 2, 2, this.ink);
      this.px(x - 7, y + 4, 2, 2, this.ink);
      this.px(x - 5, y + 6, 2, 2, this.ink);

      this.px(x + 3, y + 6, 2, 2, this.ink);
      this.px(x + 5, y + 4, 2, 2, this.ink);
      this.px(x + 7, y + 6, 2, 2, this.ink);
      // Cat smile :3
      this.px(x - 3, y + 10, 6, 2, this.ink);
    } else {
      // Default cheeky half-lidded eyes
      if (blink) {
        this.px(x - 9, y + 6, 5, 1, this.ink);
        this.px(x + 4, y + 6, 5, 1, this.ink);
      } else {
        this.px(x - 9, y + 4, 5, 5, this.ink);
        this.px(x - 8, y + 5, 2, 2, '#b8c9a3');
        this.px(x + 4, y + 4, 5, 5, this.ink);
        this.px(x + 5, y + 5, 2, 2, '#b8c9a3');
        // Cheeky eyelids
        this.px(x - 10, y + 3, 7, 2, this.ink);
        this.px(x + 3, y + 3, 7, 2, this.ink);
      }
      // Nose & mouth
      this.px(x - 1, y + 9, 2, 1, this.ink);
      this.px(x - 3, y + 11, 6, 1, this.ink);
    }

    // Tiny smartphone in paw when scrolling Avito!
    if (mood === 'phone' || (mood === 'idle' && Math.floor(tick / 90) % 3 === 1)) {
      this.px(x - 20, y + 14, 9, 13, this.ink);
      this.px(x - 18, y + 16, 5, 8, this.inkLight);
      // Scrolling line
      const sy = 17 + (Math.floor(tick / 8) % 5);
      this.px(x - 17, y + sy, 3, 1, this.ink);
    }
  }

  drawParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.type === 'heart') {
        this.px(p.x, p.y, 2, 2, this.ink);
        this.px(p.x + 3, p.y, 2, 2, this.ink);
        this.px(p.x + 1, p.y + 2, 3, 2, this.ink);
        this.px(p.x + 2, p.y + 4, 1, 1, this.ink);
      } else if (p.type === 'coin') {
        this.px(p.x, p.y, 4, 4, this.ink);
        this.px(p.x + 1, p.y + 1, 2, 2, '#b8c9a3');
      } else {
        this.px(p.x, p.y, 2, 2, this.ink);
      }
    }
  }

  render(state, tick) {
    this.ctx.clearRect(0, 0, this.W, this.H);
    this.drawRoom(state, tick);
    this.drawCat(state, tick);
    this.drawParticles();

    // Small status badge inside top-right of canvas if prank active
    if (state.buttonsPranked) {
      this.ctx.fillStyle = this.ink;
      this.ctx.fillRect(108, 4, 48, 11);
      this.ctx.fillStyle = '#b8c9a3';
      this.ctx.font = 'bold 7px monospace';
      this.ctx.fillText('ПРАНК!', 114, 12);
    }
  }
}

window.PixelRenderer = PixelRenderer;
