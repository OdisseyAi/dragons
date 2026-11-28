// Точка входа и игровой цикл
var Save = {
    count: 0,
    best: {},
    coins: 0,
    upgrades: [0, 0, 0],
    rider: 0,
    dragon: 0,
    quality: 'auto',
    autoLevel: 0,
    
    load: function() {
        try {
            var data = JSON.parse(localStorage.getItem('dragonriders3d'));
            if (data) {
                for (var k in data) this[k] = data[k];
            }
        } catch (e) {}
    },
    
    save: function() {
        try {
            localStorage.setItem('dragonriders3d', JSON.stringify(this));
        } catch (e) {}
    }
};

var Input = {
    keys: { u: 0, d: 0, f: 0 },
    firing: false,
    touchId: null,
    touchStartY: 0,
    playerStartY: 0,
    
    init: function() {
        var self = this;
        
        // Клавиатура
        document.addEventListener('keydown', function(e) {
            var k = e.key;
            if (k === 'ArrowUp' || k === 'w') self.keys.u = 1;
            else if (k === 'ArrowDown' || k === 's') self.keys.d = 1;
            else if (k === ' ' || k === 'z') {
                self.keys.f = 1;
                e.preventDefault();
            } else if (k === 'p' || k === 'Escape') {
                Game.paused = !Game.paused;
            }
        });
        
        document.addEventListener('keyup', function(e) {
            var k = e.key;
            if (k === 'ArrowUp' || k === 'w') self.keys.u = 0;
            else if (k === 'ArrowDown' || k === 's') self.keys.d = 0;
            else if (k === ' ' || k === 'z') self.keys.f = 0;
        });
        
        // Тач для движения
        var lz = document.getElementById('lz');
        lz.addEventListener('touchstart', function(e) {
            e.preventDefault();
            var t = e.changedTouches[0];
            self.touchId = t.identifier;
            self.touchStartY = t.clientY;
            self.playerStartY = Player3D.targetY;
        }, { passive: false });
        
        lz.addEventListener('touchmove', function(e) {
            e.preventDefault();
            for (var i = 0; i < e.changedTouches.length; i++) {
                var t = e.changedTouches[i];
                if (t.identifier === self.touchId && Game.running) {
                    Player3D.targetY = self.playerStartY + (t.clientY - self.touchStartY) * 0.03;
                    Player3D.targetY = Math.max(-8, Math.min(8, Player3D.targetY));
                }
            }
        }, { passive: false });
        
        lz.addEventListener('touchend', function(e) {
            self.touchId = null;
        });
        
        // Кнопка огня
        var fb = document.getElementById('fb');
        fb.addEventListener('touchstart', function(e) {
            e.preventDefault();
            self.firing = true;
            fb.classList.add('on');
        }, { passive: false });
        
        fb.addEventListener('touchend', function(e) {
            e.preventDefault();
            self.firing = false;
            fb.classList.remove('on');
        }, { passive: false });
        
        fb.addEventListener('touchcancel', function(e) {
            self.firing = false;
            fb.classList.remove('on');
        });
        
        fb.addEventListener('mousedown', function(e) {
            self.firing = true;
            fb.classList.add('on');
        });
        
        fb.addEventListener('mouseup', function(e) {
            self.firing = false;
            fb.classList.remove('on');
        });
        
        // Кнопка паузы
        document.getElementById('pb').addEventListener('click', function() {
            Game.paused = !Game.paused;
        });
        
        // Обработка кликов по меню
        document.getElementById('ov').addEventListener('click', function(e) {
            var target = e.target.closest ? e.target.closest('[data-a]') : e.target;
            if (!target || target.disabled) return;
            
            var action = target.getAttribute('data-a');
            var param = +target.getAttribute('data-n');
            
            self.handleAction(action, param);
        });
        
        // Пауза при скрытии
        document.addEventListener('visibilitychange', function() {
            if (document.hidden && Game.running) {
                Game.paused = true;
            }
        });
    },
    
    handleAction: function(action, param) {
        if (action === 'go') {
            Game.init(param || +document.getElementById('ov').getAttribute('data-n') || 1);
        } else if (action === 'next') {
            Game.init(Game.level + 1);
        } else if (action === 'retry') {
            Game.init(Game.level);
        } else if (action === 'lvs') {
            UI.showLevels();
        } else if (action === 'hero') {
            UI.showHeroes();
        } else if (action === 'shop') {
            UI.showShop();
        } else if (action === 'menu') {
            Game.running = false;
            Game.clear();
            UI.showMenu();
        } else if (action === 'pr') {
            Save.rider = param;
            Save.save();
            UI.showHeroes();
        } else if (action === 'pd') {
            Save.dragon = param;
            Save.save();
            UI.showHeroes();
        } else if (action === 'up') {
            var cost = 25 + Save.upgrades[param] * 30;
            if (Save.coins >= cost) {
                Save.coins -= cost;
                Save.upgrades[param]++;
                Save.save();
            }
            UI.showShop();
        } else if (action === 'resume') {
            Game.paused = false;
            UI.hideOverlay();
            UI.showHUD();
        }
    }
};

var Sound = {
    ctx: null,
    noiseBuffer: null,
    
    init: function() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            
            // Создаём шумовой буфер
            var bufferSize = this.ctx.sampleRate;
            var buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            var data = buffer.getChannelData(0);
            for (var i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            this.noiseBuffer = buffer;
        } catch (e) {}
    },
    
    play: function(type) {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        
        var t = this.ctx.currentTime;
        
        if (type === 'fire') {
            var source = this.ctx.createBufferSource();
            source.buffer = this.noiseBuffer;
            source.loop = true;
            
            var filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.Q.value = 0.8;
            filter.frequency.setValueAtTime(2400, t);
            filter.frequency.exponentialRampToValueAtTime(420, t + 0.34);
            
            var gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
            
            source.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            
            source.start(t);
            source.stop(t + 0.38);
        } else if (type === 'boom' || type === 'hit') {
            var source = this.ctx.createBufferSource();
            source.buffer = this.noiseBuffer;
            
            var filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(type === 'boom' ? 1100 : 600, t);
            filter.frequency.exponentialRampToValueAtTime(60, t + 0.55);
            
            var gain = this.ctx.createGain();
            gain.gain.setValueAtTime(type === 'boom' ? 0.32 : 0.3, t);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
            
            source.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            
            source.start(t);
            source.stop(t + 0.62);
        } else if (type === 'coin') {
            var osc = this.ctx.createOscillator();
            var gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 1100;
            gain.gain.value = 0.02;
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
            osc.stop(t + 0.05);
        } else if (type === 'win') {
            var osc = this.ctx.createOscillator();
            var gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 900;
            gain.gain.value = 0.03;
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
            osc.stop(t + 0.4);
        }
    }
};

// Инициализация
window.addEventListener('load', function() {
    Save.load();
    
    var canvas = document.getElementById('c');
    Scene3D.init(canvas);
    
    Player3D.create(Save.dragon, Save.rider);
    
    Input.init();
    Sound.init();
    
    window.addEventListener('resize', function() {
        Scene3D.resize();
    });
    
    UI.showMenu();
    
    // Игровой цикл
    var lastTime = performance.now();
    
    function loop(now) {
        var dt = Math.min(100, now - lastTime) / 1000;
        lastTime = now;
        
        Game.update(dt);
        Scene3D.render();
        
        requestAnimationFrame(loop);
    }
    
    requestAnimationFrame(loop);
});
