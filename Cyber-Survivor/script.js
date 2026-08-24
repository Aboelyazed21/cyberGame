const Engine = {
    canvas: document.getElementById('game-canvas'),
    ctx: null,
    width: window.innerWidth,
    height: window.innerHeight,
    camera: { x: 0, y: 0 },
    keys: {},
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, leftDown: false },
    particles: [],
    floatingTexts: [],

    init() {
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        this.resize();
        window.addEventListener('resize', () => this.resize());

        window.addEventListener('keydown', e => this.keys[e.key.toLowerCase()] = true);
        window.addEventListener('keyup', e => this.keys[e.key.toLowerCase()] = false);

        this.canvas.addEventListener('mousemove', e => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        this.canvas.addEventListener('mousedown', e => {
            if (e.button === 0) this.mouse.leftDown = true;
        });

        this.canvas.addEventListener('mouseup', e => {
            if (e.button === 0) this.mouse.leftDown = false;
        });
    },

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    },

    updateCamera(targetX, targetY) {
        this.camera.x += (targetX - this.width / 2 - this.camera.x) * 0.1;
        this.camera.y += (targetY - this.height / 2 - this.camera.y) * 0.1;
        this.mouse.worldX = this.mouse.x + this.camera.x;
        this.mouse.worldY = this.mouse.y + this.camera.y;
    },

    clear() {
        this.ctx.fillStyle = '#02050e';
        this.ctx.fillRect(0, 0, this.width, this.height);
    },

    addParticle(x, y, color, speed, life, size) {
        const angle = Math.random() * Math.PI * 2;
        const vel = Math.random() * speed;

        this.particles.push({
            x,
            y,
            vx: Math.cos(angle) * vel,
            vy: Math.sin(angle) * vel,
            color,
            life,
            maxLife: life,
            size
        });
    },

    addFloatingText(x, y, text, color, size = 16) {
        this.floatingTexts.push({
            x,
            y,
            text,
            color,
            size,
            life: 1,
            maxLife: 1
        });
    },

    updateAndDrawEffects(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];

            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.92;
            p.vy *= 0.92;
            p.life -= dt;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }

            this.ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(
                p.x - this.camera.x,
                p.y - this.camera.y,
                p.size,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
        }

        this.ctx.globalAlpha = 1.0;
        this.ctx.font = 'bold 16px Orbitron';
        this.ctx.textAlign = 'center';

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            let ft = this.floatingTexts[i];

            ft.y -= 45 * dt;
            ft.life -= dt;

            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
                continue;
            }

            this.ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            this.ctx.fillStyle = ft.color;
            this.ctx.fillText(
                ft.text,
                ft.x - this.camera.x,
                ft.y - this.camera.y
            );
        }

        this.ctx.globalAlpha = 1.0;
    }
};

Engine.init();

const WEAPONS = {
    0: {
        name: "ASSAULT RIFLE",
        color: "#00f6ff",
        damage: 35,
        fireRate: 0.15,
        speed: 1400,
        spread: 0.03,
        maxAmmo: 90,
        type: 'auto',
        knockback: 220
    },
    1: {
        name: "HEAVY SHOTGUN",
        color: "#f2e300",
        damage: 50,
        fireRate: 0.6,
        speed: 1000,
        spread: 0.2,
        maxAmmo: 24,
        type: 'spread',
        count: 5,
        knockback: 400
    },
    2: {
        name: "SMG",
        color: "#00f6ff",
        damage: 25,
        fireRate: 0.08,
        speed: 1200,
        spread: 0.1,
        maxAmmo: 120,
        type: 'auto',
        knockback: 150
    },
    3: {
        name: "PLASMA SNIPER",
        color: "#ff0055",
        damage: 120,
        fireRate: 1.2,
        speed: 2800,
        spread: 0,
        maxAmmo: 10,
        type: 'pierce',
        knockback: 600
    }
};

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.speed = 340;
        this.hp = 100;
        this.maxHp = 100;
        this.armor = 100;
        this.maxArmor = 100;
        this.energy = 100;
        this.radius = 20;

        this.weaponIndex = 0;
        this.weapon = WEAPONS[this.weaponIndex];
        this.ammo = this.weapon.maxAmmo;
        this.fireTimer = 0;

        this.cooldowns = {
            dash: 0,
            shield: 0
        };

        this.shieldDuration = 0;
        this.invulnerable = 0;
    }

    update(dt) {
        let dx = 0;
        let dy = 0;

        if (Engine.keys['w']) dy -= 1;
        if (Engine.keys['s']) dy += 1;
        if (Engine.keys['a']) dx -= 1;
        if (Engine.keys['d']) dx += 1;

        if (dx !== 0 || dy !== 0) {
            let len = Math.hypot(dx, dy);
            dx /= len;
            dy /= len;
        }

        this.vx = dx * this.speed;
        this.vy = dy * this.speed;

        this.x = Math.max(
            this.radius,
            Math.min(
                2000 - this.radius,
                this.x + this.vx * dt
            )
        );

        this.y = Math.max(
            this.radius,
            Math.min(
                2000 - this.radius,
                this.y + this.vy * dt
            )
        );

        this.angle = Math.atan2(
            Engine.mouse.worldY - this.y,
            Engine.mouse.worldX - this.x
        );

        for (let i = 1; i <= 4; i++) {
            if (Engine.keys[i.toString()]) {
                this.weaponIndex = i - 1;
                this.weapon = WEAPONS[this.weaponIndex];
                this.ammo = this.weapon.maxAmmo;
                App.updateUI();
            }
        }

        if (this.cooldowns.dash > 0) {
            this.cooldowns.dash -= dt;
        }

        if (
            Engine.keys['shift'] &&
            this.cooldowns.dash <= 0 &&
            this.energy >= 20
        ) {
            this.x += Math.cos(this.angle) * 220;
            this.y += Math.sin(this.angle) * 220;
            this.invulnerable = 0.4;
            this.energy = Math.max(0, this.energy - 20);
            this.cooldowns.dash = 2.5;

            for (let i = 0; i < 12; i++) {
                Engine.addParticle(
                    this.x,
                    this.y,
                    '#00f6ff',
                    220,
                    0.4,
                    3
                );
            }

            App.updateUI();
        }

        if (this.cooldowns.shield > 0) {
            this.cooldowns.shield -= dt;
        }

        if (this.shieldDuration > 0) {
            this.shieldDuration -= dt;
            this.invulnerable = 0.2;
        }

        if (
            Engine.keys['e'] &&
            this.cooldowns.shield <= 0
        ) {
            this.shieldDuration = 4.0;
            this.cooldowns.shield = 10.0;

            Engine.addFloatingText(
                this.x,
                this.y - 30,
                "SHIELD ACTIVATED!",
                "#00f6ff",
                18
            );
        }

        if (this.energy < 100) {
            this.energy = Math.min(
                100,
                this.energy + dt * 10
            );

            App.updateUI();
        }

        if (
            this.invulnerable > 0 &&
            this.shieldDuration <= 0
        ) {
            this.invulnerable -= dt;
        }

        if (this.fireTimer > 0) {
            this.fireTimer -= dt;
        }

        const shieldEl = document.getElementById('shield-status');

        if (shieldEl) {
            if (this.shieldDuration > 0) {
                shieldEl.innerText = `ACTIVE (${Math.ceil(this.shieldDuration)}s)`;
                shieldEl.style.color = '#00f6ff';
            } else if (this.cooldowns.shield > 0) {
                shieldEl.innerText = `${Math.ceil(this.cooldowns.shield)}s`;
                shieldEl.style.color = '#ff2a4b';
            } else {
                shieldEl.innerText = 'READY';
                shieldEl.style.color = '#00ff66';
            }
        }
    }

    draw(ctx) {
        ctx.save();

        ctx.translate(
            this.x - Engine.camera.x,
            this.y - Engine.camera.y
        );

        if (this.shieldDuration > 0) {
            ctx.beginPath();
            ctx.arc(
                0,
                0,
                this.radius + 18,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = 'rgba(0, 246, 255, 0.15)';
            ctx.fill();

            ctx.lineWidth = 3;
            ctx.strokeStyle = '#00f6ff';
            ctx.shadowColor = '#00f6ff';
            ctx.shadowBlur = 20;
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        ctx.save();
        ctx.rotate(this.angle);

        ctx.fillStyle = '#0a1526';
        ctx.strokeStyle = '#00f6ff';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.roundRect(-15, -25, 30, 50, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#222';
        ctx.fillRect(10, 10, 35, 8);

        ctx.fillStyle = this.weapon.color;
        ctx.fillRect(15, 12, 10, 4);

        ctx.beginPath();
        ctx.moveTo(45, 14);
        ctx.lineTo(800, 14);
        ctx.strokeStyle = 'rgba(0, 246, 255, 0.1)';
        ctx.stroke();

        ctx.fillStyle = '#111';

        ctx.beginPath();
        ctx.arc(
            0,
            0,
            15,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00f6ff';
        ctx.shadowColor = '#00f6ff';
        ctx.shadowBlur = 10;

        ctx.beginPath();
        ctx.arc(
            0,
            0,
            15,
            -Math.PI / 4,
            Math.PI / 4
        );

        ctx.lineTo(0, 0);
        ctx.fill();

        ctx.restore();
        ctx.restore();
    }
}

const ENEMY_TYPES = {
    SCOUT: {
        hp: 50,
        speed: 90,
        color: '#ff0055',
        radius: 18,
        dmg: 8,
        isShooter: false,
        idealDist: 0
    },
    ASSAULT: {
        hp: 90,
        speed: 70,
        color: '#ff0055',
        radius: 20,
        dmg: 12,
        isShooter: true,
        idealDist: 220,
        fireRate: 2.0
    },
    TANK: {
        hp: 200,
        speed: 45,
        color: '#ff0055',
        radius: 28,
        dmg: 25,
        isShooter: false,
        idealDist: 0
    },
    BOSS: {
        hp: 800,
        speed: 50,
        color: '#f2e300',
        radius: 38,
        dmg: 35,
        isShooter: true,
        idealDist: 280,
        fireRate: 1.0
    }
};

class Enemy {
    constructor(x, y, typeName) {
        this.x = x;
        this.y = y;
        this.type = ENEMY_TYPES[typeName];
        this.hp = this.type.hp;
        this.maxHp = this.type.hp;
        this.angle = 0;
        this.attackTimer = 0;
        this.shootTimer = Math.random() * 2;
        this.pushVx = 0;
        this.pushVy = 0;
    }

    update(dt, player, allEnemies) {
        let dx = player.x - this.x;
        let dy = player.y - this.y;
        let dist = Math.hypot(dx, dy);

        this.angle = Math.atan2(dy, dx);

        let sepX = 0;
        let sepY = 0;

        for (let other of allEnemies) {
            if (other === this) continue;

            let dEx = this.x - other.x;
            let dEy = this.y - other.y;
            let dDist = Math.hypot(dEx, dEy);

            let minDist =
                this.type.radius +
                other.type.radius +
                30;

            if (dDist > 0 && dDist < minDist) {
                let force =
                    (minDist - dDist) / minDist;

                sepX +=
                    (dEx / dDist) *
                    force *
                    250;

                sepY +=
                    (dEy / dDist) *
                    force *
                    250;
            }
        }

        let moveVx = 0;
        let moveVy = 0;

        if (
            this.type.isShooter &&
            dist < this.type.idealDist
        ) {
            moveVx =
                -Math.cos(this.angle) *
                this.type.speed *
                0.7;

            moveVy =
                -Math.sin(this.angle) *
                this.type.speed *
                0.7;
        } else if (
            dist >
            this.type.radius +
            player.radius
        ) {
            moveVx =
                Math.cos(this.angle) *
                this.type.speed;

            moveVy =
                Math.sin(this.angle) *
                this.type.speed;
        }

        this.x +=
            (moveVx + sepX + this.pushVx) *
            dt;

        this.y +=
            (moveVy + sepY + this.pushVy) *
            dt;

        this.pushVx *= 0.85;
        this.pushVy *= 0.85;

        if (this.type.isShooter) {
            this.shootTimer -= dt;

            if (
                this.shootTimer <= 0 &&
                dist < 700
            ) {
                this.shootTimer =
                    this.type.fireRate;

                App.enemyShoot(
                    this.x,
                    this.y,
                    this.angle,
                    this.type.dmg
                );
            }
        }

        if (this.attackTimer > 0) {
            this.attackTimer -= dt;
        }

        if (
            dist <=
                this.type.radius +
                player.radius &&
            this.attackTimer <= 0 &&
            player.invulnerable <= 0
        ) {
            App.damagePlayer(this.type.dmg);

            this.attackTimer = 1.0;

            this.pushVx =
                -Math.cos(this.angle) * 250;

            this.pushVy =
                -Math.sin(this.angle) * 250;

            player.invulnerable = 0.3;
        }
    }

    draw(ctx) {
        ctx.save();

        ctx.translate(
            this.x - Engine.camera.x,
            this.y - Engine.camera.y
        );

        ctx.rotate(this.angle);

        ctx.fillStyle = '#1a050a';
        ctx.strokeStyle = this.type.color;
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.roundRect(
            -10,
            -this.type.radius,
            20,
            this.type.radius * 2,
            4
        );

        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#000';

        ctx.beginPath();

        ctx.arc(
            0,
            0,
            this.type.radius * 0.8,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = this.type.color;
        ctx.shadowColor = this.type.color;
        ctx.shadowBlur = 10;

        ctx.beginPath();

        ctx.arc(
            0,
            0,
            this.type.radius * 0.8,
            -Math.PI / 4,
            Math.PI / 4
        );

        ctx.lineTo(0, 0);
        ctx.fill();

        ctx.restore();
    }
}

class FallingFX {
    constructor() {
        this.x =
            Math.random() * App.arenaSize;

        this.y =
            Engine.camera.y - 50;

        this.type =
            Math.random() < 0.5
                ? 'blood'
                : 'heart';

        this.vy =
            Math.random() * 150 + 100;

        this.vx =
            (Math.random() - 0.5) * 50;

        this.size =
            Math.random() * 6 + 4;

        this.life = 5;
    }

    update(dt) {
        this.y += this.vy * dt;
        this.x += this.vx * dt;
        this.life -= dt;
    }

    draw(ctx) {
        ctx.save();

        ctx.translate(
            this.x - Engine.camera.x,
            this.y - Engine.camera.y
        );

        if (this.type === 'blood') {
            ctx.fillStyle = '#ff0033';
            ctx.shadowColor = '#ff0033';
            ctx.shadowBlur = 5;

            ctx.beginPath();

            ctx.arc(
                0,
                0,
                this.size * 0.7,
                0,
                Math.PI * 2
            );

            ctx.fill();
        } else {
            ctx.fillStyle = '#ff2a75';
            ctx.shadowColor = '#ff2a75';
            ctx.shadowBlur = 8;
            ctx.font = `${this.size * 3}px Arial`;
            ctx.fillText('❤️', 0, 0);
        }

        ctx.restore();
    }
}

const App = {
    state: 'BOOT',
    lastTime: 0,
    score: 0,
    wave: 1,
    kills: 0,
    targetKills: 15,

    player: null,
    enemies: [],
    bullets: [],
    enemyBullets: [],
    environmentalFX: [],
    arenaSize: 2000,
    gridSize: 100,

    init() {
        setTimeout(() => {
            document.addEventListener(
                'keydown',
                this.handleBootSkip.bind(this)
            );
        }, 1200);

        document
            .getElementById('btn-start')
            .addEventListener(
                'click',
                () => this.startMission()
            );

        document
            .getElementById('btn-retry')
            .addEventListener(
                'click',
                () => this.startMission()
            );
    },

    handleBootSkip() {
        if (this.state === 'BOOT') {
            document
                .getElementById('boot-sequence')
                .classList
                .remove('active');

            document
                .getElementById('main-menu')
                .classList
                .add('active');

            this.state = 'MENU';

            document.removeEventListener(
                'keydown',
                this.handleBootSkip
            );
        }
    },

    startMission() {
        document
            .querySelectorAll('.screen')
            .forEach(s =>
                s.classList.remove('active')
            );

        document
            .getElementById('game-hud')
            .classList
            .add('active');

        this.state = 'PLAY';

        this.player = new Player(
            this.arenaSize / 2,
            this.arenaSize / 2
        );

        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.environmentalFX = [];
        this.score = 0;
        this.wave = 1;
        this.kills = 0;
        this.targetKills = 15;

        Engine.particles = [];
        Engine.floatingTexts = [];

        this.spawnWave();
        this.updateUI();

        this.lastTime = performance.now();

        requestAnimationFrame(
            now => this.gameLoop(now)
        );
    },

    spawnWave() {
        this.announce(
            `WAVE ${this.wave} INCOMING`
        );

        let count = 4 + this.wave * 2;

        for (let i = 0; i < count; i++) {
            let angle =
                Math.random() * Math.PI * 2;

            let dist =
                700 + Math.random() * 400;

            let spawnX = Math.max(
                50,
                Math.min(
                    this.arenaSize - 50,
                    this.player.x +
                    Math.cos(angle) * dist
                )
            );

            let spawnY = Math.max(
                50,
                Math.min(
                    this.arenaSize - 50,
                    this.player.y +
                    Math.sin(angle) * dist
                )
            );

            let type = 'SCOUT';

            if (
                this.wave > 1 &&
                Math.random() > 0.4
            ) {
                type = 'ASSAULT';
            }

            if (
                this.wave > 2 &&
                Math.random() > 0.75
            ) {
                type = 'TANK';
            }

            this.enemies.push(
                new Enemy(
                    spawnX,
                    spawnY,
                    type
                )
            );
        }

        if (this.wave % 5 === 0) {
            this.announce(
                "WARNING: HEAVY UNIT DETECTED"
            );

            this.enemies.push(
                new Enemy(
                    this.player.x + 800,
                    this.player.y + 800,
                    'BOSS'
                )
            );
        }
    },

    announce(text) {
        const el =
            document.getElementById(
                'announcement'
            );

        el.innerText = text;
        el.classList.add('show');

        setTimeout(
            () => el.classList.remove('show'),
            2000
        );
    },

    handleShooting() {
        if (
            (Engine.keys[' '] ||
                Engine.mouse.leftDown) &&
            this.player.fireTimer <= 0 &&
            this.player.ammo > 0
        ) {
            let w = this.player.weapon;

            let px =
                this.player.x +
                Math.cos(this.player.angle) *
                45;

            let py =
                this.player.y +
                Math.sin(this.player.angle) *
                14;

            Engine.addParticle(
                px,
                py,
                '#fff',
                60,
                0.08,
                6
            );

            if (w.type === 'spread') {
                for (let i = 0; i < w.count; i++) {
                    let spreadAngle =
                        this.player.angle +
                        (Math.random() - 0.5) *
                        w.spread;

                    this.bullets.push({
                        x: px,
                        y: py,
                        vx:
                            Math.cos(spreadAngle) *
                            w.speed,
                        vy:
                            Math.sin(spreadAngle) *
                            w.speed,
                        dmg: w.damage,
                        color: w.color,
                        knockback: w.knockback,
                        pierce: false
                    });
                }
            } else {
                let spreadAngle =
                    this.player.angle +
                    (Math.random() - 0.5) *
                    w.spread;

                this.bullets.push({
                    x: px,
                    y: py,
                    vx:
                        Math.cos(spreadAngle) *
                        w.speed,
                    vy:
                        Math.sin(spreadAngle) *
                        w.speed,
                    dmg: w.damage,
                    color: w.color,
                    knockback: w.knockback,
                    pierce: w.type === 'pierce'
                });
            }

            this.player.ammo--;
            this.player.fireTimer =
                w.fireRate;

            document
                .getElementById('game-hud')
                .classList
                .remove('screen-shake');

            void document
                .getElementById('game-hud')
                .offsetWidth;

            document
                .getElementById('game-hud')
                .classList
                .add('screen-shake');

            this.updateUI();
        }
    },

    enemyShoot(x, y, angle, dmg) {
        this.enemyBullets.push({
            x,
            y,
            vx: Math.cos(angle) * 450,
            vy: Math.sin(angle) * 450,
            dmg,
            life: 2.5
        });
    },

    damagePlayer(amount) {
        let dmgToArmor = Math.min(
            this.player.armor,
            amount
        );

        this.player.armor -= dmgToArmor;
        this.player.hp -=
            amount - dmgToArmor;

        document.body.style.boxShadow =
            "inset 0 0 100px rgba(255,0,0,0.8)";

        setTimeout(
            () => document.body.style.boxShadow = "none",
            180
        );

        this.updateUI();

        if (this.player.hp <= 0) {
            this.state = 'END';

            document
                .getElementById('game-hud')
                .classList
                .remove('active');

            document
                .getElementById('end-screen')
                .classList
                .add('active');

            document
                .getElementById('end-title')
                .innerText =
                "OPERATIVE DOWN";

            document
                .getElementById('end-title')
                .className =
                "text-magenta";

            document
                .getElementById('end-score')
                .innerText =
                this.score;

            document
                .getElementById('end-kills')
                .innerText =
                this.kills;

            document
                .getElementById('end-wave')
                .innerText =
                this.wave;
        }
    },

    gameLoop(now) {
        if (this.state !== 'PLAY') return;

        let dt =
            (now - this.lastTime) / 1000;

        if (dt > 0.1) dt = 0.1;

        this.lastTime = now;

        Engine.clear();
        this.drawEnvironment();

        if (Math.random() < 0.1) {
            this.environmentalFX.push(
                new FallingFX()
            );
        }

        for (
            let i =
                this.environmentalFX.length - 1;
            i >= 0;
            i--
        ) {
            let fx =
                this.environmentalFX[i];

            fx.update(dt);
            fx.draw(Engine.ctx);

            if (
                fx.life <= 0 ||
                fx.y >
                    Engine.camera.y +
                    Engine.height +
                    100
            ) {
                this.environmentalFX.splice(i, 1);
            }
        }

        this.player.update(dt);

        Engine.updateCamera(
            this.player.x,
            this.player.y
        );

        this.handleShooting();

        for (
            let i =
                this.bullets.length - 1;
            i >= 0;
            i--
        ) {
            let b = this.bullets[i];

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            Engine.ctx.fillStyle = b.color;
            Engine.ctx.shadowColor = b.color;
            Engine.ctx.shadowBlur = 10;

            Engine.ctx.beginPath();

            Engine.ctx.arc(
                b.x - Engine.camera.x,
                b.y - Engine.camera.y,
                4,
                0,
                Math.PI * 2
            );

            Engine.ctx.fill();
            Engine.ctx.shadowBlur = 0;

            let hit = false;

            for (
                let j =
                    this.enemies.length - 1;
                j >= 0;
                j--
            ) {
                let e = this.enemies[j];

                if (
                    Math.hypot(
                        b.x - e.x,
                        b.y - e.y
                    ) <
                    e.type.radius + 8
                ) {
                    hit = true;
                    e.hp -= b.dmg;

                    let bAngle =
                        Math.atan2(
                            b.vy,
                            b.vx
                        );

                    e.pushVx +=
                        Math.cos(bAngle) *
                        b.knockback;

                    e.pushVy +=
                        Math.sin(bAngle) *
                        b.knockback;

                    for (let k = 0; k < 4; k++) {
                        Engine.addParticle(
                            b.x,
                            b.y,
                            '#f2e300',
                            250,
                            0.15,
                            2
                        );
                    }

                    if (e.hp <= 0) {
                        this.handleEnemyDeath(
                            j,
                            e
                        );
                    }

                    break;
                }
            }

            if (hit && !b.pierce) {
                this.bullets.splice(i, 1);
            } else if (
                b.x < 0 ||
                b.x > this.arenaSize ||
                b.y < 0 ||
                b.y > this.arenaSize
            ) {
                this.bullets.splice(i, 1);
            }
        }

        for (
            let i =
                this.enemyBullets.length - 1;
            i >= 0;
            i--
        ) {
            let eb =
                this.enemyBullets[i];

            eb.x += eb.vx * dt;
            eb.y += eb.vy * dt;
            eb.life -= dt;

            Engine.ctx.fillStyle = '#ff0055';
            Engine.ctx.shadowColor = '#ff0055';
            Engine.ctx.shadowBlur = 8;

            Engine.ctx.beginPath();

            Engine.ctx.arc(
                eb.x - Engine.camera.x,
                eb.y - Engine.camera.y,
                4,
                0,
                Math.PI * 2
            );

            Engine.ctx.fill();
            Engine.ctx.shadowBlur = 0;

            if (
                Math.hypot(
                    eb.x - this.player.x,
                    eb.y - this.player.y
                ) <
                    this.player.radius &&
                this.player.invulnerable <= 0
            ) {
                this.damagePlayer(eb.dmg);
                this.enemyBullets.splice(i, 1);
            } else if (
                eb.life <= 0 ||
                eb.x < 0 ||
                eb.x > this.arenaSize ||
                eb.y < 0 ||
                eb.y > this.arenaSize
            ) {
                this.enemyBullets.splice(i, 1);
            }
        }

        for (
            let i =
                this.enemies.length - 1;
            i >= 0;
            i--
        ) {
            this.enemies[i].update(
                dt,
                this.player,
                this.enemies
            );

            this.enemies[i].draw(
                Engine.ctx
            );
        }

        this.player.draw(Engine.ctx);

        Engine.updateAndDrawEffects(dt);
        this.updateMinimap();

        requestAnimationFrame(
            now => this.gameLoop(now)
        );
    },

    handleEnemyDeath(index, enemy) {
        this.enemies.splice(index, 1);

        for (let k = 0; k < 15; k++) {
            Engine.addParticle(
                enemy.x,
                enemy.y,
                enemy.type.color,
                350,
                0.4,
                3
            );
        }

        let pts =
            enemy.type.hp * 5;

        this.score += pts;
        this.kills++;

        Engine.addFloatingText(
            enemy.x,
            enemy.y,
            `+${pts}`,
            '#00f6ff'
        );

        this.updateUI();

        if (this.enemies.length === 0) {
            if (this.kills >= this.targetKills) {
                this.state = 'END';

                document
                    .getElementById('game-hud')
                    .classList
                    .remove('active');

                document
                    .getElementById('end-screen')
                    .classList
                    .add('active');

                document
                    .getElementById('end-title')
                    .innerText =
                    "MISSION COMPLETE";

                document
                    .getElementById('end-title')
                    .className =
                    "text-cyan";

                document
                    .getElementById('end-score')
                    .innerText =
                    this.score;

                document
                    .getElementById('end-kills')
                    .innerText =
                    this.kills;

                document
                    .getElementById('end-wave')
                    .innerText =
                    this.wave;
            } else {
                this.wave++;

                this.player.armor =
                    Math.min(
                        100,
                        this.player.armor + 40
                    );

                this.player.ammo =
                    this.player.weapon.maxAmmo;

                this.updateUI();

                setTimeout(
                    () => this.spawnWave(),
                    1800
                );
            }
        }
    },

    drawEnvironment() {
        const ctx = Engine.ctx;

        ctx.save();
        ctx.translate(
            -Engine.camera.x,
            -Engine.camera.y
        );

        ctx.strokeStyle =
            'rgba(0, 246, 255, 0.04)';

        ctx.lineWidth = 1;
        ctx.beginPath();

        for (
            let x = 0;
            x <= this.arenaSize;
            x += this.gridSize
        ) {
            ctx.moveTo(x, 0);
            ctx.lineTo(
                x,
                this.arenaSize
            );
        }

        for (
            let y = 0;
            y <= this.arenaSize;
            y += this.gridSize
        ) {
            ctx.moveTo(0, y);
            ctx.lineTo(
                this.arenaSize,
                y
            );
        }

        ctx.stroke();

        ctx.strokeStyle = '#00f6ff';
        ctx.lineWidth = 4;

        ctx.strokeRect(
            0,
            0,
            this.arenaSize,
            this.arenaSize
        );

        ctx.beginPath();

        ctx.arc(
            this.arenaSize / 2,
            this.arenaSize / 2,
            100,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle =
            'rgba(242, 227, 0, 0.15)';

        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.restore();
    },

    updateUI() {
        if (!this.player) return;

        document.getElementById(
            'val-hp'
        ).innerText =
            `${Math.floor(this.player.hp)}/${this.player.maxHp}`;

        document.getElementById(
            'bar-hp'
        ).style.width =
            `${Math.max(
                0,
                (this.player.hp /
                    this.player.maxHp) *
                    100
            )}%`;

        document.getElementById(
            'val-armor'
        ).innerText =
            `${Math.floor(this.player.armor)}/${this.player.maxArmor}`;

        document.getElementById(
            'bar-armor'
        ).style.width =
            `${Math.max(
                0,
                (this.player.armor /
                    this.player.maxArmor) *
                    100
            )}%`;

        document.getElementById(
            'val-energy'
        ).innerText =
            `${Math.floor(this.player.energy)}/100`;

        document.getElementById(
            'bar-energy'
        ).style.width =
            `${Math.max(
                0,
                this.player.energy
            )}%`;

        document.getElementById(
            'val-score'
        ).innerText =
            String(this.score).padStart(
                6,
                '0'
            );

        document.getElementById(
            'val-kills'
        ).innerText =
            this.kills;

        document.getElementById(
            'val-target'
        ).innerText =
            this.targetKills;

        document.getElementById(
            'val-wave'
        ).innerText =
            String(this.wave).padStart(
                2,
                '0'
            );

        document.getElementById(
            'val-weapon-name'
        ).innerText =
            this.player.weapon.name;

        document.getElementById(
            'val-ammo'
        ).innerText =
            this.player.ammo;

        document.getElementById(
            'val-max-ammo'
        ).innerText =
            this.player.weapon.maxAmmo;
    },

    updateMinimap() {
        const mm =
            document.getElementById(
                'minimap-blips'
            );

        mm.innerHTML = '';

        let pBlip =
            document.createElement('div');

        pBlip.className =
            'blip text-cyan bg-cyan';

        pBlip.style.left =
            `${(this.player.x / this.arenaSize) * 100}%`;

        pBlip.style.top =
            `${(this.player.y / this.arenaSize) * 100}%`;

        mm.appendChild(pBlip);

        this.enemies.forEach(e => {
            let eBlip =
                document.createElement('div');

            eBlip.className =
                'blip text-magenta bg-magenta';

            eBlip.style.left =
                `${(e.x / this.arenaSize) * 100}%`;

            eBlip.style.top =
                `${(e.y / this.arenaSize) * 100}%`;

            mm.appendChild(eBlip);
        });
    }
};

App.init();
