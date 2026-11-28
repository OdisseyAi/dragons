// Three.js сцена, камера, освещение
var Scene3D = {
    scene: null,
    camera: null,
    renderer: null,
    ambientLight: null,
    directionalLight: null,
    
    init: function(canvas) {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87ceeb);
        
        // Камера от третьего лица
        this.camera = new THREE.PerspectiveCamera(
            70,
            window.innerWidth / window.innerHeight,
            0.1,
            500
        );
        this.camera.position.set(-15, 5, 0);
        this.camera.lookAt(0, 0, 0);
        
        // Рендерер (оптимизирован для iPhone 6)
        this.renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: false,
            powerPreference: "low-power"
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
        
        // Освещение
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(this.ambientLight);
        
        this.directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        this.directionalLight.position.set(5, 10, 5);
        this.scene.add(this.directionalLight);
        
        // Создаём базовую среду
        this.createEnvironment();
    },
    
    createEnvironment: function() {
        // Земля (бесконечная плоскость)
        var groundGeo = new THREE.PlaneGeometry(200, 1000);
        var groundMat = new THREE.MeshLambertMaterial({ color: 0x3a5a3a });
        var ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -20;
        ground.position.z = -400;
        this.scene.add(ground);
        
        // Горы на заднем плане
        for (var i = 0; i < 10; i++) {
            var mountainGeo = new THREE.ConeGeometry(15 + Math.random() * 10, 30 + Math.random() * 20, 6);
            var mountainMat = new THREE.MeshLambertMaterial({ color: 0x5a5a6a });
            var mountain = new THREE.Mesh(mountainGeo, mountainMat);
            mountain.position.set(
                -50 + Math.random() * 100,
                -5,
                -200 - i * 80
            );
            this.scene.add(mountain);
        }
    },
    
    updateTheme: function(themeIndex) {
        var themes = [
            { sky: 0xffb36b, ground: 0x3a5a3a, fog: 0xffb36b },
            { sky: 0xa8e6ff, ground: 0x5a88b8, fog: 0xa8e6ff },
            { sky: 0xff8a3a, ground: 0x5a1a10, fog: 0xff8a3a },
            { sky: 0x3a3a78, ground: 0x1a1a48, fog: 0x3a3a78 },
            { sky: 0x8ad0ff, ground: 0x6aa8e0, fog: 0x8ad0ff }
        ];
        
        var t = themes[themeIndex % themes.length];
        this.scene.background = new THREE.Color(t.sky);
        this.scene.fog = new THREE.Fog(t.fog, 50, 300);
    },
    
    render: function() {
        this.renderer.render(this.scene, this.camera);
    },
    
    resize: function() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
};
