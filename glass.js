/* Стекло на WebGL2 без библиотек: капля-линза «до/после» и объёмная стеклянная фигура. Если WebGL2 нет – страница работает и без них. */
(function () {
  "use strict";
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var VERT = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  function setup(canvas, frag, opts) {
    var gl = canvas.getContext("webgl2", opts || {});
    if (!gl) return null;
    var mk = function (type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    var pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var cache = {};
    return { gl: gl, u: function (n) { return n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(pr, n)); } };
  }
  // рисуем только то, что на экране
  function loop(node, frame) {
    var visible = false, raf = 0;
    var tick = function (t) { raf = 0; frame(t / 1000); if (visible && !still.matches) raf = requestAnimationFrame(tick); };
    var kick = function () { if (visible && !raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; kick(); }, { rootMargin: "80px" }).observe(node);
    window.addEventListener("resize", kick);
    return kick;
  }
  function fit(canvas, gl, cap, max) {
    var d = Math.min(window.devicePixelRatio || 1, cap), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    var k = Math.min(1, max / Math.max(w, h, 1)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }

  /* ---- капля-линза -------------------------------------------------------- */
  (function () {
    var sec = document.getElementById("steklo"), box = document.getElementById("glassView"), canvas = document.getElementById("glassCanvas"), btn = document.getElementById("glassAll");
    if (!sec || !box) return; // капля убрана 06.12.2026 (старый блок – index-do-otdelki.html)
    var imgs = box.querySelectorAll("img"), all = false;
    var FR = "#version 300 es\nprecision highp float;out vec4 o;uniform sampler2D B,A;uniform vec2 res,focus;uniform float asp,t,all;uniform vec3 b[5];" +
      "vec2 cover(vec2 uv){float s=res.x/res.y;vec2 k=s>asp?vec2(1.,asp/s):vec2(s/asp,1.);return uv*k+(1.-k)*focus;}" +
      "void main(){vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;vec2 p=vec2(uv.x*res.x/res.y,uv.y);" +
      "float f=0.;vec2 g=vec2(0.);for(int i=0;i<5;i++){vec2 d=p-b[i].xy;float q=dot(d,d)+1e-5;float v=b[i].z*b[i].z/q;f+=v;g-=2.*v*d/q;}" +
      "float u=1./sqrt(f);float aa=fwidth(u)*1.2;float inside=1.-smoothstep(1.-aa,1.+aa,u);" +
      "vec2 n=-g/(length(g)+1e-5);float sl=pow(clamp(u,0.,1.),7.);vec2 px=vec2(res.y/res.x,1.);" +
      "float sh=smoothstep(1.34,1.,u)*(1.-inside);vec3 before=texture(B,cover(uv)).rgb*(1.-.34*sh*(1.-all));" +
      "vec2 off=-n*sl*.17*px;vec3 c;c.r=texture(A,cover(uv+off*.84)).r;c.g=texture(A,cover(uv+off)).g;c.b=texture(A,cover(uv+off*1.18)).b;c*=1.06;" +
      "float rim=smoothstep(.62,1.,u);vec3 ir=.55+.5*cos(6.2831*(u*1.5+dot(n,vec2(.35,.6))*.45+t*.06+vec3(0.,.33,.67)));" +
      "c=mix(c,c*.45+ir*.8,rim*rim*.62);" +
      "float hi=pow(max(dot(n,normalize(vec2(-.55,-.85))),0.),7.)*smoothstep(.6,.86,u)*(1.-smoothstep(.93,1.,u));" +
      "float lo=pow(max(dot(n,normalize(vec2(.6,.8))),0.),12.)*smoothstep(.74,.9,u)*(1.-smoothstep(.95,1.,u));" +
      "c+=hi*.95+lo*.5;o=vec4(mix(before,c,inside),1.);}";
    var G;
    try { G = setup(canvas, FR, { alpha: false, antialias: false }); } catch (e) { console.warn("Стеклянная капля отключена:", e.message); G = null; }

    var target = { x: .67, y: .5 }, pos = [], touched = 0, grow = 0, last = 0;
    for (var i = 0; i < 5; i++) pos.push({ x: .67, y: .5 });
    var kick = function () {};
    function point(e) {
      var r = box.getBoundingClientRect(); target.x = (e.clientX - r.left) / r.width; target.y = (e.clientY - r.top) / r.height; touched = performance.now();
      box.style.setProperty("--gx", target.x * 100 + "%"); box.style.setProperty("--gy", target.y * 100 + "%"); kick();
    }
    box.addEventListener("pointermove", point, { passive: true });
    box.addEventListener("pointerdown", point, { passive: true });
    btn.addEventListener("click", function () {
      all = !all; sec.classList.toggle("is-all", all); btn.setAttribute("aria-pressed", String(all));
      btn.textContent = all ? "Вернуть каплю" : "Показать всю ванную"; kick();
    });
    if (!G) return;

    var gl = G.gl, ready = 0;
    function tex(unit, img, name) {
      var up = function () {
        if (!img.naturalWidth) return;
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(G.u(name), unit); gl.uniform1f(G.u("asp"), img.naturalWidth / img.naturalHeight);
        if (++ready === 2) { sec.classList.add("is-gl"); kick(); }
      };
      if (img.complete && img.naturalWidth) up(); else img.addEventListener("load", up, { once: true });
    }
    tex(0, imgs[0], "B"); tex(1, imgs[1], "A");

    function frame(t) {
      if (ready < 2) return;
      fit(canvas, gl, 1.5, 2200);
      var dt = Math.min(.05, Math.max(.001, t - last)); last = t;
      var asp = canvas.width / canvas.height, phone = asp < 1, calm = still.matches;
      if (!calm && performance.now() - touched > 2600) { // капля гуляет сама, пока её не взяли
        target.x = (phone ? .5 : .67) + Math.sin(t * .55) * (phone ? .2 : .13); target.y = .5 + Math.sin(t * .83) * .1;
      }
      grow += ((all ? 1 : 0) - grow) * (calm ? 1 : 1 - Math.exp(-dt * 5));
      var base = phone ? .135 : .205, arr = new Float32Array(15);
      for (var i = 0; i < 5; i++) {
        var a = t * (.5 + i * .13) + i * 1.9, rad = i ? base * (1.16 + .42 * Math.sin(t * .7 + i * 2.1)) : 0;
        if (calm) { a = i * 1.4; rad = i ? base * .95 : 0; }
        var tx = target.x * asp + Math.cos(a) * rad, ty = target.y + Math.sin(a) * rad, k = calm ? 1 : 1 - Math.exp(-dt * (i ? 6.5 - i : 10));
        pos[i].x += (tx - pos[i].x) * k; pos[i].y += (ty - pos[i].y) * k;
        arr[i * 3] = pos[i].x; arr[i * 3 + 1] = pos[i].y;
        arr[i * 3 + 2] = (i ? base * (.36 + .07 * Math.sin(i * 3.)) : base) * (1 + grow * 34);
      }
      gl.uniform3fv(G.u("b[0]"), arr); gl.uniform2f(G.u("res"), canvas.width, canvas.height);
      gl.uniform2f(G.u("focus"), phone ? .55 : .58, .5); gl.uniform1f(G.u("t"), t); gl.uniform1f(G.u("all"), grow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    kick = loop(box, frame);
  })();

  /* ---- объёмная стеклянная фигура ------------------------------------------ */
  (function () {
    var sec = document.getElementById("uslugi"), canvas = document.getElementById("orb");
    var FR = "#version 300 es\nprecision highp float;out vec4 o;uniform vec2 res,m;uniform float t,s;uniform vec3 c0,c1,c2;" +
      "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}" +
      "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}" +
      // три характера: 0 – шар с каплями, 1 – волны-лепестки, 2 – кольцо с ядром
      "float shape0(vec3 p){float d=length(p)-.74;for(int i=0;i<4;i++){float k=float(i);vec3 q=vec3(sin(t*.62+k*1.7),cos(t*.5+k*2.3),sin(t*.41+k*1.1))*.74;d=smin(d,length(p-q)-.27,.28);}return d;}" +
      "float shape1(vec3 p){p.xz*=rot(t*.22);float w=sin(p.y*7.+t*1.1)*.085+sin(p.x*5.-t*.8)*.05;return (length(p*vec3(1.,.94,1.))-.84+w)*.78;}" +
      "float shape2(vec3 p){p.yz*=rot(.9+sin(t*.3)*.35);p.xy*=rot(t*.25);float r=length(vec2(length(p.xy)-.7,p.z))-.235;float n=length(p-vec3(sin(t*.7)*.14,cos(t*.6)*.14,0.))-.3;return smin(r,n,.2);}" +
      "float map(vec3 p){p.xz*=rot(m.x*.5);p.yz*=rot(m.y*.4);float a=shape0(p),b=shape1(p),c=shape2(p);return s<1.?mix(a,b,s):mix(b,c,s-1.);}" +
      "vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}" +
      // окружение: сочные цветные поля и большие белые окна
      "vec3 env(vec3 d){float a=.5+.5*sin(d.y*3.2+d.x*2.1+t*.25),b=.5+.5*sin(d.x*3.6-d.z*2.4-t*.2);vec3 c=mix(mix(c0,c1,smoothstep(.15,.85,a)),c2,smoothstep(.35,.95,b));" +
      "float w=smoothstep(.16,.1,abs(d.x+.45))*smoothstep(.55,.4,abs(d.y-.45));float w2=smoothstep(.09,.04,abs(d.y+.62))*smoothstep(.7,.5,abs(d.x));return c+w*1.1+w2*.7;}" +
      "void main(){vec2 uv=(gl_FragCoord.xy*2.-res)/min(res.x,res.y);vec3 ro=vec3(0.,0.,3.6),rd=normalize(vec3(uv,-2.75));float d=1.9,h=1.,near=1.;bool hit=false;" +
      "for(int i=0;i<70;i++){h=map(ro+rd*d);near=min(near,h);if(h<.0012){hit=true;break;}d+=h*.85;if(d>5.4)break;}" +
      "float px=3.2/min(res.x,res.y);if(!hit){float e=1.-smoothstep(0.,px,near);o=vec4(1.,1.,1.,1.)*e*.8;return;}" +
      "vec3 p=ro+rd*d,n=nrm(p);float fr=pow(1.-max(dot(n,-rd),0.),3.);" +
      // луч проходит фигуру насквозь: отсюда настоящая толщина стекла
      "vec3 r1=refract(rd,n,1./1.22);float td=.06;for(int i=0;i<22;i++){float q=-map(p+r1*td);if(q<.004&&i>1)break;td+=max(q,.018);}" +
      "vec3 pb=p+r1*td,nb=-nrm(pb);vec3 col;float io[3]=float[3](1.16,1.22,1.29);" +
      "for(int i=0;i<3;i++){vec3 r2=refract(r1,nb,io[i]);if(dot(r2,r2)<.01)r2=reflect(r1,nb);vec3 e=env(r2);if(i==0)col.r=e.r;else if(i==1)col.g=e.g;else col.b=e.b;}" +
      "vec3 ir=.5+.5*cos(6.2831*(fr*1.15+n.y*.4+t*.05+vec3(0.,.33,.67)));col=mix(col,ir*1.25,smoothstep(.1,.85,fr)*.6);" +
      "vec3 rf=reflect(rd,n);float sp=pow(max(dot(rf,normalize(vec3(-.5,.75,.6))),0.),70.);float sf=smoothstep(.74,.93,dot(rf,normalize(vec3(-.45,.7,.55))));" +
      "col+=sf*.5+sp*1.1+fr*.3;col=min(col,vec3(1.));float al=clamp(.82+fr*.3+sf*.3,0.,1.);o=vec4(col*al,al);}";
    var G;
    try { G = setup(canvas, FR, { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) { console.warn("Объёмное стекло отключено:", e.message); G = null; }
    if (!G) return;
    sec.classList.add("is-gl");
    var gl = G.gl, info = window.VDV.INFO[0], cur = info.rgb.map(function (c) { return c.slice(); }), shape = 0, mx = 0, my = 0, tx = 0, ty = 0, last = 0;
    function frame(t) {
      fit(canvas, gl, 1.25, 900);
      var dt = Math.min(.05, Math.max(.001, t - last)); last = t;
      var k = still.matches ? 1 : 1 - Math.exp(-dt * 3.2);
      shape += (info.shape - shape) * k; mx += (tx - mx) * k; my += (ty - my) * k;
      for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) cur[i][j] += (info.rgb[i][j] - cur[i][j]) * k; gl.uniform3fv(G.u("c" + i), cur[i]); }
      gl.uniform2f(G.u("res"), canvas.width, canvas.height); gl.uniform2f(G.u("m"), mx, my);
      gl.uniform1f(G.u("t"), still.matches ? 2 : t); gl.uniform1f(G.u("s"), shape);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var kick = loop(canvas, frame);
    window.addEventListener("vdv:info", function (e) { info = e.detail; kick(); });
    sec.addEventListener("pointermove", function (e) {
      var r = sec.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
    }, { passive: true });
  })();
})();
