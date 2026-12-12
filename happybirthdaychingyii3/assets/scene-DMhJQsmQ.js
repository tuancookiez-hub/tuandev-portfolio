import{$ as e,A as t,B as n,C as r,Ct as i,D as a,E as o,Et as s,Gt as c,It as l,Lt as u,O as d,Ot as f,P as p,Pt as m,Q as h,S as g,St as _,Ut as v,V as ee,Vt as y,Wt as b,Z as x,b as te,c as ne,d as re,et as S,f as ie,ft as ae,g as C,gt as w,ht as T,it as E,j as D,k as oe,kt as O,l as k,m as A,mt as j,ot as M,p as N,pt as se,qt as ce,r as le,t as ue,tt as de,u as fe,ut as pe,v as me,x as he,y as P,yt as F,zt as I}from"./BufferGeometryUtils-CwPx2Rbs.js";import{C as ge,a as _e,d as ve,h as ye,m as L,r as be,u as xe,v as Se}from"./content-1nZQGZMn.js";import{a as Ce,i as we,n as R,o as z}from"./index-6Aw5a-xc.js";import{t as Te}from"./voice-BGLwM0ad.js";import{i as Ee,n as B,r as V,t as De}from"./noise-erqunQwd.js";var H=new te(new Uint8Array([120,176,224,255]),4,1,i);H.minFilter=M,H.magFilter=M,H.needsUpdate=!0;function U(e,t=!1,n=0){return new E({color:e,gradientMap:H,vertexColors:t,side:n})}var W=U(0xffffff,!0);function G(e,t){let n=e.attributes.position,r=e.attributes.normal,i=new Float32Array(n.count*3),a=new b,o=new b;for(let e=0;e<n.count;e++){a.fromBufferAttribute(n,e),o.fromBufferAttribute(r,e);let s=t(a,o);i[e*3]=s.r,i[e*3+1]=s.g,i[e*3+2]=s.b}return e.setAttribute(`color`,new k(i,3)),e}function K(e,t,n,r){let i=new D(e,t),a=i.attributes.position,o=new b;for(let e=0;e<a.count;e++){o.fromBufferAttribute(a,e);let t=1+(B(o.x*2.3+r,o.y*2.3+o.z*1.7+r*.7)-.5)*n;a.setXYZ(e,o.x*t,o.y*t,o.z*t)}return i.computeVertexNormals(),i}function q(e){let t=new C,n=e.map(e=>{let n=e.geo.index?e.geo.toNonIndexed():e.geo.clone(),i=e.size??1,a=typeof i==`number`?new b(i,i,i):new b(...i),o=e.mat??new h().compose(new b(...e.at??[0,0,0]),new F().setFromEuler(new r(...e.rot??[0,0,0])),a);return n.applyMatrix4(o),e.color===void 0&&n.attributes.color||(t.set(e.color??0xffffff),G(n,()=>t)),Object.keys(n.attributes).filter(e=>![`position`,`normal`,`color`].includes(e)).forEach(e=>n.deleteAttribute(e)),n});return ue(n)}var Oe=new b(0,1,0);function ke(e,t,n=1){let r=t.clone().sub(e),i=r.length();return new h().compose(e.clone().add(t).multiplyScalar(.5),new F().setFromUnitVectors(Oe,r.normalize()),new b(n,i,n))}function Ae(e){let t=document.createElement(`canvas`);t.width=128,t.height=128;let n=t.getContext(`2d`),r=n.createRadialGradient(64,64,0,64,64,64);return r.addColorStop(0,`rgba(255,255,255,1)`),r.addColorStop(.25,`rgba(255,255,255,0.55)`),r.addColorStop(1,`rgba(255,255,255,0)`),n.fillStyle=r,n.fillRect(0,0,128,128),{map:new re(t),color:new C(e)}}var J={x:5.7,z:4.8},je=[{x:0,z:0,r:2.3,top:.5},{x:-8.6,z:-2.6,r:2.1,top:.34},{x:7.8,z:5.9,r:2.7,top:-.1},{x:2.6,z:-8.8,r:2.2,top:-.14},{x:-5.2,z:8.2,r:1.9,top:-.2}];function Me(e){return 12.8+2.4*Math.sin(e*2+.6)+1.6*Math.sin(e*3+2.1)+.9*Math.sin(e*5+4)}function Y(e,t){let n=Math.hypot(e,t),r=Me(Math.atan2(t,e)),i=n/r,a=i<1?-2.9*(1-i**2.4):Math.min(1.5,(n-r)*.55),o=je.reduce((n,r)=>Math.max(n,r.top-2.9*((e-r.x)**2+(t-r.z)**2)/(r.r*r.r)),-9);return Math.max(a,o)+(De(e*.33+11,t*.33+5)-.5)*.42}function X(e,t){let n=Math.hypot(e/J.x,t/J.z);return n<.66||n>1.36}var Ne=new C(0xecd9a6),Pe=new C(7847842),Fe=new C(4165527),Ie=new C(0xa5d468),Le=new C(7320922),Re=new C(0xd9b6c9);function ze(){let t=new j(66,66,160,160);t.rotateX(-Math.PI/2);let n=t.attributes.position;for(let e=0;e<n.count;e++)n.setY(e,Y(n.getX(e),n.getZ(e)));t.computeVertexNormals();let r=new C;G(t,e=>{let t=B(e.x*.9+3,e.z*.9+8);return e.y>.14?(r.copy(Ie).lerp(Le,t),B(e.x*.4+40,e.z*.4)>.68&&r.lerp(Re,.35),r.lerp(Ne,x.smoothstep(e.y,.4,.14)*.8)):e.y>-.3?r.copy(Ne).multiplyScalar(.92+t*.1):(r.copy(Ne).lerp(Pe,x.smoothstep(-e.y,.3,1.3)*(.75+t*.25)),r.lerp(Fe,x.smoothstep(-e.y,1.2,2.9)))});let i=new e(t,new de({vertexColors:!0}));return i.receiveShadow=!0,i}var Be=new b(0,1,0);function Z(e,t,n,r=15){let i=V(t),a=[];for(let t=0;a.length<e&&t<e*400;t++){let e=i()*Math.PI*2,t=Math.sqrt(i())*r,o=Math.cos(e)*t,s=Math.sin(e)*t,c=Y(o,s);n(o,s,c)&&a.push({x:o,z:s,h:c,k:i()})}return a}function Ve(t,n=W){let r=new e(t,n);return r.castShadow=!0,r.receiveShadow=!0,r}function He(){let e=V(7),t=new C(0xbdb4d2),n=new C(9341099),r=new C(6118012),i=new C(8367708),a=new C;return Ve(q([...Z(18,3,(e,t,n)=>n>-.75&&n<-.05&&X(e,t)),...Z(10,5,(e,t,n)=>n>.1&&n<.9,17),{x:1.1,z:.7,h:Y(1.1,.7),k:.9},{x:-.9,z:1,h:Y(-.9,1),k:.4},{x:-1.2,z:-.8,h:Y(-1.2,-.8),k:.2}].map((o,s)=>{let c=.32+o.k*.7;return{geo:G(K(c,1,.8,s*3.1),(e,o)=>(a.copy(n).lerp(t,B(e.x*3+s,e.z*3)),o.y>.8&&a.lerp(i,.7),o.y<-.15&&a.lerp(r,.6),a)),at:[o.x,o.h+c*.18,o.z],rot:[0,e()*6.28,0],size:[1,.6+e()*.3,1]}})))}function Ue(){let e=V(31),t=[0xf7b8c8,0xf29fb8,0xffcfdc],n=[8829024,7316822,0xa6c96a],r=new C(0xfff1e6),i=new C;return Ve(q([{x:.2,z:-.3,h:Y(.2,-.3),k:1.45,pink:!0},{x:-8.5,z:-2.7,h:Y(-8.5,-2.7),k:1.25,pink:!0},...Z(22,12,(e,t,n)=>n>.45,19).map(t=>({...t,k:.8+t.k*.7,pink:e()<.6}))].flatMap((a,o)=>{let s=a.k,c=a.pink?t:n,l=Array.from({length:4},(t,n)=>{let l=new C(c[n%c.length]),u=G(K((.62+e()*.35)*s,2,.5,o*5+n),(e,t)=>i.copy(l).lerp(r,Math.max(0,t.y)*.45)),d=e()*6.28,f=n===0?0:.55*s;return{geo:u,at:[a.x+Math.cos(d)*f,a.h+(1.55+(n===0?.45:e()*.3))*s,a.z+Math.sin(d)*f]}});return[{geo:new P(.09*s,.17*s,1.7*s,6),color:8018504,at:[a.x,a.h+.8*s,a.z],rot:[(e()-.5)*.2,0,(e()-.5)*.2]},...l]})))}function We(){let e=V(44);return Ve(q(Z(60,17,(e,t,n)=>n>-.4&&n<.08&&X(e,t)).flatMap(t=>Array.from({length:3},()=>{let n=.7+e()*.7,r=t.x+(e()-.5)*.35,i=t.z+(e()-.5)*.35,a=[(e()-.5)*.25,0,(e()-.5)*.25],o={geo:new P(.014,.022,n,4),color:e()<.5?7314254:8957274,at:[r,t.h+n/2-.05,i],rot:a};return e()<.45?[o]:[o,{geo:new ie(.035,.13,2,5),color:8015669,at:[r+a[2]*-n*.5,t.h+n-.08,i+a[0]*n*.5]}]}).flat())))}function Ge(e,t){return[...Array.from({length:7},(n,r)=>{let i=r/7*Math.PI*2,a=r%2?.75:.4,o=new b(Math.cos(i)*Math.sin(a),Math.cos(a),Math.sin(i)*Math.sin(a));return{geo:new me(.055,.2,4),color:r%2?0xff9fc0:0xffd0e0,mat:new h().compose(new b(e+o.x*.09,.03+o.y*.09,t+o.z*.09),new F().setFromUnitVectors(Be,o),new b(1,1,1))}}),{geo:new m(.045,6,5),color:0xffd766,at:[e,.07,t]}]}function Ke(){let e=V(21),t=[6270570,7979120,5216867],n=new A(1,12,.3,Math.PI*2-.6);n.rotateX(-Math.PI/2);let r=Z(12,9,(e,t,n)=>n<-.5&&n>-2.4&&X(e,t),11.5).map(r=>{let i=Array.from({length:3+Math.floor(e()*4)},()=>{let i=e()*6.28,a=e()*1.4,o=.24+e()*.3,s=Math.cos(i)*a,c=Math.sin(i)*a;if(Y(r.x+s,r.z+c)>-.25||!X(r.x+s,r.z+c))return[];let l={geo:n,color:t[Math.floor(e()*3)],at:[s,e()*.006,c],rot:[0,e()*6.28,0],size:[o,1,o]};return e()<.32?[l,...Ge(s,c)]:[l]}).flat();if(!i.length)return null;let a=Ve(q(i));return a.position.set(r.x,.022,r.z),{mesh:a,phase:r.k*6.28}}).filter(e=>e!==null),i=new d;return r.forEach(e=>i.add(e.mesh)),{group:i,update:e=>r.forEach(t=>{t.mesh.position.y=.022+Math.sin(e*.9+t.phase)*.006,t.mesh.rotation.y=Math.sin(e*.25+t.phase)*.06})}}function qe(){let t=Ae(0xffb866),n=new S({color:0xffdca6}),r=U(9068355),i=new u({map:t.map,color:t.color,blending:2,depthWrite:!1,opacity:.85}),a=new S({map:t.map,color:t.color,blending:2,depthWrite:!1,transparent:!0,opacity:.5}),o=new j(3.2,3.2);o.rotateX(-Math.PI/2);let s=new d,c=Z(8,14,(e,t,n)=>n<-.7&&X(e,t),11).map(t=>{let c=new d,u=new e(new P(.13,.16,.26,6),n);u.position.y=.17;let f=new e(new P(.2,.2,.05,8),r);f.castShadow=!0;let p=new l(i);p.scale.setScalar(1.5),p.position.y=.2,p.layers.set(1),p.renderOrder=4;let m=new e(o,a);return m.position.y=.012,m.layers.set(1),m.renderOrder=2,c.add(f,u,p,m),c.position.set(t.x,.02,t.z),s.add(c),{item:c,phase:t.k*6.28,x:t.x,z:t.z}});return{group:s,update:e=>c.forEach(t=>{t.item.position.y=.02+Math.sin(e*1.1+t.phase)*.012,t.item.position.x=t.x+Math.sin(e*.13+t.phase)*.35,t.item.position.z=t.z+Math.cos(e*.11+t.phase*2)*.35,t.item.rotation.y=e*.08+t.phase}),halo:t}}function Je(){let t=new C(0xf2853a),n=new C(0xfff0dc),r=new C(3813183),i=new C,a=V(63),o=new d,s=Array.from({length:9},(s,c)=>{let l=c*7.3,u=G(new m(.5,10,7),e=>{let a=B(e.x*4+l,e.z*4+e.y*3);return a>.62?i.copy(n):a<.2&&c%3==0?i.copy(r):i.copy(t)});u.scale(.17,.13,.44);let f=new d,p=new e(u,W);p.castShadow=!0;let h=new e(new me(.13,.24,3),U(c%2?0xfff0dc:0xf2853a));h.geometry.rotateX(-Math.PI/2),h.geometry.scale(1,.2,1),h.geometry.translate(0,0,.12);let g=new d;g.position.z=.2,g.add(h),f.add(p,g),f.scale.setScalar(.9+a()*.7),o.add(f);let _=c<4;return{koi:f,tail:g,rx:_?3.1+a()*.6:7.4+a()*1.4,rz:_?2.7+a()*.5:6.6+a()*1.2,speed:(.16+a()*.12)*(c%2?1:-1)*(_?1.6:1),phase:a()*6.28,depth:.3+a()*.35}});return{group:o,update:e=>s.forEach(t=>{let n=t.phase+e*t.speed,r=Math.cos(n)*t.rx,i=Math.sin(n)*t.rz,a=Math.sign(t.speed);t.koi.position.set(r,Math.min(-t.depth,Y(r,i)+.2),i),t.koi.rotation.y=Math.atan2(Math.sin(n)*t.rx*a,-Math.cos(n)*t.rz*a)+Math.sin(e*5+t.phase)*.12,t.tail.rotation.y=Math.sin(e*7+t.phase)*.6})}}function Ye(){let e=V(88),t=new A(.055,5);t.rotateX(-Math.PI/2);let n=new p(t,new S({color:0xffc6d8}),150);n.layers.set(1);let r=Array.from({length:150},()=>({x:(e()-.5)*28,z:(e()-.5)*28,spin:e()*6.28,size:.6+e()*.9})),i=new pe;return{mesh:n,update:(e,t)=>{r.forEach((r,a)=>{r.x+=(.1+.05*Math.sin(t*.3+r.spin))*e,r.z+=.04*Math.cos(t*.2+r.spin)*e,r.x>14&&(r.x-=28),i.position.set(r.x,.014,r.z),i.rotation.y=r.spin+t*.15,i.scale.setScalar(Y(r.x,r.z)<-.15?r.size:0),i.updateMatrix(),n.setMatrixAt(a,i.matrix)}),n.instanceMatrix.needsUpdate=!0}}}var Xe=`
attribute float aPhase;
uniform float uTime;
uniform float uScale;
uniform float uSize;
uniform float uSpeed;
uniform float uDrift;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.4 + aPhase * 40.0) * uDrift;
  p.y += sin(uTime * 0.6 + aPhase * 23.0) * uDrift * 0.5;
  p.z += cos(uTime * 0.35 + aPhase * 31.0) * uDrift;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vAlpha = smoothstep(0.45, 1.0, sin(uTime * uSpeed + aPhase * 18.85));
  gl_PointSize = uScale * uSize * (0.6 + aPhase * 0.8) * (0.4 + 0.6 * vAlpha) / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`,Ze=`
uniform vec3 uColor;
uniform float uSoft;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = length(p);
  float cross = max(
    smoothstep(0.14, 0.0, abs(p.x)) * smoothstep(1.0, 0.0, abs(p.y)),
    smoothstep(0.14, 0.0, abs(p.y)) * smoothstep(1.0, 0.0, abs(p.x))
  );
  float star = max(cross, smoothstep(0.38, 0.0, d));
  float dot = smoothstep(1.0, 0.0, d);
  float a = mix(star, dot * dot, uSoft) * vAlpha;
  gl_FragColor = vec4(uColor * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function Qe(e,t){let n=V(e.length+t.size*100),r=new fe;r.setAttribute(`position`,new o(e,3)),r.setAttribute(`aPhase`,new o(Array.from({length:e.length/3},()=>n()),1));let i=new O({vertexShader:Xe,fragmentShader:Ze,transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:{value:0},uScale:{value:600},uSize:{value:t.size},uSpeed:{value:t.speed},uDrift:{value:t.drift},uSoft:{value:t.soft},uColor:{value:new C(t.color)}}}),a=new w(r,i);return a.layers.set(1),a.renderOrder=3,a.frustumCulled=!1,{mesh:a,material:i}}function $e(){return Qe(Z(300,52,(e,t,n)=>n<-.25,14).flatMap(e=>[e.x,.03,e.z]),{size:.5,color:0xfffaf0,speed:1.6,drift:0,soft:0})}function et(){return Qe(Z(46,71,(e,t,n)=>n>-.3&&n<1.2,16).flatMap(e=>[e.x,Math.max(e.h,0)+.4+e.k*1.4,e.z]),{size:.42,color:0xffd98a,speed:.9,drift:.5,soft:1})}var Q=3.9,tt=.72,nt=[[1,.36],[.97,.12],[.74,-.13],[.38,-.24],[0,-.27]];function $(e){return tt*(1-Math.abs(e)**(e<0?2.3:3.4))**.7}function rt(e){return .24*Math.abs(e)**3}function it(){let e=[...nt.map(([e,t])=>[-e,t]),...nt.slice(0,-1).reverse()],t=Array.from({length:27},(t,n)=>{let r=-1+2*n/26;return e.flatMap(([e,t])=>[e*$(r),t+rt(r)*(t<.2?1.15:1),r*Q/2])}).flat(),n=Array.from({length:26},(t,n)=>Array.from({length:e.length-1},(t,r)=>{let i=n*e.length+r,a=i+e.length;return[i,a,i+1,i+1,a,a+1]}).flat()).flat(),r=new fe;r.setAttribute(`position`,new o(t,3)),r.setIndex(n),r.computeVertexNormals();let i=new C(0xc58a55),a=new C(9067068),s=new C;return G(r,e=>s.copy(a).lerp(i,x.smoothstep(e.y,-.25,.3)))}function at(){let e=Array.from({length:27},(e,t)=>{let n=-1+2*t/26,r=.04+rt(n)*1.15;return[-.88*$(n),r,n*Q/2,.88*$(n),r,n*Q/2]}).flat(),t=Array.from({length:26},(e,t)=>[t*2,t*2+2,t*2+1,t*2+1,t*2+2,t*2+3]).flat(),n=new fe;return n.setAttribute(`position`,new o(e,3)),n.setIndex(t),n.computeVertexNormals(),n}function ot(e){let t=new N(Array.from({length:15},(t,n)=>{let r=-1+2*n/14;return new b(e*$(r),.36+rt(r),r*Q/2)}));return new y(t,40,.04,6)}function st(){return q([{geo:new P(.028,.028,2.4,6),color:0xb98958,at:[.6,0,0],rot:[0,0,Math.PI/2]},{geo:new ne(.55,.025,.17),color:0xd6a66e,at:[1.9,0,0]},{geo:new P(.036,.036,.2,6),color:7031350,at:[-.54,0,0],rot:[0,0,Math.PI/2]}])}var ct=.4;function lt(e,t){let n=new u({alphaTest:.4,toneMapped:!1}),r=new l(n);return r.center.set(.5,0),r.scale.set(t*.5,t,1),n.map=new I().load(`/happybirthdaychingyii3/art/${e}`,e=>{r.scale.x=t*e.image.width/e.image.height}),n.map.colorSpace=s,r}function ut(t){let n=new d,r=e=>(e.castShadow=!0,e.receiveShadow=!0,e);n.add(r(new e(it(),U(0xffffff,!0,2))));let i=new b(0,1.02,-1.957),a=[{geo:at(),color:0xd9ad78},{geo:ot(-1),color:8016440},{geo:ot(1),color:8016440},...[-1,1].map(e=>({geo:new P(.03,.03,.14,6),color:4995635,at:[e*$(ct/(Q/2)),.42,ct]})),{geo:new P(.022,.028,1,6),color:7031350,mat:ke(new b(0,.25,-1.577),new b(0,1.2,-1.7970000000000002))},{geo:new P(.014,.014,1,5),color:7031350,mat:ke(new b(0,1.2,-1.7970000000000002),i.clone().setY(1.22))}];n.add(r(new e(q(a),W)));let o=Ae(0xffb866),s=new e(new P(.09,.11,.2,6),new S({color:0xffe0ad}));s.position.copy(i);let c=new l(new u({map:o.map,color:o.color,blending:2,depthWrite:!1,opacity:.6}));c.scale.setScalar(.9),c.position.copy(i),c.layers.set(1),c.renderOrder=4;let f=new T(0xffb060,2.2,5,2);f.position.copy(i),n.add(s,c,f);let p=lt(`him-row.png`,1.45);p.position.set(0,.095,.7);let m=lt(`her-fish.png`,2.1);m.position.set(0,.095,-.8),n.add(p,m);let h=st(),g=[-1,1].map(t=>{let i=new d;i.position.set(t*($(ct/(Q/2))+.01),.45,ct),i.scale.x=t;let a=new d;return a.rotation.order=`YXZ`,a.add(r(new e(h,W))),i.add(a),n.add(i),a}),_={angle:.4,stroke:0,wet:!1,speed:1},v=new b,ee=new b,y=new b,x=new b;return{group:n,update:(e,r,i)=>{_.speed+=(1-_.speed)*Math.min(1,e*.25),_.stroke+=e*2.3*_.speed;let a=Math.cos(_.stroke);_.angle+=(.42+.26*Math.max(0,a))*e*_.speed/5.2;let o=Math.cos(_.angle)*J.x,s=Math.sin(_.angle)*J.z,c=-Math.sin(_.angle)*J.x,l=Math.cos(_.angle)*J.z;n.position.set(o,.02+Math.sin(r*1.4)*.015,s),n.rotation.set(Math.sin(r*1.1)*.012-.01*a,Math.atan2(-c,-l),Math.sin(r*.9+1)*.025),g.forEach(e=>{e.rotation.y=-.24*Math.sin(_.stroke),e.rotation.z=-.15-.17*a}),p.material.rotation=.05*Math.sin(_.stroke),m.material.rotation=Math.sin(r*.8)*.02,n.updateMatrixWorld(!0),a>.1&&!_.wet&&g.forEach(e=>{e.localToWorld(ee.set(1.9,0,0)),t(ee.x,ee.z,.8)}),_.wet=a>.1,y.setFromMatrixColumn(i.matrixWorld,0),x.setFromMatrixColumn(i.matrixWorld,1),m.getWorldPosition(v).addScaledVector(y,-m.scale.x*.47).addScaledVector(x,m.scale.y*.97)},tip:v,state:_}}var dt=`
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,ft=`
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tDepth;
uniform vec2 uRes;
uniform float uTime;
uniform mat4 uProjInv;
uniform mat4 uCamWorld;
uniform vec4 uRipples[8];
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uFoam;
uniform vec3 uSky;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float caustic(vec2 uv, float time) {
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0;
  vec2 i = p;
  float c = 1.0;
  for (int n = 0; n < 4; n++) {
    float t = time * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
  }
  c = 1.17 - pow(c / 4.0, 1.4);
  return pow(abs(c), 8.0);
}

vec3 worldAt(vec2 uv) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0);
  vec4 view = uProjInv * ndc;
  return (uCamWorld * (view / view.w)).xyz;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vWorld.xz;

  vec2 wob = vec2(
    noise(p * 1.3 + vec2(uTime * 0.25, uTime * 0.18)),
    noise(p * 2.7 - vec2(uTime * 0.2, uTime * 0.31))
  ) - 0.5;

  float ring = 0.0;
  vec2 push = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (r.w <= 0.0 || age < 0.0 || age > 3.2) continue;
    vec2 d = p - r.xy;
    float dist = length(d);
    float fade = (1.0 - age / 3.2) * r.w;
    float band = smoothstep(0.07, 0.0, abs(dist - age * 0.95)) + 0.5 * smoothstep(0.05, 0.0, abs(dist - age * 0.55));
    ring += band * fade;
    push += d / (dist + 0.001) * band * fade;
  }

  vec3 under = worldAt(uv);
  float straight = vWorld.y - under.y;
  vec2 bent = uv + (wob * 0.014 + push * 0.012) * clamp(straight * 2.0, 0.0, 1.0);
  vec3 below = worldAt(bent);
  float depth = vWorld.y - below.y;
  // A bent sample that lands on something above the surface would smear it into the water.
  if (depth < 0.0) {
    bent = uv;
    below = under;
    depth = straight;
  }

  vec3 scene = texture2D(tScene, bent).rgb;
  float light = caustic(below.xz * 0.21 + wob * 0.03, uTime * 0.55);
  scene += vec3(1.0, 0.94, 0.8) * light * 1.1 * smoothstep(0.0, 0.2, depth) * exp(-depth * 0.3);

  float murk = 1.0 - exp(-depth * 0.8);
  vec3 body = mix(uShallow, uDeep, smoothstep(0.0, 2.7, depth));
  vec3 col = mix(scene * mix(vec3(1.0), uShallow * 1.3, 0.35), body, murk * 0.72);
  // The light net stays faintly readable over deep water, as in a painted lake.
  col += vec3(0.7, 1.0, 0.92) * light * 0.2 * smoothstep(0.1, 0.6, depth);

  vec3 eye = normalize(cameraPosition - vWorld);
  col = mix(col, uSky, pow(1.0 - max(eye.y, 0.0), 3.0) * 0.55);

  float grit = noise(p * 6.0 + uTime * 0.4);
  float shore = smoothstep(0.11 + grit * 0.09, 0.02, depth);
  float lap = smoothstep(0.035, 0.0, abs(depth - (0.26 + 0.06 * sin(uTime * 1.1 + grit * 6.0)))) * 0.55;
  float foam = clamp(shore + lap + ring * 0.85, 0.0, 1.0);
  col = mix(col, uFoam, foam * 0.92);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function pt(t,n){let r=Array.from({length:8},()=>new c(0,0,-99,0)),i=new O({vertexShader:dt,fragmentShader:ft,transparent:!0,uniforms:{tScene:{value:null},tDepth:{value:null},uRes:{value:new v(1,1)},uTime:{value:0},uProjInv:{value:n.projectionMatrixInverse},uCamWorld:{value:n.matrixWorld},uRipples:{value:r},uShallow:{value:new C(8380623)},uDeep:{value:new C(1933203)},uFoam:{value:new C(0xfffaf0)},uSky:{value:new C(0xffd0b0)}}}),a=new j(t,t);a.rotateX(-Math.PI/2);let o=new e(a,i);o.renderOrder=1;let s={i:0};return{mesh:o,material:i,ripple:(e,t,n=1)=>{r[s.i].set(e,t,i.uniforms.uTime.value,n),s.i=(s.i+1)%r.length}}}var mt=[{chat:`play`},{clip:0},{chat:`sleep`},{clip:1},{chat:`miss`}];function ht(e){let t=z(`div`,`catch`);if(`clip`in e){let n=be[e.clip],r=R(t,z(`video`));return Object.assign(r,{src:`/happybirthdaychingyii3/video/${n.file}#t=${n.from}`,muted:!0,playsInline:!0,autoplay:!0}),r.addEventListener(`timeupdate`,()=>{r.currentTime>n.from+n.length&&(r.currentTime=n.from)}),R(t,z(`p`,`note`,n.note)),t}return t.classList.add(`chat`),Ee(t).play(L[e.chat],.7),t}var gt=r=>{let i=r.root,s=new le({antialias:!0,powerPreference:`high-performance`});s.toneMapping=7,s.toneMappingExposure=1.05,s.shadowMap.enabled=!0,s.shadowMap.type=2,s.shadowMap.autoUpdate=!1,i.appendChild(s.domElement);let c=new f;c.background=new C(0xf2c6b6),c.fog=new a(0xf2c6b6,30,62);let l=new ae(30,1,1,90),u=new g(0xffc796,2.7),d=new b(-9,11,5);u.castShadow=!0,u.shadow.mapSize.set(1536,1536),u.shadow.bias=-.002,u.shadow.normalBias=.07,Object.assign(u.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:42}),c.add(u,u.target,new t(0xffe4d6,7176120,1.3));let p=new ce(2,2,{type:oe,depthTexture:new he(2,2)}),h=pt(66,l);h.mesh.layers.set(1),h.material.uniforms.tScene.value=p.texture,h.material.uniforms.tDepth.value=p.depthTexture;let y=Ke(),te=qe(),ne=Je(),re=Ye(),S=$e(),ie=et(),w=ut(h.ripple);c.add(ze(),h.mesh,He(),Ue(),We(),y.group,te.group,ne.group,re.mesh,S.mesh,ie.mesh,w.group);let T=new e(q([{geo:new m(.075,10,8),color:0xff4f5e,at:[0,.03,0]},{geo:new m(.06,10,8),color:0xfffaf0,at:[0,-.03,0]},{geo:new P(.008,.008,.16,4),color:3813183,at:[0,.14,0]}]),W);T.castShadow=!0;let E=new n(new fe().setAttribute(`position`,new o(new Float32Array(48),3)),new ee({color:0xfffaf0,transparent:!0,opacity:.75}));E.layers.set(1),E.frustumCulled=!1,E.renderOrder=5,c.add(T,E);let D={from:new b,to:new b,fly:1,nibble:6,bite:-9,cast:!1},O={turn:.5,zoom:.8,low:.5,focus:new b,size:new v,ratio:Math.min(window.devicePixelRatio,2)},k=()=>{let e=i.clientWidth,t=i.clientHeight;s.setPixelRatio(O.ratio),s.setSize(e,t),s.getDrawingBufferSize(O.size),p.setSize(O.size.x,O.size.y),h.material.uniforms.uRes.value.copy(O.size),l.aspect=e/t,l.updateProjectionMatrix();let n=O.size.y/(2*Math.tan(x.degToRad(l.fov/2)));S.material.uniforms.uScale.value=n,ie.material.uniforms.uScale.value=n};window.addEventListener(`resize`,k),k(),ge(xe.lagoon,{volume:.5});let A={mode:`wait`,caught:0,now:0},j=R(r.root,z(`b`,`tally`,`🎣 0 / ${mt.length}`)),M=R(r.root,z(`div`,`bite`,`!`)),N=we(r.root,`tap the water to cast · tap again the moment the float dips`);R(r.root,z(`button`,`skip`,`skip`)).addEventListener(`click`,()=>r.next());let ue={live:null},de=()=>{let e=z(`div`,`catch`);R(e,z(`h3`,``,`Friend Memories`)),R(e,z(`p`,`big`,`${_e.days.toLocaleString(`en`)} days`)),R(e,z(`p`,`note`,`since the first 👋 on ${_e.first}`)),R(e,z(`p`,`note`,`${ve.him} & ${ve.her}`)),Ce(r.root,e,`keep going`,r.next)},pe=()=>{if(A.caught++,j.textContent=`🎣 ${A.caught} / ${mt.length}`,A.caught>=mt.length)return de();A.mode=`wait`,D.cast=!1,N.set(`nice. it casts again by itself; tap when it dips`),A.caught===2&&(N.set(`${ve.him}: "${ye.why}"`),ue.live=Te(r.root,{...ye.dog,done:()=>{w.state.speed=3.4,N.set(`he rows faster. good tuna dog.`)}}))},me=()=>A.mode===`bite`&&(A.mode=`card`,M.classList.remove(`on`),Se(880,.12,`triangle`),setTimeout(()=>Se(1320,.25,`triangle`),110),h.ripple(D.to.x,D.to.z,1.4),Ce(r.root,ht(mt[A.caught]),`let it go`,pe),!0),F=e=>{e.code===`Space`&&me()};window.addEventListener(`keydown`,F);let I=new Map,L={x:0,y:0,at:0,moved:0,pinch:0},be=new _,Ee=new se(new b(0,1,0),0),B=new b,V=s.domElement,De=()=>{let[e,t]=[...I.values()];return Math.hypot(e.x-t.x,e.y-t.y)},H=(e,t)=>{D.from.copy(w.tip),D.to.set(e,0,t),D.fly=0};V.addEventListener(`pointerdown`,e=>{me()||(V.setPointerCapture(e.pointerId),I.set(e.pointerId,{x:e.clientX,y:e.clientY}),Object.assign(L,{x:e.clientX,y:e.clientY,at:performance.now(),moved:0}),I.size===2&&(L.pinch=De()))}),V.addEventListener(`pointermove`,e=>{let t=I.get(e.pointerId);if(!t)return;let n=e.clientX-t.x;if(t.x=e.clientX,t.y=e.clientY,L.moved+=Math.abs(n),I.size===1){O.turn-=n*.005;return}let r=De();O.zoom=x.clamp(O.zoom*L.pinch/r,.6,1.5),L.pinch=r}),V.addEventListener(`pointerup`,e=>{let t=I.size===1&&L.moved<8&&performance.now()-L.at<350;if(I.delete(e.pointerId),!t||A.mode!==`wait`)return;let n=V.getBoundingClientRect();if(be.setFromCamera(new v((e.clientX-n.left)/n.width*2-1,-((e.clientY-n.top)/n.height)*2+1),l),!be.ray.intersectPlane(Ee,B)||Y(B.x,B.z)>-.2)return;let r=B.clone().sub(w.group.position).setY(0);r.length()<1.2||(r.clampLength(0,5).add(w.group.position),H(r.x,r.z))}),V.addEventListener(`pointercancel`,e=>I.delete(e.pointerId)),V.addEventListener(`wheel`,e=>{e.preventDefault(),O.zoom=x.clamp(O.zoom*(1+e.deltaY*.001),.6,1.5)},{passive:!1});let U={frames:0,since:0,slow:0},G=new b,K=new b;return{update:(e,t)=>{if(h.material.uniforms.uTime.value=t,S.material.uniforms.uTime.value=t,ie.material.uniforms.uTime.value=t,w.update(e,t,l),y.update(t),te.update(t),ne.update(t),re.update(e,t),D.cast||(D.cast=!0,G.set(-2.3,0,-1.6).applyQuaternion(w.group.quaternion).add(w.group.position),H(G.x,G.z)),G.copy(D.to).sub(w.tip).setY(0),D.fly===1&&G.length()>3.6&&D.to.copy(w.tip).add(G.setLength(3.6)).setY(0),D.fly<1&&(D.fly=Math.min(1,D.fly+e/.75),T.position.lerpVectors(D.from,D.to,D.fly),T.position.y+=Math.sin(D.fly*Math.PI)*1.6,D.fly===1&&(h.ripple(D.to.x,D.to.z,1),D.nibble=t+2+Math.random()*2.5)),D.fly===1){A.mode===`wait`&&t>D.nibble&&(A.mode=`bite`,D.bite=t,M.classList.add(`on`),Se(1500,.1,`square`,.06),h.ripple(D.to.x,D.to.z,.9)),A.mode===`bite`&&t-D.bite>1.6&&(A.mode=`wait`,M.classList.remove(`on`),D.nibble=t+2+Math.random()*2.5,N.set(`it got away… wait for the next dip`));let e=+(A.mode===`bite`);T.position.set(D.to.x,.02+Math.sin(t*2.1)*.012-e*.09*Math.abs(Math.sin((t-D.bite)*14)),D.to.z),T.rotation.z=Math.sin(t*1.7)*.12}let n=E.geometry.attributes.position;for(let e=0;e<n.count;e++){let t=e/(n.count-1);K.lerpVectors(w.tip,T.position,t),K.y-=Math.sin(t*Math.PI)*(D.fly<1?.1:.35)*(1-t*.5),n.setXYZ(e,K.x,Math.max(K.y,T.position.y+.06*(1-t)),K.z)}n.needsUpdate=!0,O.focus.lerp(w.group.position,1-Math.exp(-e*2.2));let r=O.zoom*(l.aspect<1?1+(1-l.aspect)*1.25:1);if(l.position.set(O.focus.x+Math.sin(O.turn)*9.5*r,(14.5-11.5*O.low)*r,O.focus.z+Math.cos(O.turn)*9.5*r),l.lookAt(O.focus.x,.2+.5*O.low,O.focus.z),l.updateMatrixWorld(),u.target.position.copy(O.focus),u.position.copy(O.focus).add(d),s.shadowMap.needsUpdate=!0,l.layers.set(0),s.setRenderTarget(p),s.render(c,l),l.layers.enableAll(),s.setRenderTarget(null),s.render(c,l),U.frames++,t-U.since<1)return;let i=U.frames/(t-U.since);U.frames=0,U.since=t,U.slow=i<40&&!document.hidden?U.slow+1:0,U.slow<2||O.ratio<=1||(U.slow=0,O.ratio=Math.max(1,O.ratio-.25),k())},exit:()=>{window.removeEventListener(`resize`,k),window.removeEventListener(`keydown`,F),ue.live?.stop(),p.dispose(),s.dispose()}}};export{gt as lagoon};