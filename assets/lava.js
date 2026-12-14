/* Lava-lamp background for the music widget on index_classic.html.
   A small WebGL1 metaball shader (no libraries) drawn at low resolution behind the widget.
   Colours follow the album art (spLava.color([r,g,b])). Without WebGL the CSS blobs in .sp-blobs stay. */
(function () {
    'use strict';
    var MAXB = 12;
    var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var FS = [
        'precision mediump float;',
        'uniform float K;uniform float A;uniform float D;',
        'uniform vec3 B[' + MAXB + '];uniform vec3 C[' + MAXB + '];',
        'void main(){',
        '  vec2 p=gl_FragCoord.xy*K;',
        '  float f=0.;vec3 c=vec3(0.);',
        '  for(int i=0;i<' + MAXB + ';i++){vec2 d=p-B[i].xy;float v=B[i].z*B[i].z/(dot(d,d)+.002);f+=v;c+=C[i]*v;}',
        '  c/=max(f,.0001);',
        '  float body=smoothstep(.9,1.08,f);',             // the wax: soft-edged where blobs meet the threshold
        '  float glow=smoothstep(.2,.9,f)*(1.-body);',     // halo around each blob
        '  float core=smoothstep(1.4,5.,f);',                // hot, lighter centres
        '  c=mix(c,min(c*1.18+vec3(.07,.05,.03),1.),core*(1.-D*.35));',
        '  float rim=body*(1.-smoothstep(1.,1.7,f));',       // a faint bright edge, like light through the glass
        '  c+=rim*(.05+D*.06);',
        '  float a=A*(body*.95+glow*.28);',
        '  gl_FragColor=vec4(c*a,a);',
        '}'
    ].join('\n');

    function hsl(h, s, l) {
        h = ((h % 360) + 360) % 360 / 360;
        var f = function (n) { var k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
        return [f(0), f(8), f(4)];
    }
    function toHsl(rgb) {
        var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2, h = 0;
        var s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
        if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        return [(h * 60 + 360) % 360, s];
    }
    // move hue a toward hue b by t, the short way round
    function mixHue(a, b, t) { var d = ((b - a + 540) % 360) - 180; return a + d * t; }
    // the album's accent plus two warm, groovy partners (tangerine and hot pink pulled toward the accent)
    function palette(rgb, dark) {
        var hs = rgb ? toHsl(rgb) : [141, .73], h = hs[0], s = Math.max(.45, Math.min(hs[1], .85));
        if (hs[1] < .12) s = .3;   // a grey cover: keep it calm
        var h2 = mixHue(h + 45, 28, .55), h3 = mixHue(h - 70, 322, .55);
        return dark
            ? [hsl(h, s * .9, .34), hsl(h2, .8, .38), hsl(h3, .66, .34)]
            : [hsl(h, Math.min(.9, s * 1.2), .72), hsl(h2, 1, .74), hsl(h3, .92, .78)];
    }
    var css = function (c) { return 'rgb(' + c.map(function (v) { return Math.round(v * 255); }).join(',') + ')'; };

    var sec, host, cv, gl, prog, loc = {}, accent = null, cur = null, target = null, dark = false,
        visible = true, raf = 0, last = 0, t = 30, W = 0, H = 0, Hs = 0, U = 300, Q = .4, n = 8, seeds = [], on = [];
    var still = matchMedia('(prefers-reduced-motion: reduce)');

    for (var i = 0; i < MAXB; i++) {
        var g = (i * .6180339887) % 1;
        seeds.push({ y: g, ph: i * 2.39, sp: (Math.PI * 2) / (46 + (i * 37 % 29)), wob: .6 + (i * 13 % 7) / 10, r: .3 + ((i * 5) % 7) / 40 });
    }

    function setVars() {   // CSS blobs (the no-WebGL fallback) use the same colours
        var p = target || palette(accent, dark);
        sec.style.setProperty('--sp-l1', css(p[0])); sec.style.setProperty('--sp-l2', css(p[1])); sec.style.setProperty('--sp-l3', css(p[2]));
    }

    function compile() {
        var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
        var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
        if (!v || !f) return false;
        prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
        gl.useProgram(prog);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
        ['K', 'A', 'D', 'B', 'C'].forEach(function (k) { loc[k] = gl.getUniformLocation(prog, k); });
        gl.clearColor(0, 0, 0, 0);
        return true;
    }

    function size() {
        var r = sec.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
        U = Math.max(150, Math.min(340, w / 3));                    // one "unit" in CSS px: blobs keep their size on any width
        Q = Math.min(.34, Math.sqrt(110000 / (w * h)));             // low-res canvas, scaled up by CSS (the blur hides it)
        W = w / U; H = h / U; if (!Hs) Hs = H;
        n = Math.max(6, Math.min(MAXB, Math.round(W * H / 1.15)));  // more blobs on a taller widget
        // a new canvas size clears it, so redraw straight away (no blank frame); when the widget grows or shrinks (e.g. the
        // "Recommend a song" card opening), draw() glides the blobs to the new height instead of jumping
        if (cv) { var cw = Math.max(1, Math.round(w * Q)), ch = Math.max(1, Math.round(h * Q)); if (cw !== cv.width || ch !== cv.height) { cv.width = cw; cv.height = ch; draw(0); } }
    }

    var bArr = new Float32Array(MAXB * 3), cArr = new Float32Array(MAXB * 3);
    function draw(dt) {
        if (!gl || gl.isContextLost()) return;
        var k = 1 - Math.exp(-dt / .55);                            // colours glide to the new song's in about 2 s
        for (var c = 0; c < 3; c++) for (var j = 0; j < 3; j++) cur[c][j] += (target[c][j] - cur[c][j]) * k;
        var g = still.matches ? 1 : 1 - Math.exp(-dt / 1.6);          // height and blob count ease over a few seconds
        Hs += (H - Hs) * g;
        for (var i = 0; i < MAXB; i++) {
            var s = seeds[i];
            if (on[i] == null) on[i] = i < n ? 1 : 0;
            on[i] += ((i < n ? 1 : 0) - on[i]) * g;
            var y = (s.y * 1.1 - .05) * Hs + Math.sin(t * s.sp + s.ph) * Math.min(1.6, Hs * .45);   // slow rise and fall
            var x = ((i * 7) % MAXB + .5) / MAXB * W + Math.sin(t * s.sp * .7 * s.wob + s.ph * 1.7) * W * .07;   // spread across, gentle sway
            var r = s.r * on[i] * (1 + .14 * Math.sin(t * .23 + i));                            // blobs breathe a little
            bArr[i * 3] = x; bArr[i * 3 + 1] = y; bArr[i * 3 + 2] = r;
            var col = cur[i % 3]; cArr[i * 3] = col[0]; cArr[i * 3 + 1] = col[1]; cArr[i * 3 + 2] = col[2];
        }
        gl.viewport(0, 0, cv.width, cv.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(loc.K, 1 / (Q * U));
        gl.uniform1f(loc.A, dark ? .7 : .85);
        gl.uniform1f(loc.D, dark ? 1 : 0);
        gl.uniform3fv(loc.B, bArr); gl.uniform3fv(loc.C, cArr);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function frame(now) {
        raf = 0;
        if (!visible || document.hidden || still.matches) return;
        raf = requestAnimationFrame(frame);
        if (now - last < 32) return;                                // about 30 fps is plenty for wax
        var dt = last ? Math.min(.1, (now - last) / 1000) : 0;
        last = now; t += dt;
        draw(dt);
    }
    function kick() {
        if (!gl) return;
        if (still.matches) { cur = target.map(function (c) { return c.slice(); }); draw(0); return; }   // one still frame
        if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
    }

    function retheme() {
        dark = document.documentElement.classList.contains('dark');
        target = palette(accent, dark);
        if (!cur) cur = target.map(function (c) { return c.slice(); });
        setVars(); kick();
    }

    function init(section) {
        sec = section; host = sec && sec.querySelector('.sp-blobs');
        if (!host || cv) return;
        dark = document.documentElement.classList.contains('dark');
        target = palette(null, dark); cur = target.map(function (c) { return c.slice(); });
        setVars();
        if (window.MutationObserver) new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        cv = document.createElement('canvas');
        cv.className = 'sp-lava'; cv.setAttribute('aria-hidden', 'true');
        try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
        if (!gl || !compile()) { gl = null; cv = null; return; }   // fallback: CSS blobs
        host.insertBefore(cv, host.firstChild);
        sec.classList.add('sp-gl');
        size();
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; sec.classList.remove('sp-gl'); });
        cv.addEventListener('webglcontextrestored', function () { if (compile()) { sec.classList.add('sp-gl'); kick(); } });
        if (window.ResizeObserver) new ResizeObserver(function () { size(); kick(); }).observe(sec);
        if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; kick(); }).observe(sec);
        document.addEventListener('visibilitychange', kick);
        if (still.addEventListener) still.addEventListener('change', kick);
        draw(0);
        requestAnimationFrame(function () { cv.classList.add('in'); });
        kick();
    }

    window.spLava = {
        init: init,
        color: function (rgb) { accent = rgb && rgb.length === 3 ? rgb : null; target = palette(accent, dark); setVars(); kick(); }
    };
})();
