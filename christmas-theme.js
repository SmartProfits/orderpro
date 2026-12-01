/* ============================================================
   christmas-theme.js
   3D particle Christmas tree scene (splash) + light snowfall (app)
   Uses Three.js when available; degrades gracefully otherwise.
   ============================================================ */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------------- Splash: 3D particle Christmas scene ---------------- */
    function initChristmasScene() {
        var container = document.getElementById('christmas-canvas-container');
        if (!container || typeof THREE === 'undefined') return;

        var W = container.clientWidth || 414;
        var H = container.clientHeight || 800;

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 1000);
        camera.position.set(0, 0, 22);

        var renderer;
        try {
            renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        } catch (e) {
            return; // no WebGL -> CSS decorations still show
        }
        renderer.setSize(W, H);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        container.appendChild(renderer.domElement);

        var treeGroup = new THREE.Group();
        scene.add(treeGroup);

        /* --- Foliage: particles shaped as a tiered cone --- */
        var COUNT = 1500;
        var positions = new Float32Array(COUNT * 3);
        var colors = new Float32Array(COUNT * 3);
        var greens = [
            new THREE.Color(0x0b6b3a),
            new THREE.Color(0x16803f),
            new THREE.Color(0x24a557)
        ];
        var gold = new THREE.Color(0xffd54a);

        for (var i = 0; i < COUNT; i++) {
            var h = Math.random();                       // 0 = bottom, 1 = top
            var y = -4.5 + h * 9;
            var tier = 0.88 + 0.12 * Math.sin(h * Math.PI * 7); // layered branches
            var maxR = (1 - h) * 4.2 * tier;
            var theta = Math.random() * Math.PI * 2;
            var r = maxR * (0.5 + Math.random() * 0.5);  // favor the surface
            positions[i * 3] = Math.cos(theta) * r;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = Math.sin(theta) * r;

            var c = Math.random() < 0.09 ? gold : greens[(Math.random() * greens.length) | 0];
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
        }

        var foliageGeo = new THREE.BufferGeometry();
        foliageGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        foliageGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        treeGroup.add(new THREE.Points(foliageGeo, new THREE.PointsMaterial({
            size: 0.16, vertexColors: true, transparent: true,
            opacity: 0.95, sizeAttenuation: true, depthWrite: false
        })));

        /* --- Trunk --- */
        var TC = 150;
        var tp = new Float32Array(TC * 3);
        var tc = new Float32Array(TC * 3);
        var brown = new THREE.Color(0x6b3f22);
        for (var j = 0; j < TC; j++) {
            var a = Math.random() * Math.PI * 2;
            var rr = Math.random() * 0.55;
            tp[j * 3] = Math.cos(a) * rr;
            tp[j * 3 + 1] = -6 + Math.random() * 1.6;
            tp[j * 3 + 2] = Math.sin(a) * rr;
            tc[j * 3] = brown.r;
            tc[j * 3 + 1] = brown.g;
            tc[j * 3 + 2] = brown.b;
        }
        var trunkGeo = new THREE.BufferGeometry();
        trunkGeo.setAttribute('position', new THREE.BufferAttribute(tp, 3));
        trunkGeo.setAttribute('color', new THREE.BufferAttribute(tc, 3));
        treeGroup.add(new THREE.Points(trunkGeo, new THREE.PointsMaterial({
            size: 0.2, vertexColors: true, transparent: true,
            opacity: 0.9, sizeAttenuation: true, depthWrite: false
        })));

        /* --- Star on top + additive glow --- */
        var starMat = new THREE.MeshStandardMaterial({
            color: 0xffe066, emissive: 0xffa500, emissiveIntensity: 0.9,
            metalness: 0.5, roughness: 0.25
        });
        var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), starMat);
        star.position.y = 5.1;
        treeGroup.add(star);

        function glowTexture() {
            var cv = document.createElement('canvas');
            cv.width = cv.height = 128;
            var cx = cv.getContext('2d');
            var g = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
            g.addColorStop(0, 'rgba(255,245,180,1)');
            g.addColorStop(0.25, 'rgba(255,205,90,0.55)');
            g.addColorStop(1, 'rgba(255,170,40,0)');
            cx.fillStyle = g;
            cx.fillRect(0, 0, 128, 128);
            return new THREE.CanvasTexture(cv);
        }
        var glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTexture(), transparent: true,
            depthWrite: false, blending: THREE.AdditiveBlending
        }));
        glow.scale.set(4.2, 4.2, 1);
        glow.position.y = 5.1;
        treeGroup.add(glow);

        /* --- Twinkling baubles --- */
        var lightPalette = [0xff4d4d, 0xffd54a, 0x69c8ff, 0xffffff, 0xff8ad4];
        var lights = [];
        for (var k = 0; k < 28; k++) {
            var lh = 0.08 + Math.random() * 0.84;
            var lMaxR = (1 - lh) * 4.2;
            var la = Math.random() * Math.PI * 2;
            var lr = lMaxR * (0.92 + Math.random() * 0.14);
            var col = lightPalette[(Math.random() * lightPalette.length) | 0];
            var bulb = new THREE.Mesh(
                new THREE.SphereGeometry(0.11, 8, 8),
                new THREE.MeshStandardMaterial({
                    color: col, emissive: col, emissiveIntensity: 0.9
                })
            );
            bulb.position.set(Math.cos(la) * lr, -4.5 + lh * 9, Math.sin(la) * lr);
            treeGroup.add(bulb);
            lights.push({ mesh: bulb, phase: Math.random() * Math.PI * 2 });
        }

        /* --- 3D falling snow --- */
        var SNOW = 320;
        var sp = new Float32Array(SNOW * 3);
        var speeds = new Float32Array(SNOW);
        for (var s = 0; s < SNOW; s++) {
            sp[s * 3] = (Math.random() - 0.5) * 16;
            sp[s * 3 + 1] = Math.random() * 20 - 9;
            sp[s * 3 + 2] = (Math.random() - 0.5) * 10;
            speeds[s] = 0.012 + Math.random() * 0.025;
        }
        var snowGeo = new THREE.BufferGeometry();
        snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
        scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({
            color: 0xffffff, size: 0.11, transparent: true,
            opacity: 0.75, sizeAttenuation: true, depthWrite: false
        })));

        /* --- Distant stars --- */
        var SC = 220;
        var stp = new Float32Array(SC * 3);
        for (var q = 0; q < SC; q++) {
            stp[q * 3] = (Math.random() - 0.5) * 30;
            stp[q * 3 + 1] = (Math.random() - 0.5) * 24;
            stp[q * 3 + 2] = -8 - Math.random() * 8;
        }
        var stGeo = new THREE.BufferGeometry();
        stGeo.setAttribute('position', new THREE.BufferAttribute(stp, 3));
        scene.add(new THREE.Points(stGeo, new THREE.PointsMaterial({
            color: 0xfff3c4, size: 0.09, transparent: true,
            opacity: 0.7, depthWrite: false
        })));

        /* --- Lighting --- */
        scene.add(new THREE.AmbientLight(0xffffff, 0.75));
        var key = new THREE.DirectionalLight(0xfff0c0, 1.1);
        key.position.set(5, 8, 8);
        scene.add(key);

        /* --- Visibility + resize --- */
        var visible = true;
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
            }).observe(container);
        }
        function resize() {
            W = container.clientWidth || W;
            H = container.clientHeight || H;
            if (!W || !H) return;
            camera.aspect = W / H;
            camera.updateProjectionMatrix();
            renderer.setSize(W, H);
        }
        window.addEventListener('resize', resize);
        if ('ResizeObserver' in window) new ResizeObserver(resize).observe(container);

        var t = 0;
        function animate() {
            requestAnimationFrame(animate);
            if (!visible) return;
            t += reduceMotion ? 0.002 : 0.01;

            treeGroup.rotation.y = t * 0.35;
            treeGroup.position.y = 1.1 + Math.sin(t * 0.7) * 0.15;
            star.rotation.y += 0.018;
            starMat.emissiveIntensity = 0.65 + Math.sin(t * 2.4) * 0.35;
            glow.material.opacity = 0.75 + Math.sin(t * 2.4) * 0.2;

            for (var li = 0; li < lights.length; li++) {
                lights[li].mesh.material.emissiveIntensity =
                    0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + lights[li].phase));
            }
            for (var si = 0; si < SNOW; si++) {
                sp[si * 3 + 1] -= speeds[si];
                sp[si * 3] += Math.sin(t + si) * 0.002;
                if (sp[si * 3 + 1] < -9) sp[si * 3 + 1] = 11;
            }
            snowGeo.attributes.position.needsUpdate = true;

            renderer.render(scene, camera);
        }
        animate();
    }

    /* ---------------- App: light snowfall behind content ---------------- */
    function initSnowfall() {
        var canvas = document.getElementById('snow-bg');
        if (!canvas) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var flakes = [];
        var W = 0, H = 0;

        function resize() {
            var rect = canvas.getBoundingClientRect();
            W = rect.width;
            H = rect.height;
            if (!W || !H) return;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var count = Math.min(46, Math.max(16, Math.round(W / 14)));
            flakes = [];
            for (var i = 0; i < count; i++) {
                flakes.push({
                    x: Math.random() * W,
                    y: Math.random() * H,
                    r: 0.8 + Math.random() * 2.2,
                    s: 0.2 + Math.random() * 0.6,
                    d: Math.random() * Math.PI * 2
                });
            }
        }
        resize();
        window.addEventListener('resize', resize);
        if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);

        function draw() {
            requestAnimationFrame(draw);
            if (!W || !H) return;
            ctx.clearRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            for (var i = 0; i < flakes.length; i++) {
                var f = flakes[i];
                f.y += f.s;
                f.d += 0.01;
                if (f.y > H + 4) {
                    f.y = -4;
                    f.x = Math.random() * W;
                }
                ctx.beginPath();
                ctx.arc(f.x + Math.sin(f.d) * 8, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        draw();
    }

    /* ---------------- Gift-wrapping burst on Send WhatsApp ---------------- */
    var GIFT_MARKUP =
        '<div class="gift-scene">' +
            '<div class="gift-particles"></div>' +
            '<div class="gift-box">' +
                '<div class="gift-box-body"><span class="gift-ribbon-v"></span></div>' +
                '<div class="gift-box-lid"><span class="gift-ribbon-h"></span></div>' +
                '<div class="gift-bow"><i class="bow-loop left"></i><i class="bow-loop right"></i><i class="bow-knot"></i></div>' +
            '</div>' +
            '<div class="gift-sparkle"></div>' +
        '</div>' +
        '<div class="gift-caption">Wrapping your order…</div>';

    function playGiftWrapAnimation() {
        var overlay = document.getElementById('giftWrapOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'giftWrapOverlay';
            overlay.className = 'gift-wrap-overlay';
            overlay.innerHTML = GIFT_MARKUP;
            document.body.appendChild(overlay);
        }

        var layer = overlay.querySelector('.gift-particles');
        layer.innerHTML = '';
        var colors = ['#ef4444', '#22c55e', '#fbbf24', '#ffffff', '#25D366', '#ff8ad4'];
        for (var i = 0; i < 46; i++) {
            var p = document.createElement('span');
            p.className = 'gift-particle';
            var ang = Math.random() * Math.PI * 2;
            var dist = 95 + Math.random() * 170;
            var size = 4 + Math.random() * 6;
            p.style.setProperty('--gx', (Math.cos(ang) * dist) + 'px');
            p.style.setProperty('--gy', (Math.sin(ang) * dist) + 'px');
            p.style.setProperty('--gr', (Math.random() * 540 - 270) + 'deg');
            p.style.background = colors[i % colors.length];
            p.style.width = size + 'px';
            p.style.height = size + 'px';
            p.style.animationDelay = (Math.random() * 90) + 'ms';
            layer.appendChild(p);
        }

        overlay.classList.remove('play');
        void overlay.offsetWidth; // reflow to restart animations
        overlay.classList.add('play');
        setTimeout(function () { overlay.classList.remove('play'); }, 900);
    }

    window.playGiftWrapAnimation = playGiftWrapAnimation;

    function boot() {
        initChristmasScene();
        initSnowfall();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
