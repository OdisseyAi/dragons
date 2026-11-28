// UI и меню
var UI = {
    showHUD: function() {
        document.getElementById('lz').style.display = 'block';
        document.getElementById('fb').style.display = 'block';
        document.getElementById('pb').style.display = 'block';
        this.updateHUD();
    },
    
    hideHUD: function() {
        document.getElementById('lz').style.display = 'none';
        document.getElementById('fb').style.display = 'none';
        document.getElementById('pb').style.display = 'none';
    },
    
    updateHUD: function() {
        var hearts = '';
        for (var i = 0; i < Player3D.maxHp; i++) {
            hearts += i < Player3D.hp ? '♥' : '♡';
        }
        document.getElementById('hp').textContent = hearts;
        document.getElementById('hp').style.color = '#ff4d6d';
        document.getElementById('lv').textContent = 'УР. ' + Game.level + ' · ' + ['Закатное море', 'Ледяной фьорд', 'Вулкан', 'Грозовая ночь', 'Небесные острова'][Math.floor((Game.level - 1) / 20) % 5];
        document.getElementById('cn').textContent = '● ' + (Save.coins + Game.coins);
    },
    
    showHint: function(text) {
        var hint = document.getElementById('hint');
        hint.textContent = text;
        setTimeout(function() {
            hint.textContent = '';
        }, 4000);
    },
    
    hideOverlay: function() {
        document.getElementById('ov').style.display = 'none';
    },
    
    showOverlay: function(title, text, buttons, extra) {
        var ov = document.getElementById('ov');
        ov.style.display = 'flex';
        
        var html = '<h1>' + title + '</h1><p>' + text + '</p>';
        if (extra) html += extra;
        
        for (var i = 0; i < buttons.length; i++) {
            var b = buttons[i];
            html += '<button class="b' + (b[2] ? ' m' : '') + '" data-a="' + b[0] + '">' + b[1] + '</button>';
        }
        
        ov.innerHTML = html;
        this.hideHUD();
    },
    
    showMenu: function() {
        var n = Math.min(100, Save.count + 1);
        var totalStars = 0;
        for (var k in Save.best) totalStars += Save.best[k];
        
        this.showOverlay(
            'DRAGON RIDERS 3D',
            '100 уровней · пройдено: ' + Save.count + ' · ★ ' + totalStars + ' · ● ' + Save.coins,
            [
                ['go', '▶ Лететь — уровень ' + n, true],
                ['lvs', 'Уровни'],
                ['hero', 'Герои и драконы'],
                ['shop', 'Кузница'],
                ['gfx', '⚙ Графика: Авто']
            ]
        );
        document.getElementById('ov').setAttribute('data-n', n);
    },
    
    showLevels: function() {
        var html = '<div id="pn">';
        for (var i = 1; i <= 100; i++) {
            var b = Save.best[i];
            var ok = i <= Save.count + 1;
            html += '<button class="c" data-a="go" data-n="' + i + '"' + (ok ? '' : ' disabled') + '>';
            html += (ok ? i : '🔒');
            html += '<small>' + (b ? '★'.repeat(b) : (i % 10 === 0 ? 'БОСС' : '')) + '</small>';
            html += '</button>';
        }
        
        this.showOverlay('УРОВНИ', '', [['menu', 'Назад']], html + '</div>');
    },
    
    showHeroes: function() {
        var html = '<div id="pn">';
        
        var riders = [
            ['ЯННИС', 0],
            ['СОФИЯ', 1],
            ['ЭЙРИК', 8],
            ['УЛЬФ', 25],
            ['ХИЛЬДА', 45],
            ['РАГНАР', 65]
        ];
        
        var dragons = [
            ['БЕЗЗУБИК', 0],
            ['САКУРА', 0],
            ['АЙСБЕРГ', 12],
            ['РАССВЕТ', 30],
            ['ВУЛКАН', 55],
            ['НОЧНОЙ', 80]
        ];
        
        for (var i = 0; i < riders.length; i++) {
            var r = riders[i];
            var ok = Save.count >= r[1];
            html += '<button class="h' + (i === Save.rider ? ' on' : '') + '" data-a="pr" data-n="' + i + '"' + (ok ? '' : ' disabled') + '>';
            html += r[0];
            html += '<small>' + (ok ? 'открыт' : 'пройди ' + r[1] + ' ур.') + '</small>';
            html += '</button>';
        }
        
        for (var i = 0; i < dragons.length; i++) {
            var d = dragons[i];
            var ok = Save.count >= d[1];
            html += '<button class="h' + (i === Save.dragon ? ' on' : '') + '" data-a="pd" data-n="' + i + '"' + (ok ? '' : ' disabled') + '>';
            html += d[0];
            html += '<small>' + (ok ? 'открыт' : 'пройди ' + d[1] + ' ур.') + '</small>';
            html += '</button>';
        }
        
        this.showOverlay('ГЕРОИ И ДРАКОНЫ', 'Выбери всадника и дракона', [['menu', 'Назад']], html + '</div>');
    },
    
    showShop: function() {
        var upgrades = [
            ['Скорость огня', 'огонь чаще'],
            ['Мощь шара', 'урон больше'],
            ['Броня', 'больше сердечек']
        ];
        
        var html = '';
        for (var i = 0; i < upgrades.length; i++) {
            var u = upgrades[i];
            var l = Save.upgrades[i];
            var c = 25 + l * 30;
            
            html += '<div class="u">';
            html += '<span>' + u[0] + ' · ур. ' + l + '/5<br><small style="color:#9cd">' + u[1] + '</small></span>';
            if (l >= 5) {
                html += '<span>МАКС</span>';
            } else {
                html += '<button data-a="up" data-n="' + i + '"' + (Save.coins >= c ? '' : ' disabled') + '>● ' + c + '</button>';
            }
            html += '</div>';
        }
        
        this.showOverlay('КУЗНИЦА', 'Твои монеты: ● ' + Save.coins, [['menu', 'Назад']], html);
    }
};
