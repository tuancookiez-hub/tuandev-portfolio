function gn(A,o){let T=A;we(),o={IMMEDIATE:!0,TRIGGER:"hover",AUTO:!1,INTERVAL:3e3,SIM_RESOLUTION:128,DYE_RESOLUTION:1024,CAPTURE_RESOLUTION:512,DENSITY_DISSIPATION:1,VELOCITY_DISSIPATION:.2,PRESSURE:.8,PRESSURE_ITERATIONS:20,CURL:30,SPLAT_RADIUS:.25,SPLAT_FORCE:6e3,SPLAT_COUNT:Number.parseInt(Math.random()*20)+5,SPLAT_COLOR:void 0,SHADING:!0,COLORFUL:!0,COLOR_UPDATE_SPEED:10,PAUSED:!1,BACK_COLOR:{r:0,g:0,b:0},TRANSPARENT:!1,BLOOM:!0,BLOOM_ITERATIONS:8,BLOOM_RESOLUTION:256,BLOOM_INTENSITY:.8,BLOOM_THRESHOLD:.6,BLOOM_SOFT_KNEE:.7,SUNRAYS:!0,SUNRAYS_RESOLUTION:196,SUNRAYS_WEIGHT:1,...o};function oe(){this.id=-1,this.texcoordX=0,this.texcoordY=0,this.prevTexcoordX=0,this.prevTexcoordY=0,this.deltaX=0,this.deltaY=0,this.down=!1,this.moved=!1,this.color=de()}let B=[],S=[],p=[];B.push(new oe);let{gl:e,ext:v}=ae(T);C()&&(o.DYE_RESOLUTION=512),v.supportLinearFiltering||(o.DYE_RESOLUTION=512,o.SHADING=!1,o.BLOOM=!1,o.SUNRAYS=!1);function ae(n){let t={alpha:!0,depth:!1,stencil:!1,antialias:!1,preserveDrawingBuffer:!1},r=n.getContext("webgl2",t),i=!!r;i||(r=n.getContext("webgl",t)||n.getContext("experimental-webgl",t));let a,f;i?(r.getExtension("EXT_color_buffer_float"),f=r.getExtension("OES_texture_float_linear")):(a=r.getExtension("OES_texture_half_float"),f=r.getExtension("OES_texture_half_float_linear")),r.clearColor(0,0,0,1);let u=i?r.HALF_FLOAT:a.HALF_FLOAT_OES,s,c,G;return i?(s=D(r,r.RGBA16F,r.RGBA,u),c=D(r,r.RG16F,r.RG,u),G=D(r,r.R16F,r.RED,u)):(s=D(r,r.RGBA,r.RGBA,u),c=D(r,r.RGBA,r.RGBA,u),G=D(r,r.RGBA,r.RGBA,u)),{gl:r,ext:{formatRGBA:s,formatRG:c,formatR:G,halfFloatTexType:u,supportLinearFiltering:f}}}function D(n,t,r,i){if(!L(n,t,r,i))switch(t){case n.R16F:return D(n,n.RG16F,n.RG,i);case n.RG16F:return D(n,n.RGBA16F,n.RGBA,i);default:return null}return{internalFormat:t,format:r}}function L(n,t,r,i){let a=n.createTexture();n.bindTexture(n.TEXTURE_2D,a),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,t,4,4,0,r,i,null);let f=n.createFramebuffer();return n.bindFramebuffer(n.FRAMEBUFFER,f),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,a,0),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE}function C(){return/Mobi|Android/i.test(navigator.userAgent)}class N{constructor(t,r){this.vertexShader=t,this.fragmentShaderSource=r,this.programs=[],this.activeProgram=null,this.uniforms=[]}setKeywords(t){let r=0;for(let a=0;a<t.length;a++)r+=En(t[a]);let i=this.programs[r];if(!i){let a=m(e.FRAGMENT_SHADER,this.fragmentShaderSource,t);i=Y(this.vertexShader,a),this.programs[r]=i}i!==this.activeProgram&&(this.uniforms=H(i),this.activeProgram=i)}bind(){e.useProgram(this.activeProgram)}}class E{constructor(t,r){this.uniforms={},this.program=Y(t,r),this.uniforms=H(this.program)}bind(){e.useProgram(this.program)}}function Y(n,t){let r=e.createProgram();if(e.attachShader(r,n),e.attachShader(r,t),e.linkProgram(r),b)return w.push([r,!0]),r;if(!e.getProgramParameter(r,e.LINK_STATUS))throw e.getProgramInfoLog(r);return r}function H(n){let t=[],r=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let i=0;i<r;i++){let a=e.getActiveUniform(n,i).name;t[a]=e.getUniformLocation(n,a)}return t}function m(n,t,r){t=O(t,r);let i=e.createShader(n);if(e.shaderSource(i,t),e.compileShader(i),b)return w.push([i,!1]),i;if(!e.getShaderParameter(i,e.COMPILE_STATUS))throw e.getShaderInfoLog(i);return i}function O(n,t){if(!t)return n;let r="";return t.forEach(i=>{r+=`#define ${i}
`}),r+n}let b=e.getExtension("KHR_parallel_shader_compile"),w=[],g=m(e.VERTEX_SHADER,`
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;
    void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`),ue=m(e.VERTEX_SHADER,`
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform vec2 texelSize;
    void main () {
        vUv = aPosition * 0.5 + 0.5;
        float offset = 1.33333333;
        vL = vUv - texelSize * offset;
        vR = vUv + texelSize * offset;
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`),q=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform sampler2D uTexture;
    void main () {
        vec4 sum = texture2D(uTexture, vUv) * 0.29411764;
        sum += texture2D(uTexture, vL) * 0.35294117;
        sum += texture2D(uTexture, vR) * 0.35294117;
        gl_FragColor = sum;
    }
`),$=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    void main () {
        gl_FragColor = texture2D(uTexture, vUv);
    }
`),R=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;
    void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
    }
`),U=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    uniform vec4 color;
    void main () {
        gl_FragColor = color;
    }
`),x=m(e.FRAGMENT_SHADER,o.TRANSPARENT?`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float aspectRatio;
    #define SCALE 25.0
    void main () {
        vec2 uv = floor(vUv * SCALE * vec2(aspectRatio, 1.0));
        float v = mod(uv.x + uv.y, 2.0);
        v = v * 0.1 + 0.8;
        gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
    }
`:`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float aspectRatio;
    #define SCALE 25.0
    void main () {
        vec2 uv = floor(vUv * SCALE * vec2(aspectRatio, 1.0));
        float v = mod(uv.x + uv.y, 2.0);
        v = v * 0.1 + 0.8;
        gl_FragColor = vec4(vec3(v), 1.0);
    }
`),F=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform vec3 curve;
    uniform float threshold;
    void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;
        float br = max(c.r, max(c.g, c.b));
        float rq = clamp(br - curve.x, 0.0, curve.y);
        rq = curve.z * rq * rq;
        c *= max(rq, br - threshold) / max(br, 0.0001);
        gl_FragColor = vec4(c, 0.0);
    }
`),z=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    void main () {
        vec4 sum = vec4(0.0);
        sum += texture2D(uTexture, vL);
        sum += texture2D(uTexture, vR);
        sum += texture2D(uTexture, vT);
        sum += texture2D(uTexture, vB);
        sum *= 0.25;
        gl_FragColor = sum;
    }
`),j=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform float intensity;
    void main () {
        vec4 sum = vec4(0.0);
        sum += texture2D(uTexture, vL);
        sum += texture2D(uTexture, vR);
        sum += texture2D(uTexture, vT);
        sum += texture2D(uTexture, vB);
        sum *= 0.25;
        gl_FragColor = sum * intensity;
    }
`),Pe=m(e.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    void main () {
        vec4 c = texture2D(uTexture, vUv);
        float br = max(c.r, max(c.g, c.b));
        c.a = 1.0 - min(max(br * 20.0, 0.0), 0.8);
        gl_FragColor = c;
    }
`),Be=m(e.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float weight;
    #define ITERATIONS 16
    void main () {
        float Density = 0.3;
        float Decay = 0.95;
        float Exposure = 0.7;
        vec2 coord = vUv;
        vec2 dir = vUv - 0.5;
        dir *= 1.0 / float(ITERATIONS) * Density;
        float illuminationDecay = 1.0;
        float color = texture2D(uTexture, vUv).a;
        for (int i = 0; i < ITERATIONS; i++)
        {
            coord -= dir;
            float col = texture2D(uTexture, coord).a;
            color += col * illuminationDecay * weight;
            illuminationDecay *= Decay;
        }
        gl_FragColor = vec4(color * Exposure, 0.0, 0.0, 1.0);
    }
`),Ce=m(e.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;
    void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + splat, 1.0);
    }
`),ze=m(e.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform vec2 dyeTexelSize;
    uniform float dt;
    uniform float dissipation;
    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
        vec2 st = uv / tsize - 0.5;
        vec2 iuv = floor(st);
        vec2 fuv = fract(st);
        vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
        vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
        vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
        vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }
    void main () {
    #ifdef MANUAL_FILTERING
        vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
        vec4 result = bilerp(uSource, coord, dyeTexelSize);
    #else
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
    #endif
        float decay = 1.0 + dissipation * dt;
        gl_FragColor = result / decay;
    }`,v.supportLinearFiltering?null:["MANUAL_FILTERING"]),Ge=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;
        vec2 C = texture2D(uVelocity, vUv).xy;
        if (vL.x < 0.0) { L = -C.x; }
        if (vR.x > 1.0) { R = -C.x; }
        if (vT.y > 1.0) { T = -C.y; }
        if (vB.y < 0.0) { B = -C.y; }
        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
`),Xe=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
`),Ye=m(e.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float curl;
    uniform float dt;
    void main () {
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;
        vec2 vel = texture2D(uVelocity, vUv).xy;
        gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);
    }
`),He=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        float C = texture2D(uPressure, vUv).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
`),Ve=m(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
`),h=(e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),e.STATIC_DRAW),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),e.STATIC_DRAW),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.enableVertexAttribArray(0),n=>{e.bindFramebuffer(e.FRAMEBUFFER,n),e.drawElements(e.TRIANGLES,6,e.UNSIGNED_SHORT,0)}),d,l,le,fe,I,ce,Q,xe,pe=qe(),V=new E(ue,q),Se=new E(g,$),se=new E(g,R),De=new E(g,U),Ae=new E(g,x),Z=new E(g,F),W=new E(g,z),J=new E(g,j),_e=new E(g,Pe),ve=new E(g,Be),M=new E(g,Ce),_=new E(g,ze),me=new E(g,Ge),he=new E(g,Xe),X=new E(g,Ye),ee=new E(g,He),ne=new E(g,Ve),P=new N(g,`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform sampler2D uBloom;
    uniform sampler2D uSunrays;
    uniform sampler2D uDithering;
    uniform vec2 ditherScale;
    uniform vec2 texelSize;
    vec3 linearToGamma (vec3 color) {
        color = max(color, vec3(0));
        return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0));
    }
    void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;
    #ifdef SHADING
        vec3 lc = texture2D(uTexture, vL).rgb;
        vec3 rc = texture2D(uTexture, vR).rgb;
        vec3 tc = texture2D(uTexture, vT).rgb;
        vec3 bc = texture2D(uTexture, vB).rgb;
        float dx = length(rc) - length(lc);
        float dy = length(tc) - length(bc);
        vec3 n = normalize(vec3(dx, dy, length(texelSize)));
        vec3 l = vec3(0.0, 0.0, 1.0);
        float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
        c *= diffuse;
    #endif
    #ifdef BLOOM
        vec3 bloom = texture2D(uBloom, vUv).rgb;
    #endif
    #ifdef SUNRAYS
        float sunrays = texture2D(uSunrays, vUv).r;
        c *= sunrays;
    #ifdef BLOOM
        bloom *= sunrays;
    #endif
    #endif
    #ifdef BLOOM
        float noise = texture2D(uDithering, vUv * ditherScale).r;
        noise = noise * 2.0 - 1.0;
        bloom += noise / 255.0;
        bloom = linearToGamma(bloom);
        c += bloom;
    #endif
        float a = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c, a);
    }
`);function Le(){let n=te(o.SIM_RESOLUTION),t=te(o.DYE_RESOLUTION),r=v.halfFloatTexType,i=v.formatRGBA,a=v.formatRG,f=v.formatR,u=v.supportLinearFiltering?e.LINEAR:e.NEAREST;d=d?Ue(d,t.width,t.height,i.internalFormat,i.format,r,u):Te(t.width,t.height,i.internalFormat,i.format,r,u),l=l?Ue(l,n.width,n.height,a.internalFormat,a.format,r,u):Te(n.width,n.height,a.internalFormat,a.format,r,u),le=y(n.width,n.height,f.internalFormat,f.format,r,e.NEAREST),fe=y(n.width,n.height,f.internalFormat,f.format,r,e.NEAREST),I=Te(n.width,n.height,f.internalFormat,f.format,r,e.NEAREST),We(),ke()}function We(){let n=te(o.BLOOM_RESOLUTION),t=v.halfFloatTexType,r=v.formatRGBA,i=v.supportLinearFiltering?e.LINEAR:e.NEAREST;ce=y(n.width,n.height,r.internalFormat,r.format,t,i),p.length=0;for(let a=0;a<o.BLOOM_ITERATIONS;a++){let f=n.width>>a+1,u=n.height>>a+1;if(f<2||u<2)break;let s=y(f,u,r.internalFormat,r.format,t,i);p.push(s)}}function ke(){let n=te(o.SUNRAYS_RESOLUTION),t=v.halfFloatTexType,r=v.formatR,i=v.supportLinearFiltering?e.LINEAR:e.NEAREST;Q=y(n.width,n.height,r.internalFormat,r.format,t,i),xe=y(n.width,n.height,r.internalFormat,r.format,t,i)}function y(n,t,r,i,a,f){e.activeTexture(e.TEXTURE0);let u=e.createTexture();e.bindTexture(e.TEXTURE_2D,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,r,n,t,0,i,a,null);let s=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,u,0),e.viewport(0,0,n,t),e.clear(e.COLOR_BUFFER_BIT),{texture:u,fbo:s,width:n,height:t,texelSizeX:1/n,texelSizeY:1/t,attach(c){return e.activeTexture(e.TEXTURE0+c),e.bindTexture(e.TEXTURE_2D,u),c}}}function Te(n,t,r,i,a,f){let u=y(n,t,r,i,a,f),s=y(n,t,r,i,a,f);return{width:n,height:t,texelSizeX:u.texelSizeX,texelSizeY:u.texelSizeY,get read(){return u},set read(c){u=c},get write(){return s},set write(c){s=c},swap(){let c=u;u=s,s=c}}}function Ke(n,t,r,i,a,f,u){let s=y(t,r,i,a,f,u);return Se.bind(),e.uniform1i(Se.uniforms.uTexture,n.attach(0)),h(s.fbo),s}function Ue(n,t,r,i,a,f,u){return n.width===t&&n.height===r||(n.read=Ke(n.read,t,r,i,a,f,u),n.write=y(t,r,i,a,f,u),n.width=t,n.height=r,n.texelSizeX=1/t,n.texelSizeY=1/r),n}function qe(n){let t=e.createTexture();e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.REPEAT),e.texImage2D(e.TEXTURE_2D,0,e.RGB,1,1,0,e.RGB,e.UNSIGNED_BYTE,new Uint8Array([255,255,255]));let r={texture:t,width:1,height:1,attach(a){return e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,t),a}},i=new Image;return i.onload=()=>{r.width=i.width,r.height=i.height,e.bindTexture(e.TEXTURE_2D,t),e.texImage2D(e.TEXTURE_2D,0,e.RGB,e.RGB,e.UNSIGNED_BYTE,i)},r}function $e(){let n=[];o.SHADING&&n.push("SHADING"),o.BLOOM&&n.push("BLOOM"),o.SUNRAYS&&n.push("SUNRAYS"),P.setKeywords(n)}let ye=!1;function Oe(){ye=!0,$e(),Le(),o.IMMEDIATE&&Fe(o.SPLAT_COUNT)}function je(){if(!b)return!0;for(let n=0;n<w.length;n++){let[t,r]=w[n];if(!(r?e.getProgramParameter(t,b.COMPLETION_STATUS_KHR):e.getShaderParameter(t,b.COMPLETION_STATUS_KHR)))return!1}for(let[n,t]of w)(t?!e.getProgramParameter(n,e.LINK_STATUS):!e.getShaderParameter(n,e.COMPILE_STATUS))&&console.error("fluid shader:",t?e.getProgramInfoLog(n):e.getShaderInfoLog(n));return w=[],!0}b||Oe();function be(){k||(o.AUTO&&o.INTERVAL&&!o.PAUSED&&S.push(o.SPLAT_COUNT),setTimeout(be,o.INTERVAL))}setTimeout(be,o.INTERVAL);let Ee=Date.now(),re=0,k=!1;K();function K(){if(k)return;if(!je()){requestAnimationFrame(K);return}if(!ye){Oe(),requestAnimationFrame(K);return}let n=Qe();(!o.FRAME||o.FRAME(n)!==!1)&&(we()&&Le(),Ze(n),Je(),o.PAUSED||en(n),nn()),requestAnimationFrame(K)}function Qe(){let n=Date.now(),t=(n-Ee)/1e3;return t=Math.min(t,.016666),Ee=n,t}function we(){let n=Ne(T.clientWidth),t=Ne(T.clientHeight);return T.width!==n||T.height!==t?(T.width=n,T.height=t,!0):!1}function Ze(n){o.COLORFUL&&(re+=n*o.COLOR_UPDATE_SPEED,re>=1&&(re=hn(re,0,1),B.forEach(t=>{t.color=de()})))}function Je(){S.length>0&&Fe(S.pop()),B.forEach(n=>{n.moved&&(n.moved=!1,fn(n))})}function en(n){e.disable(e.BLEND),e.viewport(0,0,l.width,l.height),he.bind(),e.uniform2f(he.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(he.uniforms.uVelocity,l.read.attach(0)),h(fe.fbo),X.bind(),e.uniform2f(X.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(X.uniforms.uVelocity,l.read.attach(0)),e.uniform1i(X.uniforms.uCurl,fe.attach(1)),e.uniform1f(X.uniforms.curl,o.CURL),e.uniform1f(X.uniforms.dt,n),h(l.write.fbo),l.swap(),me.bind(),e.uniform2f(me.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(me.uniforms.uVelocity,l.read.attach(0)),h(le.fbo),se.bind(),e.uniform1i(se.uniforms.uTexture,I.read.attach(0)),e.uniform1f(se.uniforms.value,o.PRESSURE),h(I.write.fbo),I.swap(),ee.bind(),e.uniform2f(ee.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(ee.uniforms.uDivergence,le.attach(0));for(let r=0;r<o.PRESSURE_ITERATIONS;r++)e.uniform1i(ee.uniforms.uPressure,I.read.attach(1)),h(I.write.fbo),I.swap();ne.bind(),e.uniform2f(ne.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(ne.uniforms.uPressure,I.read.attach(0)),e.uniform1i(ne.uniforms.uVelocity,l.read.attach(1)),h(l.write.fbo),l.swap(),_.bind(),e.uniform2f(_.uniforms.texelSize,l.texelSizeX,l.texelSizeY),v.supportLinearFiltering||e.uniform2f(_.uniforms.dyeTexelSize,l.texelSizeX,l.texelSizeY);let t=l.read.attach(0);e.uniform1i(_.uniforms.uVelocity,t),e.uniform1i(_.uniforms.uSource,t),e.uniform1f(_.uniforms.dt,n),e.uniform1f(_.uniforms.dissipation,o.VELOCITY_DISSIPATION),h(l.write.fbo),l.swap(),e.viewport(0,0,d.width,d.height),v.supportLinearFiltering||e.uniform2f(_.uniforms.dyeTexelSize,d.texelSizeX,d.texelSizeY),e.uniform1i(_.uniforms.uVelocity,l.read.attach(0)),e.uniform1i(_.uniforms.uSource,d.read.attach(1)),e.uniform1f(_.uniforms.dissipation,o.DENSITY_DISSIPATION),h(d.write.fbo),d.swap()}function nn(n){o.BLOOM&&an(d.read,ce),o.SUNRAYS&&(un(d.read,d.write,Q),ln(Q,xe,1)),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.enable(e.BLEND);let t=e.drawingBufferWidth,r=e.drawingBufferHeight;e.viewport(0,0,t,r);let i=null;o.TRANSPARENT||rn(i,mn(o.BACK_COLOR)),o.TRANSPARENT&&tn(i),on(i,t,r)}function rn(n,t){De.bind(),e.uniform4f(De.uniforms.color,t.r,t.g,t.b,1),h(n)}function tn(n){Ae.bind(),e.uniform1f(Ae.uniforms.aspectRatio,T.width/T.height),h(n)}function on(n,t,r){if(P.bind(),o.SHADING&&e.uniform2f(P.uniforms.texelSize,1/t,1/r),e.uniform1i(P.uniforms.uTexture,d.read.attach(0)),o.BLOOM){e.uniform1i(P.uniforms.uBloom,ce.attach(1)),e.uniform1i(P.uniforms.uDithering,pe.attach(2));let i=Tn(pe,t,r);e.uniform2f(P.uniforms.ditherScale,i.x,i.y)}o.SUNRAYS&&e.uniform1i(P.uniforms.uSunrays,Q.attach(3)),h(n)}function an(n,t){if(p.length<2)return;let r=t;e.disable(e.BLEND),Z.bind();let i=o.BLOOM_THRESHOLD*o.BLOOM_SOFT_KNEE+1e-4,a=o.BLOOM_THRESHOLD-i,f=i*2,u=.25/i;e.uniform3f(Z.uniforms.curve,a,f,u),e.uniform1f(Z.uniforms.threshold,o.BLOOM_THRESHOLD),e.uniform1i(Z.uniforms.uTexture,n.attach(0)),e.viewport(0,0,r.width,r.height),h(r.fbo),W.bind();for(let s=0;s<p.length;s++){let c=p[s];e.uniform2f(W.uniforms.texelSize,r.texelSizeX,r.texelSizeY),e.uniform1i(W.uniforms.uTexture,r.attach(0)),e.viewport(0,0,c.width,c.height),h(c.fbo),r=c}e.blendFunc(e.ONE,e.ONE),e.enable(e.BLEND);for(let s=p.length-2;s>=0;s--){let c=p[s];e.uniform2f(W.uniforms.texelSize,r.texelSizeX,r.texelSizeY),e.uniform1i(W.uniforms.uTexture,r.attach(0)),e.viewport(0,0,c.width,c.height),h(c.fbo),r=c}e.disable(e.BLEND),J.bind(),e.uniform2f(J.uniforms.texelSize,r.texelSizeX,r.texelSizeY),e.uniform1i(J.uniforms.uTexture,r.attach(0)),e.uniform1f(J.uniforms.intensity,o.BLOOM_INTENSITY),e.viewport(0,0,t.width,t.height),h(t.fbo)}function un(n,t,r){e.disable(e.BLEND),_e.bind(),e.uniform1i(_e.uniforms.uTexture,n.attach(0)),e.viewport(0,0,t.width,t.height),h(t.fbo),ve.bind(),e.uniform1f(ve.uniforms.weight,o.SUNRAYS_WEIGHT),e.uniform1i(ve.uniforms.uTexture,t.attach(0)),e.viewport(0,0,r.width,r.height),h(r.fbo)}function ln(n,t,r){V.bind();for(let i=0;i<r;i++)e.uniform2f(V.uniforms.texelSize,n.texelSizeX,0),e.uniform1i(V.uniforms.uTexture,n.attach(0)),h(t.fbo),e.uniform2f(V.uniforms.texelSize,0,n.texelSizeY),e.uniform1i(V.uniforms.uTexture,t.attach(0)),h(n.fbo)}function fn(n){let t=n.deltaX*o.SPLAT_FORCE,r=n.deltaY*o.SPLAT_FORCE;ge(n.texcoordX,n.texcoordY,t,r,n.color)}function Fe(n){for(let t=0;t<n;t++){let r=de();o.SPLAT_COLOR||(r.r*=10,r.g*=10,r.b*=10),ge(Math.random(),Math.random(),1e3*(Math.random()-.5),1e3*(Math.random()-.5),r)}}function ge(n,t,r,i,a){e.viewport(0,0,l.width,l.height),M.bind(),e.uniform1i(M.uniforms.uTarget,l.read.attach(0)),e.uniform1f(M.uniforms.aspectRatio,T.width/T.height),e.uniform2f(M.uniforms.point,n,t),e.uniform3f(M.uniforms.color,r,i,0),e.uniform1f(M.uniforms.radius,cn(o.SPLAT_RADIUS/100)),h(l.write.fbo),l.swap(),e.viewport(0,0,d.width,d.height),e.uniform1i(M.uniforms.uTarget,d.read.attach(0)),e.uniform3f(M.uniforms.color,a.r,a.g,a.b),h(d.write.fbo),d.swap()}function cn(n){let t=T.width/T.height;return t>1&&(n*=t),n}function sn(){let n=vn(Math.random(),1,1);return n.r*=.15,n.g*=.15,n.b*=.15,n}function de(){let n=o.SPLAT_COLOR||sn();return{r:n.r,g:n.g,b:n.b}}function vn(n,t,r){let i,a,f,u=Math.floor(n*6),s=n*6-u,c=r*(1-t),G=r*(1-s*t),Re=r*(1-(1-s)*t);switch(u%6){case 0:i=r,a=Re,f=c;break;case 1:i=G,a=r,f=c;break;case 2:i=c,a=r,f=Re;break;case 3:i=c,a=G,f=r;break;case 4:i=Re,a=c,f=r;break;case 5:i=r,a=c,f=G;break}return{r:i,g:a,b:f}}function mn(n){return{r:n.r/255,g:n.g/255,b:n.b/255}}function hn(n,t,r){let i=r-t;return i===0?t:(n-t)%i+t}function te(n){let t=e.drawingBufferWidth/e.drawingBufferHeight;t<1&&(t=1/t);let r=Math.round(n),i=Math.round(n*t);return e.drawingBufferWidth>e.drawingBufferHeight?{width:i,height:r}:{width:r,height:i}}function Tn(n,t,r){return{x:t/n.width,y:r/n.height}}function Ne(n){let t=Math.min(window.devicePixelRatio||1,o.MAX_DPR||8);return Math.floor(n*t)}return{splat:ge,stop(){k=!0},resume(){k&&(k=!1,Ee=Date.now(),K())}};function En(n){if(n.length===0)return 0;let t=0;for(let r=0;r<n.length;r++)t=(t<<5)-t+n.charCodeAt(r),t|=0;return t}}const dn=[{r:.02,g:.2,b:.56},{r:.06,g:.3,b:.62},{r:.12,g:.34,b:.56}],Rn=[{r:.1,g:.36,b:.95},{r:.16,g:.52,b:1},{r:.3,g:.42,b:.9}],ie=A=>{const o=document.documentElement.dataset.theme==="dark"?Rn:dn,T=o[Math.floor(Math.random()*o.length)];return{r:T.r*A,g:T.g*A,b:T.b*A}},Ie=5200,xn=1700,pn=2600,Me={fine:30,coarse:48};function Sn(A){const o=window.matchMedia("(prefers-reduced-motion: reduce)");let T=()=>{};const oe=()=>{const S=document.createElement("canvas");A.appendChild(S);const p=window.matchMedia("(pointer: coarse)").matches,e=A.closest(".desk-page");let v=S.getBoundingClientRect();const ae=()=>{v=S.getBoundingClientRect()},D=new ResizeObserver(ae);D.observe(A);let L=null,C=null,N=null,E=0;const Y=R=>({x:(R.clientX-v.left)/Math.max(1,v.width),y:1-(R.clientY-v.top)/Math.max(1,v.height)}),H=R=>{L=Y(R),E=performance.now()},m=R=>{N=Y(R),C=N,E=performance.now()};let O=null,b=0,w=0;const g=p?Me.coarse:Me.fine,ue=()=>{const R=O;if(!R)return!0;const U=performance.now();if(N){const x=Math.random()*Math.PI*2;R.splat(N.x,N.y,Math.cos(x)*320,Math.sin(x)*320,ie(.4)),N=null}if(L){if(C){let x=L.x-C.x,F=L.y-C.y;const z=v.width/Math.max(1,v.height);z<1?x*=z:F/=z,(x!==0||F!==0)&&R.splat(L.x,L.y,x*Ie,F*Ie,ie(.15))}C=L,L=null}if(U-b>xn){b=U;const x=U*21e-5,F=.5+.38*Math.sin(x*1.3),z=.5+.34*Math.sin(x*.9+1.7),j=x*2.4;R.splat(F,z,Math.cos(j)*240,Math.sin(j)*240,ie(.34))}return U-E>pn&&U-w<g?!1:(w=U,!0)};try{O=gn(S,{IMMEDIATE:!1,AUTO:!1,TRANSPARENT:!0,BLOOM:!1,SUNRAYS:!1,SHADING:!0,COLORFUL:!1,SIM_RESOLUTION:p?64:96,DYE_RESOLUTION:p?256:512,PRESSURE_ITERATIONS:p?8:14,DENSITY_DISSIPATION:.55,VELOCITY_DISSIPATION:.35,CURL:14,SPLAT_RADIUS:p?.5:.36,MAX_DPR:1,FRAME:ue})}catch{return D.disconnect(),S.remove(),()=>{}}for(const[R,U,x,F]of[[.78,.72,-260,-120],[.6,.3,180,200],[.86,.22,-140,260],[.3,.62,220,-90]])O.splat(R,U,x,F,ie(.42));const q=()=>{!e||!O||(e.dataset.fitted==="true"&&e.dataset.deskClear==="false"?O.stop():O.resume())},$=new MutationObserver(q);return e&&$.observe(e,{attributes:!0,attributeFilter:["data-fitted","data-desk-clear"]}),q(),window.addEventListener("pointermove",H,{passive:!0}),window.addEventListener("pointerdown",m,{passive:!0}),()=>{window.removeEventListener("pointermove",H),window.removeEventListener("pointerdown",m),D.disconnect(),$.disconnect(),O?.stop(),(S.getContext("webgl2")??S.getContext("webgl"))?.getExtension("WEBGL_lose_context")?.loseContext(),S.remove()}},B=()=>{T(),T=o.matches?()=>{}:oe(),A.dataset.shader="ready"};return B(),o.addEventListener("change",B),()=>{o.removeEventListener("change",B),T(),delete A.dataset.shader}}export{Sn as mountFluidWallpaper};
