// Враги и боссы
var Enemies3D = {
    enemies: [],
    bullets: [],
    boss: null,
    
    spawnEnemy: function(type, x, y) {
        var mesh = new THREE.Group();
        
        // Тело врага
        var bodyGeo = new THREE.BoxGeometry(4, 1.5, 1.5);
        var colors = [0x4a8a3a, 0x8a3a8a, 0x5a6a7a, 0x8a4ab0];
        var bodyMat = new THREE.MeshLambertMaterial({ color: colors[type] });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        mesh.add(body);
        
        // Голова
        var headGeo = new THREE.SphereGeometry(1, 8, 6);
        var headMat = new THREE.MeshLambertMaterial({ color: colors[type] });
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.set(2.5, 0.3, 0);
        mesh.add(head);
        
        mesh.position.set(x, y, 0);
        Scene3D.scene.add(mesh);
        
        var hp = [2, 2, 3, 9][type];
        this.enemies.push({
            mesh: mesh,
            type: type,
            hp: hp,
            maxHp: hp,
            y0: y,
            time: 0,
            fireCooldown: 1.2
        });
    },
    
    spawnBoss: function(level) {
        var mesh = new THREE.Group();
        
        // Большое тело босса
        var bodyGeo = new THREE.BoxGeometry(8, 3, 3);
        var bodyMat = new THREE.MeshLambertMaterial({ color: 0x8a2a2a });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        mesh.add(body);
        
        // Голова
        var headGeo = new THREE.SphereGeometry(2, 8, 6);
        var headMat = new THREE.MeshLambertMaterial({ color: 0x8a2a2a });
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.set(5, 0.5, 0);
        mesh.add(head);
        
        mesh.position.set(50, 0, 0);
        Scene3D.scene.add(mesh);
        
        var hp = 40 + level * 2;
        this.boss = {
            mesh: mesh,
            hp: hp,
            maxHp: hp,
            time: 0,
            fireCooldown: 1.6
        };
    },
    
    update: function(dt, playerPos) {
        // Обновление врагов
        for (var i = this.enemies.length - 1; i >= 0; i--) {
            var e = this.enemies[i];
            e.time += dt;
            
            // Движение
            var speed = [110, 90, 100, 60][e.type];
            if (e.type < 2 || e.mesh.position.x > 20) {
                e.mesh.position.x -= speed * dt;
            }
            
            // Паттерны движения
            if (e.type === 1) {
                e.mesh.position.y = e.y0 + Math.sin(e.time * 2.2) * 5;
            } else if (e.type >= 2) {
                e.mesh.position.y += (playerPos.y - e.mesh.position.y) * 0.01;
                
                // Стрельба
                e.fireCooldown -= dt;
                if (e.fireCooldown <= 0 && e.mesh.position.x < 30) {
                    e.fireCooldown = [1.7, 2.1][e.type - 2];
                    this.shoot(e.mesh.position, playerPos);
                }
            }
            
            // Удаление
            if (e.mesh.position.x < -30) {
                Scene3D.scene.remove(e.mesh);
                this.enemies.splice(i, 1);
            }
        }
        
        // Обновление босса
        if (this.boss) {
            this.boss.time += dt;
            if (this.boss.mesh.position.x > 20) {
                this.boss.mesh.position.x -= 80 * dt;
            }
            this.boss.mesh.position.y = Math.sin(this.boss.time * 1.1) * 8;
            
            // Стрельба босса
            this.boss.fireCooldown -= dt;
            if (this.boss.fireCooldown <= 0 && this.boss.mesh.position.x < 30) {
                this.boss.fireCooldown = Math.max(0.7, 1.4 - Game.level * 0.006);
                this.shoot(this.boss.mesh.position, playerPos, 3);
            }
        }
        
        // Обновление пуль врагов
        for (var i = this.bullets.length - 1; i >= 0; i--) {
            var b = this.bullets[i];
            b.mesh.position.x += b.vx * dt;
            b.mesh.position.y += b.vy * dt;
            
            // Удаление
            if (b.mesh.position.x < -30 || b.mesh.position.y < -20 || b.mesh.position.y > 20) {
                Scene3D.scene.remove(b.mesh);
                this.bullets.splice(i, 1);
            }
        }
    },
    
    shoot: function(from, to, count) {
        count = count || 1;
        for (var i = 0; i < count; i++) {
            var angle = Math.atan2(to.y - from.y, to.x - from.x);
            if (count > 1) {
                angle += (i - (count - 1) / 2) * 0.3;
            }
            
            var speed = 250 + Game.level * 0.9;
            var vx = Math.cos(angle) * speed;
            var vy = Math.sin(angle) * speed;
            
            var bulletGeo = new THREE.SphereGeometry(0.5, 6, 4);
            var bulletMat = new THREE.MeshBasicMaterial({ color: 0xff3a1a });
            var bullet = new THREE.Mesh(bulletGeo, bulletMat);
            bullet.position.copy(from);
            Scene3D.scene.add(bullet);
            
            this.bullets.push({
                mesh: bullet,
                vx: vx,
                vy: vy
            });
        }
    },
    
    removeEnemy: function(index) {
        Scene3D.scene.remove(this.enemies[index].mesh);
        this.enemies.splice(index, 1);
    },
    
    removeBoss: function() {
        if (this.boss) {
            Scene3D.scene.remove(this.boss.mesh);
            this.boss = null;
        }
    },
    
    clear: function() {
        for (var i = 0; i < this.enemies.length; i++) {
            Scene3D.scene.remove(this.enemies[i].mesh);
        }
        this.enemies = [];
        
        for (var i = 0; i < this.bullets.length; i++) {
            Scene3D.scene.remove(this.bullets[i].mesh);
        }
        this.bullets = [];
        
        this.removeBoss();
    }
};
