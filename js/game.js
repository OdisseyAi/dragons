// Игровая логика
var Game = {
    level: 1,
    scroll: 0,
    speed: 175,
    length: 0,
    time: 0,
    coins: 0,
    hits: 0,
    bossActive: false,
    bossOn: false,
    running: false,
    paused: false,
    
    obstacles: [],
    enemySpawns: [],
    coinsList: [],
    bullets: [],
    enemyBullets: [],
    pickups: [],
    particles: [],
    
    init: function(level) {
        this.level = level;
        this.generateLevel(level);
        this.scroll = 0;
        this.time = 0;
        this.coins = 0;
        this.hits = 0;
        this.bossActive = false;
        this.bossOn = false;
        this.running = true;
        this.paused = false;
        
        // Инициализация игрока
        Player3D.hp = 3 + Save.upgrades[2];
        Player3D.maxHp = Player3D.hp;
        Player3D.inv = 2;
        Player3D.targetY = 0;
        Player3D.y = 0;
        
        Scene3D.updateTheme(Math.floor((level - 1) / 20) % 5);
        
        UI.showHUD();
        UI.hideOverlay();
    },
    
    generateLevel: function(n) {
        var seed = n * 7717 + 3;
        var rng = this.mulberry32(seed);
        
        this.speed = 175 + n * 1.5;
        this.length = Math.round(this.speed * (40 + n * 0.2));
        
        this.obstacles = [];
        this.enemySpawns = [];
        this.coinsList = [];
        
        var x = 700;
        var gap = Math.max(135, 190 - n * 0.6);
        var centerY = 0;
        var spacing = Math.max(220, 400 - n * 1.8);
        
        while (x < this.length - 300) {
            var r = rng();
            centerY = Math.max(gap / 2 + 4.5, Math.min(8 - gap / 2 - 4.5, centerY + (rng() - 0.5) * 24));
            
            if (r < 0.5) {
                this.obstacles.push({
                    x: x,
                    width: 7 + rng() * 4,
                    type: 0,
                    topHeight: centerY - gap / 2,
                    bottomHeight: 8 - centerY - gap / 2
                });
                for (var i = 0; i < 5; i++) {
                    this.coinsList.push({
                        x: x - 3 + i * 3,
                        y: centerY - Math.sin(i / 4 * Math.PI) * 2.2
                    });
                }
            } else if (r < 0.7) {
                this.obstacles.push({
                    x: x,
                    width: 8 + rng() * 5,
                    type: 1,
                    bottomHeight: 7 + rng() * 13
                });
            } else if (r < 0.9) {
                this.obstacles.push({
                    x: x,
                    width: 8 + rng() * 5,
                    type: 2,
                    topHeight: 7 + rng() * 13
                });
            } else if (n >= 2) {
                this.obstacles.push({
                    x: x,
                    width: 11,
                    type: 3,
                    y: 8 + rng() * 24,
                    radius: 3.4 + rng() * 1.2
                });
            } else {
                this.obstacles.push({
                    x: x,
                    width: 8,
                    type: 1,
                    bottomHeight: 8 + rng() * 9
                });
            }
            
            x += spacing * (0.8 + rng() * 0.4);
        }
        
        // Спавн врагов
        var ex = 800;
        var pool = [0, 1];
        if (n >= 3) pool.push(1);
        if (n >= 6) pool.push(2);
        if (n >= 18) pool.push(3);
        
        while (ex < this.length - 250) {
            this.enemySpawns.push({
                x: ex,
                y: 6 + rng() * 27,
                type: pool[Math.floor(rng() * pool.length)],
                phase: rng() * 6
            });
            ex += Math.max(150, 270 - n * 1.6) * (0.7 + rng() * 0.6);
        }
    },
    
    mulberry32: function(a) {
        return function() {
            a |= 0;
            a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    },
    
    update: function(dt) {
        if (!this.running || this.paused) return;
        
        this.time += dt;
        this.scroll += this.speed * dt;
        
        // Обновление игрока
        Player3D.update(dt, Input.keys);
        
        // Стрельба
        if ((Input.firing || Input.keys.f) && Player3D.fireCooldown <= 0) {
            Player3D.fireCooldown = 0.3 * Math.pow(0.88, Save.upgrades[0]);
            if (Player3D.rapidFire > 0) Player3D.fireCooldown *= 0.5;
            
            var pos = Player3D.getPosition();
            this.shoot(pos.x + 6, pos.y);
            
            if (Player3D.tripleShot > 0) {
                this.shoot(pos.x + 6, pos.y, -1.1);
                this.shoot(pos.x + 6, pos.y, 1.1);
            }
            
            Sound.play('fire');
        }
        
        // Спавн врагов
        for (var i = 0; i < this.enemySpawns.length; i++) {
            var es = this.enemySpawns[i];
            if (es.x - this.scroll < 30 && !es.spawned) {
                Enemies3D.spawnEnemy(es.type, 30, es.y);
                es.spawned = true;
            }
        }
        
        // Обновление врагов
        var playerPos = Player3D.getPosition();
        Enemies3D.update(dt, playerPos);
        
        // Коллизии пуль игрока с врагами
        for (var i = this.bullets.length - 1; i >= 0; i--) {
            var b = this.bullets[i];
            b.mesh.position.x += b.vx * dt;
            
            if (b.mesh.position.x > 50) {
                Scene3D.scene.remove(b.mesh);
                this.bullets.splice(i, 1);
                continue;
            }
            
            // Проверка попадания во врагов
            for (var j = Enemies3D.enemies.length - 1; j >= 0; j--) {
                var e = Enemies3D.enemies[j];
                var dx = b.mesh.position.x - e.mesh.position.x;
                var dy = b.mesh.position.y - e.mesh.position.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 3) {
                    e.hp -= 1 + Save.upgrades[1] * 0.5;
                    Scene3D.scene.remove(b.mesh);
                    this.bullets.splice(i, 1);
                    
                    if (e.hp <= 0) {
                        this.killEnemy(j, e.type);
                    }
                    break;
                }
            }
            
            // Проверка попадания в босса
            if (Enemies3D.boss && i < this.bullets.length) {
                var boss = Enemies3D.boss;
                var dx = b.mesh.position.x - boss.mesh.position.x;
                var dy = b.mesh.position.y - boss.mesh.position.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 5) {
                    boss.hp -= 1 + Save.upgrades[1] * 0.5;
                    Scene3D.scene.remove(b.mesh);
                    this.bullets.splice(i, 1);
                    
                    if (boss.hp <= 0) {
                        this.killBoss();
                    }
                }
            }
        }
        
        // Коллизии пуль врагов с игроком
        for (var i = Enemies3D.bullets.length - 1; i >= 0; i--) {
            var b = Enemies3D.bullets[i];
            var pos = Player3D.getPosition();
            var dx = b.mesh.position.x - pos.x;
            var dy = b.mesh.position.y - pos.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 2 && Player3D.inv <= 0) {
                if (Player3D.hurt()) {
                    this.end(false);
                    return;
                }
                Scene3D.scene.remove(b.mesh);
                Enemies3D.bullets.splice(i, 1);
            }
        }
        
        // Коллизии с врагами
        for (var i = Enemies3D.enemies.length - 1; i >= 0; i--) {
            var e = Enemies3D.enemies[i];
            var pos = Player3D.getPosition();
            var dx = e.mesh.position.x - pos.x;
            var dy = e.mesh.position.y - pos.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 4 && Player3D.inv <= 0) {
                if (Player3D.hurt()) {
                    this.end(false);
                    return;
                }
                this.killEnemy(i, e.type);
            }
        }
        
        // Коллизии с боссом
        if (Enemies3D.boss) {
            var boss = Enemies3D.boss;
            var pos = Player3D.getPosition();
            var dx = boss.mesh.position.x - pos.x;
            var dy = boss.mesh.position.y - pos.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 6 && Player3D.inv <= 0) {
                if (Player3D.hurt()) {
                    this.end(false);
                    return;
                }
            }
        }
        
        // Сбор монет
        for (var i = this.coinsList.length - 1; i >= 0; i--) {
            var c = this.coinsList[i];
            var cx = c.x - this.scroll;
            if (cx < -30) {
                this.coinsList.splice(i, 1);
                continue;
            }
            
            var pos = Player3D.getPosition();
            var dx = cx - pos.x;
            var dy = c.y - pos.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 2.5) {
                this.coins++;
                this.coinsList.splice(i, 1);
                Sound.play('coin');
                UI.updateHUD();
            }
        }
        
        // Проверка завершения уровня
        if (this.scroll >= this.length) {
            if (!this.bossOn && this.level % 10 === 0) {
                this.bossOn = true;
                Enemies3D.spawnBoss(this.level);
                UI.showHint('БОСС!');
            } else if (!this.bossOn) {
                this.end(true);
            }
        }
    },
    
    shoot: function(x, y, vyOffset) {
        vyOffset = vyOffset || 0;
        var bulletGeo = new THREE.SphereGeometry(0.4, 6, 4);
        var bulletMat = new THREE.MeshBasicMaterial({ color: 0xffd60a });
        var bullet = new THREE.Mesh(bulletGeo, bulletMat);
        bullet.position.set(x, y, 0);
        Scene3D.scene.add(bullet);
        
        this.bullets.push({
            mesh: bullet,
            vx: 60,
            vy: vyOffset
        });
    },
    
    killEnemy: function(index, type) {
        var e = Enemies3D.enemies[index];
        Enemies3D.removeEnemy(index);
        
        var coins = type === 3 ? 4 + Math.floor(this.level / 8) : 1 + Math.floor(this.level / 25);
        this.coins += coins;
        
        Sound.play('boom');
        UI.updateHUD();
    },
    
    killBoss: function() {
        Enemies3D.removeBoss();
        this.coins += 30 + Math.floor(this.level / 2);
        Sound.play('boom');
        this.end(true);
    },
    
    end: function(won) {
        this.running = false;
        
        if (won) {
            var stars = this.hits === 0 ? 3 : this.hits <= 2 ? 2 : 1;
            var bonus = this.level * 2;
            
            if (!Save.best[this.level] || Save.best[this.level] < stars) {
                Save.best[this.level] = stars;
            }
            if (this.level > Save.count) {
                Save.count = this.level;
            }
            
            Save.coins += this.coins + bonus;
            Save.save();
            
            Sound.play('win');
            
            if (this.level >= 100) {
                UI.showOverlay('ТЫ ПОВЕЛИТЕЛЬ ДРАКОНОВ!', 'Все 100 уровней пройдены', [
                    ['lvs', 'Уровни', true],
                    ['menu', 'В меню']
                ]);
            } else {
                UI.showOverlay('УРОВЕНЬ ' + this.level + ' ПРОЙДЕН', '★'.repeat(stars) + '  монет: ' + (this.coins + bonus), [
                    ['next', 'Дальше ▶', true],
                    ['shop', 'Кузница'],
                    ['retry', 'Ещё раз'],
                    ['menu', 'В меню']
                ]);
            }
        } else {
            Save.coins += Math.floor(this.coins / 2);
            Save.save();
            
            UI.showOverlay('ДРАКОН СБИТ', 'Уровень ' + this.level + ' · монет: ' + Math.floor(this.coins / 2), [
                ['retry', '↺ Заново', true],
                ['shop', 'Кузница'],
                ['menu', 'В меню']
            ]);
        }
    },
    
    clear: function() {
        for (var i = 0; i < this.bullets.length; i++) {
            Scene3D.scene.remove(this.bullets[i].mesh);
        }
        this.bullets = [];
        
        Enemies3D.clear();
    }
};
