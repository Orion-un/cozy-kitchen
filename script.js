// ============================================================
// Cozy Kitchen — MVP: кухня, холодильник, сковородка, яйцо
// Перетаскивай яйцо из холодильника на сковородку!
// ============================================================

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#f5f1e6',
  scene: {
    preload: preload,
    create: create,
    update: update
  }
};

const game = new Phaser.Game(config);

// Состояние
let egg = null;
let pan = null;
let fridge = null;
let isCooking = false;
let statusText = null;
let steamTimer = null;

const START_POS = { x: 100, y: 380 };
const SNAP_RADIUS = 90;

function preload() {
  // Картинки из assets (если файла нет — Phaser не упадёт, будет фон-заглушка).
  // Когда положишь свои спрайты в assets/, они подхватятся автоматически.
  this.load.image('bg', 'assets/bg-kitchen.png');
  this.load.image('fridge', 'assets/fridge.png');
  this.load.image('pan', 'assets/pan.png');
  this.load.image('egg', 'assets/egg.png');

  this.load.once('loaderror', (file) => {
    console.warn('Не найден ассет:', file.key, '— рисую заглушку');
  });
}

function create() {
  drawFallbacks(this);
  buildScene(this);
}

// Если assets пустые — создаём простые цветные заглушки,
// чтобы игра работала сразу, без картинок.
function drawFallbacks(scene) {
  const make = (key, color, w, h) => {
    if (scene.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    if (key === 'bg') {
      // Тёплый фон кухни с "солнечным" пятном в углу
      const grad = ctx.createLinearGradient(0, 0, 800, 600);
      grad.addColorStop(0, '#ffe9b8');
      grad.addColorStop(0.5, '#f5f1e6');
      grad.addColorStop(1, '#e8dfc8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Солнечный луч
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#fff6d6';
      ctx.beginPath();
      ctx.moveTo(600, 0);
      ctx.lineTo(800, 0);
      ctx.lineTo(500, 600);
      ctx.lineTo(300, 600);
      ctx.closePath();
      ctx.fill();
    } else if (key === 'egg') {
      // Яйцо — овал
      ctx.fillStyle = '#fff3d6';
      ctx.strokeStyle = '#d9b26a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (key === 'pan') {
      // Сковородка — тёмный овал с ручкой
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a2a';
      ctx.fillRect(w - 14, h / 2 - 7, 20, 14);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    }

    scene.textures.addCanvas(key, canvas);
  };

  make('bg', '#f5f1e6', 800, 600);
  make('fridge', '#8fb3d9', 120, 170);
  make('pan', '#3a3a3a', 150, 90);
  make('egg', '#fff3d6', 44, 56);
}

function buildScene(scene) {
  scene.add.image(400, 300, 'bg').setDepth(-10);

  // Холодильник
  fridge = scene.add.image(100, 460, 'fridge').setDepth(0);
  fridge.setInteractive({ useHandCursor: true });

  // Сковородка
  pan = scene.add.image(500, 480, 'pan').setDepth(1);

  // Яйцо
  egg = scene.add.image(START_POS.x, START_POS.y, 'egg').setDepth(5);
  egg.setInteractive({ draggable: true, useHandCursor: true });

  // Подсказка
  statusText = scene.add.text(400, 40, 'Перетащи яйцо на сковородку 🍳', {
    fontSize: '22px',
    fontFamily: 'Arial',
    color: '#5a4632',
    backgroundColor: 'rgba(255,255,255,0.7)',
    padding: { x: 12, y: 6 }
  }).setOrigin(0.5).setDepth(10);

  // Drag-and-drop
  scene.input.on('drag', (pointer, obj, dragX, dragY) => {
    if (obj === egg && !isCooking) {
      obj.x = dragX;
      obj.y = dragY;
    }
  });

  scene.input.on('dragend', (pointer, obj) => {
    if (obj !== egg || isCooking) return;
    const dist = Phaser.Math.Distance.Between(egg.x, egg.y, pan.x, pan.y - 20);
    if (dist <= SNAP_RADIUS) {
      egg.x = pan.x;
      egg.y = pan.y - 24;
      startCooking(scene);
    } else {
      // Плавно возвращаем яйцо к холодильнику
      scene.tweens.add({
        targets: egg,
        x: START_POS.x,
        y: START_POS.y,
        duration: 350,
        ease: 'Back.easeOut'
      });
    }
  });
}

function startCooking(scene) {
  isCooking = true;
  statusText.setText('Жарится…');

  // Пар над сковородкой
  steamTimer = scene.time.addEvent({
    delay: 300,
    loop: true,
    callback: () => spawnSteam(scene)
  });

  scene.time.addEvent({
    delay: 3000,
    callback: () => {
      isCooking = false;
      steamTimer.remove();
      statusText.setText('Готово! Яичница 🎉');
      egg.setVisible(false);
      spawnFriedEgg(scene);
    }
  });
}

function spawnSteam(scene) {
  const p = scene.add.circle(
    pan.x + Phaser.Math.Between(-40, 40),
    pan.y - 30,
    Phaser.Math.Between(4, 8),
    0xffffff,
    0.5
  ).setDepth(6);

  scene.tweens.add({
    targets: p,
    y: p.y - Phaser.Math.Between(40, 70),
    alpha: 0,
    scale: 1.6,
    duration: 1200,
    onComplete: () => p.destroy()
  });
}

function spawnFriedEgg(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 70;
  canvas.height = 54;
  const ctx = canvas.getContext('2d');
  // Белок
  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#e8d9a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(35, 30, 30, 20, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Желток
  ctx.fillStyle = '#f5b942';
  ctx.beginPath();
  ctx.arc(35, 28, 11, 0, Math.PI * 2);
  ctx.fill();

  const fried = scene.add.image(pan.x, pan.y - 18, scene.textures.addCanvas('friedEgg', canvas))
    .setDepth(5).setScale(0);
  scene.tweens.add({
    targets: fried,
    scale: 1,
    duration: 400,
    ease: 'Back.easeOut'
  });

  // Через 2 секунды — новая порция яиц
  scene.time.addEvent({
    delay: 2000,
    callback: () => {
      egg.setVisible(true).setPosition(START_POS.x, START_POS.y);
      statusText.setText('Ещё яичницу? Тяни новое яйцо 🥚');
    }
  });
}

function update() {
  // Пока пусто — место для будущей логики (таймеры, пар, звуки)
}
