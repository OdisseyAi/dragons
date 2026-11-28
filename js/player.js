// Игрок (дракон + всадник)
var Player3D = {
    mesh: null,
    dragonMesh: null,
    riderMesh: null,
    y: 0,
    targetY: 0,
    hp: 3,
    maxHp: 3,
    inv: 0,
    shield: 0,
    rapidFire: 0,
    tripleShot: 0,
    fireCooldown: 0,
    tilt: 0,
    
    create: function(dragonIndex, riderIndex) {
        this.mesh = new THREE.Group();
        
        // Дракон (low-poly)
        this.dragonMesh = this.createDragon(dragonIndex);
        this.mesh.add(this.dragonMesh);
        
        // Всадник
        this.riderMesh = this.createRider(riderIndex);
        this.riderMesh.position.set(0, 2, 0);
        this.mesh.add(this.riderMesh);
        
        this.mesh.position.set(-10, 0, 0);
        Scene3D.scene.add(this.mesh);
    },
    
    createDragon: function(index) {
        var group = new THREE.Group();
        
        // Тело
        var bodyGeo = new THREE.BoxGeometry(6, 2, 2);
        var bodyMat = new THREE.MeshLambertMaterial({ color: this.getDragonColor(index, 0) });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        group.add(body);
        
        // Голова
        var headGeo = new THREE.SphereGeometry(1.5, 8, 6);
        var headMat = new THREE.MeshLambertMaterial({ color: this.getDragonColor(index, 1) });
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.set(3.5, 0.5, 0);
        group.add(head);
        
        // Крылья
        var wingGeo = new THREE.BoxGeometry(4, 0.3, 3);
        var wingMat = new THREE.MeshLambertMaterial({ color: this.getDragonColor(index, 2) });
        
        var leftWing = new THREE.Mesh(wingGeo, wingMat);
        leftWing.position.set(0, 1, 2);
        leftWing.rotation.z = 0.3;
        group.add(leftWing);
        
        var rightWing = new THREE.Mesh(wingGeo, wingMat);
        rightWing.position.set(0, 1, -2);
        rightWing.rotation.z = -0.3;
        group.add(rightWing);
        
        // Хвост
        var tailGeo = new THREE.ConeGeometry(0.8, 4, 6);
        var tailMat = new THREE.MeshLambertMaterial({ color: this.getDragonColor(index, 3) });
        var tail = new THREE.Mesh(tailGeo, tailMat);
        tail.position.set(-4, 0, 0);
        tail.rotation.z = Math.PI / 2;
        group.add(tail);
        
        return group;
    },
    
    createRider: function(index) {
        var group = new THREE.Group();
        
        // Тело всадника
        var bodyGeo = new THREE.BoxGeometry(1, 2, 1);
        var bodyMat = new THREE.MeshLambertMaterial({ color: this.getRiderColor(index, 1) });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        group.add(body);
        
        // Голова
        var headGeo = new THREE.SphereGeometry(0.6, 8, 6);
        var headMat = new THREE.MeshLambertMaterial({ color: 0xf6cfae });
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1.5;
        group.add(head);
        
        return group;
    },
    
    getDragonColor: function(index, part) {
        var colors = [
            [0x1b1d24, 0x0b0c10, 0x3b4258, 0x2b3042], // Беззубик
            [0xff86bd, 0xd94c8f, 0xffd6ea, 0xc8509f], // Гроза Смерти
            [0x9fd9ff, 0x4a90c8, 0xffffff, 0x6a8ad0], // Смертозуб
            [0xffc233, 0xc8820a, 0xfff0a0, 0xe0602a], // Громгильда
            [0xd9382a, 0x7a1a10, 0xff9a6a, 0x3a1a1a], // Жуткокрыл
            [0x7a4ad8, 0x3a1a78, 0xc8a8ff, 0x2a1a5a]  // Шепотень Смерти
        ];
        return colors[index][part];
    },
    
    getRiderColor: function(index, part) {
        var colors = [
            [0x4a2f1f, 0x6b4a2a], // Яннис
            [0xd9a05b, 0xc0396a], // София
            [0xc0502a, 0x2f6f4a], // Иккинг
            [0xe9d27a, 0x3a5aa8], // Астрид
            [0x8a3030, 0x7a3aa8], // Сморкл
            [0x222222, 0x8a2a2a]  // Рыбенокс
        ];
        return colors[index][part];
    },
    
    update: function(dt, keys) {
        // Движение
        if (keys.u) this.targetY -= 8 * dt;
        if (keys.d) this.targetY += 8 * dt;
        this.targetY = Math.max(-8, Math.min(8, this.targetY));
        
        this.y += (this.targetY - this.y) * 0.15;
        this.mesh.position.y = this.y;
        
        // Наклон
        var targetTilt = (this.targetY - this.y) * 0.05;
        this.tilt += (targetTilt - this.tilt) * 0.2;
        this.mesh.rotation.z = this.tilt;
        
        // Анимация крыльев
        if (this.dragonMesh) {
            var time = Date.now() * 0.005;
            this.dragonMesh.children[2].rotation.z = 0.3 + Math.sin(time) * 0.2;
            this.dragonMesh.children[3].rotation.z = -0.3 - Math.sin(time) * 0.2;
        }
        
        // Таймеры
        if (this.inv > 0) this.inv -= dt;
        if (this.rapidFire > 0) this.rapidFire -= dt;
        if (this.tripleShot > 0) this.tripleShot -= dt;
        if (this.fireCooldown > 0) this.fireCooldown -= dt;
    },
    
    hurt: function() {
        if (this.inv > 0) return false;
        if (this.shield) {
            this.shield = 0;
            this.inv = 1;
            return false;
        }
        this.hp--;
        this.inv = 1.4;
        if (this.hp <= 0) {
            return true; // Game over
        }
        return false;
    },
    
    getPosition: function() {
        return { x: this.mesh.position.x, y: this.mesh.position.y, z: this.mesh.position.z };
    }
};
