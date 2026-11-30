// ============================================================
// Cozy Kitchen — меню, холодильник с дверцей, кухня
// Сцены: menu -> fridge -> kitchen
// ============================================================

const W = 800;
const H = 600;

const PAL = {
  night:  0x2f2a45,
  orange: 0xe8863c,
  cream:  0xf7ead2,
  wood:   0xb5622e,
  gold:   0xf5b942,
  dark:   0x1f1b30
};

const config = {
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: 'game-container',
  backgroundColor: '#2f2a45',
  scene: [MenuScene, FridgeScene, KitchenScene]
};


// Глобальное состояние между сценами
const REG = {
  basket: [] // выбранные из холодильника продукты
};

// ------------------ Общие утилиты ------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeButton(scene, x, y, w, label, onClick, small = false) {
  const h = small ? 38 : 46;
  const g = scene.add.graphics();
  const draw = (fill, line) => {
    g.clear();
    g.fillStyle(fill, 0.95);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(3, line, 1);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  };
  draw(PAL.cream, PAL.wood);
  const t = scene.add.text(0, 0, label, {
    fontFamily: 'Georgia, serif',
    fontSize: small ? '15px' : '18px',
    color: '#4a2c1a'
  }).setOrigin(0.5);
  const c = scene.add.container(x, y, [g, t]);
  c.setSize(w, h);
  c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
  c.on('pointerover', () => draw(PAL.gold, 0x8a4a1e));
  c.on('pointerout', () => draw(PAL.cream, PAL.wood));
  c.on('pointerdown', () => {
    scene.tweens.add({ targets: c, scale: 0.93, duration: 90, yoyo: true });
    onClick();
  });
  c.setDepth(20);
  return c;
}

function showToast(scene, msg) {
  const t = scene.add.text(W / 2, H - 50, msg, {
    fontFamily: 'Georgia, serif',
    fontSize: '18px',
    color: '#f7ead2',
    backgroundColor: 'rgba(31,27,48,0.9)',
    padding: { x: 14, y: 8 }
  }).setOrigin(0.5).setDepth(50).setAlpha(0);
  scene.tweens.add({
    targets: t, alpha: 1, y: H - 76, duration: 250, yoyo: true, hold: 1300,
    onComplete: () => t.destroy()
  });
}

function goTo(scene, key) {
  scene.cameras.main.fadeOut(400, 20, 17, 34);
  scene.time.delayedCall(420, () => scene.scene.start(key));
}

// ------------------ Иконки продуктов ------------------

const ITEM_DRAWERS = {
  egg: (ctx) => {
    ctx.fillStyle = '#fff3d6';
    ctx.strokeStyle = '#d9b26a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(24, 27, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  },
  milk: (ctx) => {
    ctx.fillStyle = '#f4f6f8'; rr(ctx, 15, 12, 18, 30, 5); ctx.fill();
    ctx.strokeStyle = '#9db6c9'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#9db6c9'; rr(ctx, 19, 6, 10, 7, 2); ctx.fill();
    ctx.fillStyle = '#e8863c'; rr(ctx, 15, 24, 18, 8, 2); ctx.fill();
  },
  butter: (ctx) => {
    ctx.fillStyle = '#f5d564'; rr(ctx, 8, 20, 32, 18, 4); ctx.fill();
    ctx.strokeStyle = '#c9a53a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f9e79b'; rr(ctx, 8, 20, 32, 7, 4); ctx.fill();
  },
  cheese: (ctx) => {
    ctx.fillStyle = '#f5b942';
    ctx.beginPath(); ctx.moveTo(6, 38); ctx.lineTo(24, 12); ctx.lineTo(42, 38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98a2a';
    ctx.beginPath(); ctx.arc(20, 32, 3, 0, Math.PI * 2); ctx.arc(31, 26, 2.5, 0, Math.PI * 2); ctx.fill();
  },
  tomato: (ctx) => {
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.arc(24, 28, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a7a3a';
    ctx.beginPath(); ctx.arc(24, 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b23a2a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(24, 28, 15, 0, Math.PI * 2); ctx.stroke();
  },
  herbs: (ctx) => {
    ctx.strokeStyle = '#4a7a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(24, 42); ctx.lineTo(24, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, 30); ctx.lineTo(12, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, 24); ctx.lineTo(36, 16); ctx.stroke();
    ctx.fillStyle = '#6aa04a';
    ctx.beginPath(); ctx.arc(12, 20, 4, 0, Math.PI * 2); ctx.arc(36, 16, 4, 0, Math.PI * 2); ctx.fill();
  }
};

function ensureItemTextures(scene) {
  for (const id in ITEM_DRAWERS) {
    if (!scene.textures.exists('item_' + id)) {
      const c = document.createElement('canvas');
      c.width = 48; c.height = 48;
      ITEM_DRAWERS[id](c.getContext('2d'));
      scene.textures.addCanvas('item_' + id, c);
    }
  }
}

// ------------------ Сцена: главное меню ------------------

class MenuScene extends Phaser.Scene {
  constructor() { super('menu'); }

  preload() {
    this.load.image('menu', 'assets/menu.jpg');
  }

  create() {
    this.cameras.main.fadeIn(500, 20, 17, 34);

    // Фон-картина: вписываем, сохраняя пропорции
    const img = this.add.image(W / 2, H / 2, 'menu');
    const s = Math.max(W / img.width, H / img.height);
    img.setScale(s * 1.02);

    // Затемнение сверху под заголовок
    this.add.rectangle(W / 2, 60, W, 130, 0x1f1b30, 0.4).setDepth(1);

    this.add.text(W / 2, 48, 'Cozy Kitchen', {
      fontFamily: 'Georgia, serif',
      fontSize: '54px',
      color: '#f7ead2',
      stroke: '#1f1b30',
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(2);

    this.add.text(W / 2, 96, 'домашняя кухня-кафе', {
      fontFamily: 'Georgia, serif',
      fontSize: '20px',
      color: '#f5b942',
      stroke: '#1f1b30',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(2);

    // Зоны слева
    makeButton(this, 92, 230, 152, '🧊 Холодильник', () => goTo(this, 'fridge'));
    makeButton(this, 92, 290, 152, '🧂 Специи',     () => showToast(this, 'Специи — в следующем обновлении'));
    makeButton(this, 92, 350, 152, '🚿 Раковина',   () => showToast(this, 'Раковина — в следующем обновлении'));

    // Зоны справа
    makeButton(this, 708, 200, 152, '🔥 Плита',     () => goTo(this, 'kitchen'));
    makeButton(this, 708, 260, 152, '♨️ Духовка',   () => showToast(this, 'Духовка — в следующем обновлении'));
    makeButton(this, 708, 320, 152, '🪵 Стол',      () => goTo(this, 'kitchen'));
    makeButton(this, 708, 380, 152, '🍽 Шкафчик',   () => showToast(this, 'Шкафчик — в следующем обновлении'));
    makeButton(this, 708, 440, 152, '📖 Рецепты',   () => showToast(this, 'Книга рецептов — скоро'));
  }
}

// ------------------ Сцена: холодильник ------------------

const FR_ITEMS = [
  { id: 'egg',    name: 'Яйца',     shelf: 0, col: 0 },
  { id: 'milk',   name: 'Молоко',   shelf: 0, col: 1 },
  { id: 'butter', name: 'Масло',    shelf: 1, col: 0 },
  { id: 'cheese', name: 'Сыр',      shelf: 1, col: 1 },
  { id: 'tomato', name: 'Помидоры', shelf: 2, col: 0 },
  { id: 'herbs',  name: 'Зелень',   shelf: 2, col: 1 }
];

class FridgeScene extends Phaser.Scene {
  constructor() { super('fridge'); }

  create() {
    this.cameras.main.fadeIn(500, 20, 17, 34);
    ensureItemTextures(this);

    const fx = 280, fy = 90, fw = 260, fh = 440;

    // фон
    this.add.rectangle(W / 2, H / 2, W, H, PAL.night);
    // тёплый свет сверху
    this.add.ellipse(W / 2, 40, 640, 180, PAL.gold, 0.12).setDepth(1);
    // «пол»
    this.add.rectangle(W / 2, H - 20, W, 40, 0x241f36).setDepth(1);

    // корпус
    this.add.rectangle(fx + fw / 2, fy + fh / 2, fw + 18, fh + 18, PAL.dark).setDepth(2);

    // внутренняя камера
    this.add.rectangle(fx + fw / 2, fy + fh / 2, fw, fh, 0x3c3352).setDepth(3);

    // полки
    for (let i = 0; i < 3; i++) {
      const sy = fy + 60 + i * 140;
      this.add.rectangle(fx + fw / 2, sy + 24, fw - 24, 8, 0x8fb3d9, 0.85).setDepth(4);
    }

    // заголовок
    this.add.text(W / 2, 40, 'Холодильник', {
      fontFamily: 'Georgia, serif',
      fontSize: '34px',
      color: '#f7ead2',
      stroke: '#1f1b30',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(10);

    this.hint = this.add.text(W / 2, 76, 'Нажми на дверцу', {
      fontFamily: 'Georgia, serif',
      fontSize: '18px',
      color: '#f5b942'
    }).setOrigin(0.5).setDepth(10);

    // продукты (появятся после открытия дверцы)
    this.items = [];
    FR_ITEMS.forEach((it) => {
      const ix = fx + 70 + it.col * 120;
      const iy = fy + 90 + it.shelf * 140;
      const img = this.add.image(ix, iy, 'item_' + it.id).setDepth(6).setScale(1.5);
      img.setVisible(false);
      img.setInteractive({ useHandCursor: true });
      img.on('pointerover', () => {
        img.setScale(1.75);
        this.hint.setText(it.name);
      });
      img.on('pointerout', () => {
        img.setScale(1.5);
        this.hint.setText('Выбирай, что нужно на стол');
      });
      img.on('pointerdown', () => this.addToBasket(it, img));
      this.items.push(img);
    });

    // дверца (петля справа, открывается влево-внутрь сцены)
    const door = this.add.container(fx + fw, fy, []).setDepth(10);
    const dg = this.add.graphics();
    dg.fillStyle(PAL.cream, 1);
    dg.fillRoundedRect(-fw, 0, fw, fh, 10);
    dg.fillStyle(0xe0d5c0, 1);
    dg.fillRoundedRect(-fw + 14, 14, fw - 28, 60, 8);   // верхняя секция (морозилка)
    dg.fillStyle(PAL.wood, 1);
    dg.fillRect(-34, fh / 2 - 44, 12, 88);              // ручка
    door.add(dg);
    door.setInteractive(new Phaser.Geom.Rectangle(-fw, 0, fw, fh), Phaser.Geom.Rectangle.Contains);
    door.on('pointerdown', () => this.openDoor(door), this);
    this.door = door;
    this.opened = false;

    // нижняя панель-корзина
    this.barPanel = this.add.rectangle(W / 2, H - 42, 620, 66, PAL.dark, 0.85).setDepth(19);
    this.barPanel.setStrokeStyle(2, PAL.wood, 1);
    this.basketIcons = [];
    this.renderBasket();

    makeButton(this, 700, H - 42, 150, 'На стол 🍳', () => {
      if (REG.basket.length === 0) {
        showToast(this, 'Сначала возьми продукты!');
        return;
      }
      goTo(this, 'kitchen');
    }, true);

    makeButton(this, 92, H - 42, 120, '← Меню', () => goTo(this, 'menu'), true);
  }

  openDoor(door) {
    if (this.opened) return;
    this.opened = true;
    this.hint.setText('Выбирай, что нужно на стол');

    this.tweens.add({
      targets: door,
      scaleX: 0.14,
      duration: 750,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        // продукты появляются с лёгким «пружинным» эффектом
        this.items.forEach((img, i) => {
          img.setVisible(true);
          img.setScale(0.2);
          this.tweens.add({
            targets: img, scale: 1.5,
            duration: 350, delay: i * 90,
            ease: 'Back.easeOut'
          });
        });
      }
    });
  }

  addToBasket(item, img) {
    if (REG.basket.includes(item.id)) {
      showToast(this, item.name + ' уже в корзинке');
      return;
    }
    REG.basket.push(item.id);

    // продукт «летит» в корзинку внизу
    const fly = this.add.image(img.x, img.y, 'item_' + item.id).setDepth(30).setScale(1.5);
    this.tweens.add({
      targets: fly,
      x: 160 + (REG.basket.length - 1) * 58,
      y: H - 42,
      scale: 1,
      duration: 500,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        fly.destroy();
        this.renderBasket();
      }
    });
    this.tweens.add({ targets: img, scale: 1.35, duration: 120, yoyo: true });
  }

  renderBasket() {
    this.basketIcons.forEach((ic) => ic.destroy());
    this.basketIcons = [];
    REG.basket.forEach((id, i) => {
      const icon = this.add.image(160 + i * 58, H - 42, 'item_' + id).setDepth(21);
      this.basketIcons.push(icon);
    });
  }
}

// ------------------ Сцена: кухня ------------------

class KitchenScene extends Phaser.Scene {
  constructor() { super('kitchen'); }

  create() {
    this.cameras.main.fadeIn(500, 20, 17, 34);
    ensureItemTextures(this);
    if (!this.textures.exists('kbg')) drawKitchenBg(this);
    if (!this.textures.exists('pan')) drawPanTexture(this);

    this.add.image(W / 2, H / 2, 'kbg').setDepth(-10);

    makeButton(this, 80, 36, 120, '← Меню', () => goTo(this, 'menu'), true);
    makeButton(this, 86, 88, 160, '🧊 Холодильник', () => goTo(this, 'fridge'), true);

    const hasEgg = REG.basket.includes('egg');
    this.hint = this.add.text(W / 2, 40,
      hasEgg ? 'Перетащи яйцо на сковородку 🍳' : 'Загляни в холодильник за продуктами 🧊',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '20px',
        color: '#f7ead2',
        backgroundColor: 'rgba(31,27,48,0.55)',
        padding: { x: 12, y: 6 }
      }).setOrigin(0.5).setDepth(10);

    // продукты с корзинки — на стол
    const spots = [
      { x: 330, y: 468 }, { x: 388, y: 460 }, { x: 448, y: 468 },
      { x: 505, y: 460 }, { x: 555, y: 468 }
    ];
    let si = 0;
    REG.basket.filter((id) => id !== 'egg').forEach((id) => {
      const p = spots[si % spots.length];
      si++;
      this.add.image(p.x, p.y, 'item_' + id).setDepth(3).setScale(1.4);
    });

    // сковородка на плите
    this.pan = this.add.image(170, 468, 'pan').setDepth(2);
    this.isCooking = false;

    // яйцо — перетаскиваемое
    if (hasEgg) {
      this.egg = this.add.image(430, 444, 'item_egg').setDepth(4).setScale(1.4);
      this.egg.setInteractive({ draggable: true, useHandCursor: true });

      this.input.on('drag', (pointer, obj, dragX, dragY) => {
        if (obj === this.egg && !this.isCooking) {
          obj.x = dragX;
          obj.y = dragY;
        }
      });

      this.input.on('dragend', (pointer, obj) => {
        if (obj !== this.egg || this.isCooking) return;
        const d = Phaser.Math.Distance.Between(obj.x, obj.y, this.pan.x, this.pan.y - 16);
        if (d <= 95) {
          obj.setPosition(this.pan.x, this.pan.y - 24);
          this.startCooking();
        } else {
          this.tweens.add({
            targets: obj, x: 430, y: 444,
            duration: 350, ease: 'Back.easeOut'
          });
        }
      });
    }
  }

  startCooking() {
    this.isCooking = true;
    this.hint.setText('Жарится…');

    const steam = this.time.addEvent({
      delay: 300,
      loop: true,
      callback: () => this.spawnSteam()
    });

    this.time.addEvent({
      delay: 3000,
      callback: () => {
        this.isCooking = false;
        steam.remove();
        this.hint.setText('Готово! Яичница 🎉');
        this.egg.setVisible(false);
        this.spawnFriedEgg();

        this.time.addEvent({
          delay: 2200,
          callback: () => {
            this.egg.setVisible(true).setPosition(430, 444);
            this.hint.setText('Ещё яичницу? Тяни новое яйцо 🥚');
          }
        });
      }
    });
  }

  spawnSteam() {
    const p = this.add.circle(
      this.pan.x + Phaser.Math.Between(-45, 45),
      this.pan.y - 28,
      Phaser.Math.Between(4, 8),
      0xffffff, 0.5
    ).setDepth(6);
    this.tweens.add({
      targets: p,
      y: p.y - Phaser.Math.Between(40, 70),
      alpha: 0, scale: 1.6,
      duration: 1200,
      onComplete: () => p.destroy()
    });
  }

  spawnFriedEgg() {
    if (!this.textures.exists('friedEgg')) {
      const c = document.createElement('canvas');
      c.width = 70; c.height = 54;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fffdf5';
      ctx.strokeStyle = '#e8d9a0';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(35, 30, 30, 20, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5b942';
      ctx.beginPath(); ctx.arc(35, 28, 11, 0, Math.PI * 2); ctx.fill();
      this.textures.addCanvas('friedEgg', c);
    }
    const fried = this.add.image(this.pan.x, this.pan.y - 20, 'friedEgg')
      .setDepth(5).setScale(0);
    this.tweens.add({ targets: fried, scale: 1, duration: 400, ease: 'Back.easeOut' });
  }
}

// ------------------ Рисуем кухню-фон ------------------

function drawKitchenBg(scene) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // стена в цветах картины-референса
  let grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#4a3f5e');
  grad.addColorStop(1, '#6b4a4a');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // тёплый солнечный свет слева
  grad = g.createLinearGradient(0, 0, 320, H);
  grad.addColorStop(0, 'rgba(248,190,110,0.30)');
  grad.addColorStop(1, 'rgba(248,190,110,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 340, H);

  // окно с пейзажем (как на референсе)
  const wx = 460, wy = 40, ww = 300, wh = 310;
  grad = g.createLinearGradient(0, wy, 0, wy + wh);
  grad.addColorStop(0, '#8fb0d6');
  grad.addColorStop(0.45, '#f0b46e');
  grad.addColorStop(1, '#e8863c');
  g.fillStyle = grad;
  rr(g, wx, wy, ww, wh, 18); g.fill();

  // холмы
  g.fillStyle = '#7a5570';
  g.beginPath();
  g.moveTo(wx, wy + wh * 0.62);
  g.quadraticCurveTo(wx + ww * 0.35, wy + wh * 0.34, wx + ww * 0.6, wy + wh * 0.55);
  g.quadraticCurveTo(wx + ww * 0.82, wy + wh * 0.72, wx + ww, wy + wh * 0.52);
  g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.closePath(); g.fill();
  g.fillStyle = '#5b3f52';
  g.beginPath();
  g.moveTo(wx, wy + wh * 0.85);
  g.quadraticCurveTo(wx + ww * 0.5, wy + wh * 0.68, wx + ww, wy + wh * 0.86);
  g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.closePath(); g.fill();

  // солнце
  g.fillStyle = 'rgba(255,236,170,0.95)';
  g.beginPath(); g.arc(wx + ww * 0.72, wy + 84, 26, 0, Math.PI * 2); g.fill();

  // рама окна
  g.strokeStyle = '#2f2a45'; g.lineWidth = 12;
  rr(g, wx, wy, ww, wh, 18); g.stroke();
  g.lineWidth = 9;
  g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
  g.beginPath(); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();

  // столешница-пол снизу
  grad = g.createLinearGradient(0, 425, 0, H);
  grad.addColorStop(0, '#b5622e');
  grad.addColorStop(1, '#8a4a22');
  g.fillStyle = grad;
  g.fillRect(0, 428, W, H - 428);
  g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    g.beginPath(); g.moveTo(0, 452 + i * 30); g.lineTo(W, 452 + i * 30); g.stroke();
  }

  // плита слева
  g.fillStyle = '#26222e';
  rr(g, 40, 438, 240, 150, 14); g.fill();
  g.fillStyle = '#171420';
  rr(g, 50, 448, 220, 26, 8); g.fill();
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = '#4a4456'; g.lineWidth = 6;
    g.beginPath(); g.arc(90 + i * 70, 502, 22, 0, Math.PI * 2); g.stroke();
  }

  // доска для готовки на столе
  g.fillStyle = '#e8d9b0';
  rr(g, 300, 442, 290, 52, 12); g.fill();
  g.strokeStyle = '#c9a97a'; g.lineWidth = 3;
  rr(g, 300, 442, 290, 52, 12); g.stroke();

  scene.textures.addCanvas('kbg', c);
}

function drawPanTexture(scene) {
  const c = document.createElement('canvas');
  c.width = 150; c.height = 90;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a3a3a';
  ctx.beginPath(); ctx.ellipse(68, 48, 58, 32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4d4d4d';
  ctx.beginPath(); ctx.ellipse(68, 44, 48, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2a';
  rr(ctx, 118, 40, 26, 14, 6); ctx.fill();
  scene.textures.addCanvas('pan', c);
}

// Запускаем игру ПОСЛЕ того, как объявлены все сцены-классы:
// иначе JavaScript падает с ошибкой «Cannot access ... before initialization».
const game = new Phaser.Game(config);
