import{d as He}from"./main-C4B-oETY.js";import"./keyboard-BmXbnI3R.js";function xn(A,o){let d=A;Ge(),o={IMMEDIATE:!0,TRIGGER:"hover",AUTO:!1,INTERVAL:3e3,SIM_RESOLUTION:128,DYE_RESOLUTION:1024,CAPTURE_RESOLUTION:512,DENSITY_DISSIPATION:1,VELOCITY_DISSIPATION:.2,PRESSURE:.8,PRESSURE_ITERATIONS:20,CURL:30,SPLAT_RADIUS:.25,SPLAT_FORCE:6e3,SPLAT_COUNT:Number.parseInt(Math.random()*20)+5,SPLAT_COLOR:void 0,SHADING:!0,COLORFUL:!0,COLOR_UPDATE_SPEED:10,PAUSED:!1,BACK_COLOR:{r:0,g:0,b:0},TRANSPARENT:!1,BLOOM:!0,BLOOM_ITERATIONS:8,BLOOM_RESOLUTION:256,BLOOM_INTENSITY:.8,BLOOM_THRESHOLD:.6,BLOOM_SOFT_KNEE:.7,SUNRAYS:!0,SUNRAYS_RESOLUTION:196,SUNRAYS_WEIGHT:1,...o};function me(){this.id=-1,this.texcoordX=0,this.texcoordY=0,this.prevTexcoordX=0,this.prevTexcoordY=0,this.deltaX=0,this.deltaY=0,this.down=!1,this.moved=!1,this.color=Ue()}let P=[],p=[],y=[];P.push(new me);let{gl:e,ext:v}=B(d);k()&&(o.DYE_RESOLUTION=512),v.supportLinearFiltering||(o.DYE_RESOLUTION=512,o.SHADING=!1,o.BLOOM=!1,o.SUNRAYS=!1);function B(n){let r={alpha:!0,depth:!1,stencil:!1,antialias:!1,preserveDrawingBuffer:!1},t=n.getContext("webgl2",r),i=!!t;i||(t=n.getContext("webgl",r)||n.getContext("experimental-webgl",r));let a,f;i?(t.getExtension("EXT_color_buffer_float"),f=t.getExtension("OES_texture_float_linear")):(a=t.getExtension("OES_texture_half_float"),f=t.getExtension("OES_texture_half_float_linear")),t.clearColor(0,0,0,1);let u=i?t.HALF_FLOAT:a.HALF_FLOAT_OES,s,c,X;return i?(s=x(t,t.RGBA16F,t.RGBA,u),c=x(t,t.RG16F,t.RG,u),X=x(t,t.R16F,t.RED,u)):(s=x(t,t.RGBA,t.RGBA,u),c=x(t,t.RGBA,t.RGBA,u),X=x(t,t.RGBA,t.RGBA,u)),{gl:t,ext:{formatRGBA:s,formatRG:c,formatR:X,halfFloatTexType:u,supportLinearFiltering:f}}}function x(n,r,t,i){if(!Te(n,r,t,i))switch(r){case n.R16F:return x(n,n.RG16F,n.RG,i);case n.RG16F:return x(n,n.RGBA16F,n.RGBA,i);default:return null}return{internalFormat:r,format:t}}function Te(n,r,t,i){let a=n.createTexture();n.bindTexture(n.TEXTURE_2D,a),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,r,4,4,0,t,i,null);let f=n.createFramebuffer();return n.bindFramebuffer(n.FRAMEBUFFER,f),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,a,0),n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE}function k(){return/Mobi|Android/i.test(navigator.userAgent)}class L{constructor(r,t){this.vertexShader=r,this.fragmentShaderSource=t,this.programs=[],this.activeProgram=null,this.uniforms=[]}setKeywords(r){let t=0;for(let a=0;a<r.length;a++)t+=Rn(r[a]);let i=this.programs[t];if(!i){let a=T(e.FRAGMENT_SHADER,this.fragmentShaderSource,r);i=b(this.vertexShader,a),this.programs[t]=i}i!==this.activeProgram&&(this.uniforms=Y(i),this.activeProgram=i)}bind(){e.useProgram(this.activeProgram)}}class m{constructor(r,t){this.uniforms={},this.program=b(r,t),this.uniforms=Y(this.program)}bind(){e.useProgram(this.program)}}function b(n,r){let t=e.createProgram();if(e.attachShader(t,n),e.attachShader(t,r),e.linkProgram(t),U)return I.push([t,!0]),t;if(!e.getProgramParameter(t,e.LINK_STATUS))throw e.getProgramInfoLog(t);return t}function Y(n){let r=[],t=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let i=0;i<t;i++){let a=e.getActiveUniform(n,i).name;r[a]=e.getUniformLocation(n,a)}return r}function T(n,r,t){r=H(r,t);let i=e.createShader(n);if(e.shaderSource(i,r),e.compileShader(i),U)return I.push([i,!1]),i;if(!e.getShaderParameter(i,e.COMPILE_STATUS))throw e.getShaderInfoLog(i);return i}function H(n,r){if(!r)return n;let t="";return r.forEach(i=>{t+=`#define ${i}
`}),t+n}let U=e.getExtension("KHR_parallel_shader_compile"),I=[],E=T(e.VERTEX_SHADER,`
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
`),D=T(e.VERTEX_SHADER,`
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
`),J=T(e.FRAGMENT_SHADER,`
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
`),ee=T(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    void main () {
        gl_FragColor = texture2D(uTexture, vUv);
    }
`),he=T(e.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;
    void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
    }
`),de=T(e.FRAGMENT_SHADER,`
    precision mediump float;
    uniform vec4 color;
    void main () {
        gl_FragColor = color;
    }
`),ne=T(e.FRAGMENT_SHADER,o.TRANSPARENT?`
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
`),K=T(e.FRAGMENT_SHADER,`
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
`),te=T(e.FRAGMENT_SHADER,`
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
`),q=T(e.FRAGMENT_SHADER,`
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
`),re=T(e.FRAGMENT_SHADER,`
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
`),g=T(e.FRAGMENT_SHADER,`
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
`),O=T(e.FRAGMENT_SHADER,`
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
`),C=T(e.FRAGMENT_SHADER,`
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
    }`,v.supportLinearFiltering?null:["MANUAL_FILTERING"]),V=T(e.FRAGMENT_SHADER,`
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
`),S=T(e.FRAGMENT_SHADER,`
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
`),z=T(e.FRAGMENT_SHADER,`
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
`),G=T(e.FRAGMENT_SHADER,`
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
`),ie=T(e.FRAGMENT_SHADER,`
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
`),h=(e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),e.STATIC_DRAW),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),e.STATIC_DRAW),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.enableVertexAttribArray(0),n=>{e.bindFramebuffer(e.FRAMEBUFFER,n),e.drawElements(e.TRIANGLES,6,e.UNSIGNED_SHORT,0)}),R,l,Ee,ge,N,Re,oe,we,ye=Qe(),j=new m(D,J),be=new m(E,ee),xe=new m(E,he),Ie=new m(E,de),Ne=new m(E,ne),ae=new m(E,K),$=new m(E,te),ue=new m(E,q),Fe=new m(E,re),Se=new m(E,g),F=new m(E,O),_=new m(E,C),pe=new m(E,V),De=new m(E,S),W=new m(E,z),le=new m(E,G),fe=new m(E,ie),M=new L(E,`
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
`);function Me(){let n=se(o.SIM_RESOLUTION),r=se(o.DYE_RESOLUTION),t=v.halfFloatTexType,i=v.formatRGBA,a=v.formatRG,f=v.formatR,u=v.supportLinearFiltering?e.LINEAR:e.NEAREST;R=R?Pe(R,r.width,r.height,i.internalFormat,i.format,t,u):Ae(r.width,r.height,i.internalFormat,i.format,t,u),l=l?Pe(l,n.width,n.height,a.internalFormat,a.format,t,u):Ae(n.width,n.height,a.internalFormat,a.format,t,u),Ee=w(n.width,n.height,f.internalFormat,f.format,t,e.NEAREST),ge=w(n.width,n.height,f.internalFormat,f.format,t,e.NEAREST),N=Ae(n.width,n.height,f.internalFormat,f.format,t,e.NEAREST),qe(),je()}function qe(){let n=se(o.BLOOM_RESOLUTION),r=v.halfFloatTexType,t=v.formatRGBA,i=v.supportLinearFiltering?e.LINEAR:e.NEAREST;Re=w(n.width,n.height,t.internalFormat,t.format,r,i),y.length=0;for(let a=0;a<o.BLOOM_ITERATIONS;a++){let f=n.width>>a+1,u=n.height>>a+1;if(f<2||u<2)break;let s=w(f,u,t.internalFormat,t.format,r,i);y.push(s)}}function je(){let n=se(o.SUNRAYS_RESOLUTION),r=v.halfFloatTexType,t=v.formatR,i=v.supportLinearFiltering?e.LINEAR:e.NEAREST;oe=w(n.width,n.height,t.internalFormat,t.format,r,i),we=w(n.width,n.height,t.internalFormat,t.format,r,i)}function w(n,r,t,i,a,f){e.activeTexture(e.TEXTURE0);let u=e.createTexture();e.bindTexture(e.TEXTURE_2D,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,t,n,r,0,i,a,null);let s=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,u,0),e.viewport(0,0,n,r),e.clear(e.COLOR_BUFFER_BIT),{texture:u,fbo:s,width:n,height:r,texelSizeX:1/n,texelSizeY:1/r,attach(c){return e.activeTexture(e.TEXTURE0+c),e.bindTexture(e.TEXTURE_2D,u),c}}}function Ae(n,r,t,i,a,f){let u=w(n,r,t,i,a,f),s=w(n,r,t,i,a,f);return{width:n,height:r,texelSizeX:u.texelSizeX,texelSizeY:u.texelSizeY,get read(){return u},set read(c){u=c},get write(){return s},set write(c){s=c},swap(){let c=u;u=s,s=c}}}function $e(n,r,t,i,a,f,u){let s=w(r,t,i,a,f,u);return be.bind(),e.uniform1i(be.uniforms.uTexture,n.attach(0)),h(s.fbo),s}function Pe(n,r,t,i,a,f,u){return n.width===r&&n.height===t||(n.read=$e(n.read,r,t,i,a,f,u),n.write=w(r,t,i,a,f,u),n.width=r,n.height=t,n.texelSizeX=1/r,n.texelSizeY=1/t),n}function Qe(n){let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.REPEAT),e.texImage2D(e.TEXTURE_2D,0,e.RGB,1,1,0,e.RGB,e.UNSIGNED_BYTE,new Uint8Array([255,255,255]));let t={texture:r,width:1,height:1,attach(a){return e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,r),a}},i=new Image;return i.onload=()=>{t.width=i.width,t.height=i.height,e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGB,e.RGB,e.UNSIGNED_BYTE,i)},t}function Ze(){let n=[];o.SHADING&&n.push("SHADING"),o.BLOOM&&n.push("BLOOM"),o.SUNRAYS&&n.push("SUNRAYS"),M.setKeywords(n)}let Be=!1;function Ce(){Be=!0,Ze(),Me(),o.IMMEDIATE&&Xe(o.SPLAT_COUNT)}function Je(){if(!U)return!0;for(let n=0;n<I.length;n++){let[r,t]=I[n];if(!(t?e.getProgramParameter(r,U.COMPLETION_STATUS_KHR):e.getShaderParameter(r,U.COMPLETION_STATUS_KHR)))return!1}for(let[n,r]of I)(r?!e.getProgramParameter(n,e.LINK_STATUS):!e.getShaderParameter(n,e.COMPILE_STATUS))&&console.error("fluid shader:",r?e.getProgramInfoLog(n):e.getShaderInfoLog(n));return I=[],!0}U||Ce();function ze(){Q||(o.AUTO&&o.INTERVAL&&!o.PAUSED&&p.push(o.SPLAT_COUNT),setTimeout(ze,o.INTERVAL))}setTimeout(ze,o.INTERVAL);let _e=Date.now(),ce=0,Q=!1;Z();function Z(){if(Q)return;if(!Je()){requestAnimationFrame(Z);return}if(!Be){Ce(),requestAnimationFrame(Z);return}let n=en();(!o.FRAME||o.FRAME(n)!==!1)&&(Ge()&&Me(),nn(n),tn(),o.PAUSED||rn(n),on()),requestAnimationFrame(Z)}function en(){let n=Date.now(),r=(n-_e)/1e3;return r=Math.min(r,.016666),_e=n,r}function Ge(){let n=Ye(d.clientWidth),r=Ye(d.clientHeight);return d.width!==n||d.height!==r?(d.width=n,d.height=r,!0):!1}function nn(n){o.COLORFUL&&(ce+=n*o.COLOR_UPDATE_SPEED,ce>=1&&(ce=En(ce,0,1),P.forEach(r=>{r.color=Ue()})))}function tn(){p.length>0&&Xe(p.pop()),P.forEach(n=>{n.moved&&(n.moved=!1,vn(n))})}function rn(n){e.disable(e.BLEND),e.viewport(0,0,l.width,l.height),De.bind(),e.uniform2f(De.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(De.uniforms.uVelocity,l.read.attach(0)),h(ge.fbo),W.bind(),e.uniform2f(W.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(W.uniforms.uVelocity,l.read.attach(0)),e.uniform1i(W.uniforms.uCurl,ge.attach(1)),e.uniform1f(W.uniforms.curl,o.CURL),e.uniform1f(W.uniforms.dt,n),h(l.write.fbo),l.swap(),pe.bind(),e.uniform2f(pe.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(pe.uniforms.uVelocity,l.read.attach(0)),h(Ee.fbo),xe.bind(),e.uniform1i(xe.uniforms.uTexture,N.read.attach(0)),e.uniform1f(xe.uniforms.value,o.PRESSURE),h(N.write.fbo),N.swap(),le.bind(),e.uniform2f(le.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(le.uniforms.uDivergence,Ee.attach(0));for(let t=0;t<o.PRESSURE_ITERATIONS;t++)e.uniform1i(le.uniforms.uPressure,N.read.attach(1)),h(N.write.fbo),N.swap();fe.bind(),e.uniform2f(fe.uniforms.texelSize,l.texelSizeX,l.texelSizeY),e.uniform1i(fe.uniforms.uPressure,N.read.attach(0)),e.uniform1i(fe.uniforms.uVelocity,l.read.attach(1)),h(l.write.fbo),l.swap(),_.bind(),e.uniform2f(_.uniforms.texelSize,l.texelSizeX,l.texelSizeY),v.supportLinearFiltering||e.uniform2f(_.uniforms.dyeTexelSize,l.texelSizeX,l.texelSizeY);let r=l.read.attach(0);e.uniform1i(_.uniforms.uVelocity,r),e.uniform1i(_.uniforms.uSource,r),e.uniform1f(_.uniforms.dt,n),e.uniform1f(_.uniforms.dissipation,o.VELOCITY_DISSIPATION),h(l.write.fbo),l.swap(),e.viewport(0,0,R.width,R.height),v.supportLinearFiltering||e.uniform2f(_.uniforms.dyeTexelSize,R.texelSizeX,R.texelSizeY),e.uniform1i(_.uniforms.uVelocity,l.read.attach(0)),e.uniform1i(_.uniforms.uSource,R.read.attach(1)),e.uniform1f(_.uniforms.dissipation,o.DENSITY_DISSIPATION),h(R.write.fbo),R.swap()}function on(n){o.BLOOM&&fn(R.read,Re),o.SUNRAYS&&(cn(R.read,R.write,oe),sn(oe,we,1)),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.enable(e.BLEND);let r=e.drawingBufferWidth,t=e.drawingBufferHeight;e.viewport(0,0,r,t);let i=null;o.TRANSPARENT||an(i,dn(o.BACK_COLOR)),o.TRANSPARENT&&un(i),ln(i,r,t)}function an(n,r){Ie.bind(),e.uniform4f(Ie.uniforms.color,r.r,r.g,r.b,1),h(n)}function un(n){Ne.bind(),e.uniform1f(Ne.uniforms.aspectRatio,d.width/d.height),h(n)}function ln(n,r,t){if(M.bind(),o.SHADING&&e.uniform2f(M.uniforms.texelSize,1/r,1/t),e.uniform1i(M.uniforms.uTexture,R.read.attach(0)),o.BLOOM){e.uniform1i(M.uniforms.uBloom,Re.attach(1)),e.uniform1i(M.uniforms.uDithering,ye.attach(2));let i=gn(ye,r,t);e.uniform2f(M.uniforms.ditherScale,i.x,i.y)}o.SUNRAYS&&e.uniform1i(M.uniforms.uSunrays,oe.attach(3)),h(n)}function fn(n,r){if(y.length<2)return;let t=r;e.disable(e.BLEND),ae.bind();let i=o.BLOOM_THRESHOLD*o.BLOOM_SOFT_KNEE+1e-4,a=o.BLOOM_THRESHOLD-i,f=i*2,u=.25/i;e.uniform3f(ae.uniforms.curve,a,f,u),e.uniform1f(ae.uniforms.threshold,o.BLOOM_THRESHOLD),e.uniform1i(ae.uniforms.uTexture,n.attach(0)),e.viewport(0,0,t.width,t.height),h(t.fbo),$.bind();for(let s=0;s<y.length;s++){let c=y[s];e.uniform2f($.uniforms.texelSize,t.texelSizeX,t.texelSizeY),e.uniform1i($.uniforms.uTexture,t.attach(0)),e.viewport(0,0,c.width,c.height),h(c.fbo),t=c}e.blendFunc(e.ONE,e.ONE),e.enable(e.BLEND);for(let s=y.length-2;s>=0;s--){let c=y[s];e.uniform2f($.uniforms.texelSize,t.texelSizeX,t.texelSizeY),e.uniform1i($.uniforms.uTexture,t.attach(0)),e.viewport(0,0,c.width,c.height),h(c.fbo),t=c}e.disable(e.BLEND),ue.bind(),e.uniform2f(ue.uniforms.texelSize,t.texelSizeX,t.texelSizeY),e.uniform1i(ue.uniforms.uTexture,t.attach(0)),e.uniform1f(ue.uniforms.intensity,o.BLOOM_INTENSITY),e.viewport(0,0,r.width,r.height),h(r.fbo)}function cn(n,r,t){e.disable(e.BLEND),Fe.bind(),e.uniform1i(Fe.uniforms.uTexture,n.attach(0)),e.viewport(0,0,r.width,r.height),h(r.fbo),Se.bind(),e.uniform1f(Se.uniforms.weight,o.SUNRAYS_WEIGHT),e.uniform1i(Se.uniforms.uTexture,r.attach(0)),e.viewport(0,0,t.width,t.height),h(t.fbo)}function sn(n,r,t){j.bind();for(let i=0;i<t;i++)e.uniform2f(j.uniforms.texelSize,n.texelSizeX,0),e.uniform1i(j.uniforms.uTexture,n.attach(0)),h(r.fbo),e.uniform2f(j.uniforms.texelSize,0,n.texelSizeY),e.uniform1i(j.uniforms.uTexture,r.attach(0)),h(n.fbo)}function vn(n){let r=n.deltaX*o.SPLAT_FORCE,t=n.deltaY*o.SPLAT_FORCE;Le(n.texcoordX,n.texcoordY,r,t,n.color)}function Xe(n){for(let r=0;r<n;r++){let t=Ue();o.SPLAT_COLOR||(t.r*=10,t.g*=10,t.b*=10),Le(Math.random(),Math.random(),1e3*(Math.random()-.5),1e3*(Math.random()-.5),t)}}function Le(n,r,t,i,a){e.viewport(0,0,l.width,l.height),F.bind(),e.uniform1i(F.uniforms.uTarget,l.read.attach(0)),e.uniform1f(F.uniforms.aspectRatio,d.width/d.height),e.uniform2f(F.uniforms.point,n,r),e.uniform3f(F.uniforms.color,t,i,0),e.uniform1f(F.uniforms.radius,mn(o.SPLAT_RADIUS/100)),h(l.write.fbo),l.swap(),e.viewport(0,0,R.width,R.height),e.uniform1i(F.uniforms.uTarget,R.read.attach(0)),e.uniform3f(F.uniforms.color,a.r,a.g,a.b),h(R.write.fbo),R.swap()}function mn(n){let r=d.width/d.height;return r>1&&(n*=r),n}function Tn(){let n=hn(Math.random(),1,1);return n.r*=.15,n.g*=.15,n.b*=.15,n}function Ue(){let n=o.SPLAT_COLOR||Tn();return{r:n.r,g:n.g,b:n.b}}function hn(n,r,t){let i,a,f,u=Math.floor(n*6),s=n*6-u,c=t*(1-r),X=t*(1-s*r),Oe=t*(1-(1-s)*r);switch(u%6){case 0:i=t,a=Oe,f=c;break;case 1:i=X,a=t,f=c;break;case 2:i=c,a=t,f=Oe;break;case 3:i=c,a=X,f=t;break;case 4:i=Oe,a=c,f=t;break;case 5:i=t,a=c,f=X;break}return{r:i,g:a,b:f}}function dn(n){return{r:n.r/255,g:n.g/255,b:n.b/255}}function En(n,r,t){let i=t-r;return i===0?r:(n-r)%i+r}function se(n){let r=e.drawingBufferWidth/e.drawingBufferHeight;r<1&&(r=1/r);let t=Math.round(n),i=Math.round(n*r);return e.drawingBufferWidth>e.drawingBufferHeight?{width:i,height:t}:{width:t,height:i}}function gn(n,r,t){return{x:r/n.width,y:t/n.height}}function Ye(n){let r=Math.min(window.devicePixelRatio||1,o.MAX_DPR||8);return Math.floor(n*r)}return{splat:Le,stop(){Q=!0},resume(){Q&&(Q=!1,_e=Date.now(),Z())},configure(n){Object.assign(o,n)}};function Rn(n){if(n.length===0)return 0;let r=0;for(let t=0;t<n.length;t++)r=(r<<5)-r+n.charCodeAt(t),r|=0;return r}}const Sn=[{r:.02,g:.2,b:.56},{r:.06,g:.3,b:.62},{r:.12,g:.34,b:.56}],pn=[{r:.1,g:.36,b:.95},{r:.16,g:.52,b:1},{r:.3,g:.42,b:.9}],ve=A=>{const o=document.documentElement.dataset.theme==="dark"?pn:Sn,d=o[Math.floor(Math.random()*o.length)];return{r:d.r*A,g:d.g*A,b:d.b*A}},Ve=5200,Dn=1700,An=2600,We={fine:40,coarse:66},ke=15e3,_n=66,Ke=.55,Ln=14,Un=260;function yn(A){const o=window.matchMedia("(prefers-reduced-motion: reduce)");let d=()=>{};const me=()=>{const p=document.createElement("canvas");A.appendChild(p);const y=He(),v=window.matchMedia("(pointer: coarse)").matches||y!=="full",B=A.closest(".desk-page");let x=p.getBoundingClientRect();const Te=()=>{x=p.getBoundingClientRect()},k=new ResizeObserver(Te);k.observe(A);let L=null,m=null,b=null,Y=0;const T=g=>({x:(g.clientX-x.left)/Math.max(1,x.width),y:1-(g.clientY-x.top)/Math.max(1,x.height)});let H=!1;const U=()=>{Y=performance.now(),H&&(H=!1,q())},I=g=>{L=T(g),U()},E=g=>{b=T(g),m=b,U()};let D=null,J=0,ee=0;Y=performance.now();const he=v?We.coarse:We.fine,de=()=>{const g=D;if(!g)return!0;const O=performance.now();if(b){const S=Math.random()*Math.PI*2;g.splat(b.x,b.y,Math.cos(S)*320,Math.sin(S)*320,ve(.4)),b=null}if(L){if(m){let S=L.x-m.x,z=L.y-m.y;const G=x.width/Math.max(1,x.height);G<1?S*=G:z/=G,(S!==0||z!==0)&&g.splat(L.x,L.y,S*Ve,z*Ve,ve(.15))}m=L,L=null}if(O-J>Dn){J=O;const S=O*21e-5,z=.5+.38*Math.sin(S*1.3),G=.5+.34*Math.sin(S*.9+1.7),ie=S*2.4;g.splat(z,G,Math.cos(ie)*240,Math.sin(ie)*240,ve(v?.2:.34))}const C=O-Y;if(C>ke&&v)return H=!0,g.stop(),!1;const V=C>ke?_n:C>An?he:0;return V&&O-ee<V?!1:(ee=O,!0)};try{D=xn(p,{IMMEDIATE:!1,AUTO:!1,TRANSPARENT:!0,BLOOM:!1,SUNRAYS:!1,SHADING:!0,COLORFUL:!1,SIM_RESOLUTION:v?64:96,DYE_RESOLUTION:v?256:512,PRESSURE_ITERATIONS:v?8:14,DENSITY_DISSIPATION:Ke,VELOCITY_DISSIPATION:.35,CURL:v?6:14,SPLAT_RADIUS:v?.5:.36,MAX_DPR:1,FRAME:de})}catch{return k.disconnect(),p.remove(),()=>{}}const ne=()=>{const g=[[.78,.72,-260,-120],[.6,.3,180,200],[.86,.22,-140,260],[.3,.62,220,-90]];for(const[O,C,V,S]of v?g.slice(0,1).concat(g.slice(2,3)):g)D?.splat(O,C,V,S,ve(v?.28:.42))};ne();let K=0;const te=()=>{D&&(U(),D.configure({DENSITY_DISSIPATION:Ln}),window.clearTimeout(K),K=window.setTimeout(()=>{D?.configure({DENSITY_DISSIPATION:Ke}),ne()},Un))};window.addEventListener("desk-theme-change",te);function q(){!B||!D||(H||B.dataset.fitted==="true"&&B.dataset.deskClear==="false"?D.stop():D.resume())}const re=new MutationObserver(q);return B&&re.observe(B,{attributes:!0,attributeFilter:["data-fitted","data-desk-clear"]}),q(),window.addEventListener("pointermove",I,{passive:!0}),window.addEventListener("pointerdown",E,{passive:!0}),()=>{window.removeEventListener("pointermove",I),window.removeEventListener("pointerdown",E),window.removeEventListener("desk-theme-change",te),window.clearTimeout(K),k.disconnect(),re.disconnect(),D?.stop(),(p.getContext("webgl2")??p.getContext("webgl"))?.getExtension("WEBGL_lose_context")?.loseContext(),p.remove()}},P=()=>{d(),d=o.matches||He()==="tiny"?()=>{}:me(),A.dataset.shader="ready"};return P(),o.addEventListener("change",P),()=>{o.removeEventListener("change",P),d(),delete A.dataset.shader}}export{yn as mountFluidWallpaper};
