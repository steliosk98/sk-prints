// A continuous trefoil. The valleys and ridges are part of the mesh.
const TAU = Math.PI * 2;
const {sin, cos} = Math;
const cross = ([x,y,z],[i,j,k]) => [y*k-z*j,z*i-x*k,x*j-y*i];
const unit = a => a.map(x => x / Math.hypot(...a));
const center = t => [sin(t)+2*sin(t*2), cos(t)-2*cos(t*2), -1.05*sin(t*3)];
const tangent = t => unit([cos(t)+4*cos(2*t), -sin(t)+4*sin(t*2), -3.15*cos(3*t)]);
function trefoil() {
  const count=225, n=count*8, sides=72;
  const vertices=new Float32Array(n*sides*7);
  const indices=new Uint32Array(n*sides*6);
  const samples=Array.from({length:90},(_,i)=>center(i*TAU/90));
  let p=0, q=0;
  for(let i=0;i<n;i++) {
    const t=i*TAU/n, c=center(t), d=tangent(t);
    const u=unit(cross(d,[0,0,1])), v=cross(d,u);
    const phase=t*count;
    const r=.716+.038*cos(phase);
    for(let j=0;j<sides;j++) {
      const a=TAU*j/sides;
      const normal=u.map((x,k)=>x*cos(a)+v[k]*sin(a));
      const pos=normal.map((x,k)=>c[k]+r*x);
      const rib=unit(normal.map((x,k)=>x+1.32*sin(phase)*d[k]));
      // Approximate occlusion by integrating over the central curve.
      let occ=0;
      for(const s of samples) {
        const x=s[0]-pos[0],y=s[1]-pos[1],z=s[2]-pos[2];
        const diff=x*normal[0]+y*normal[1]+z*normal[2]+.32;
        if(diff>0) occ+=diff/Math.pow(x*x+y*y+z*z,1.65);
      }
      vertices.set(pos,p);vertices.set(rib,p+3);
      vertices[p+6]=Math.exp(-.18*occ)*(.89+.11*cos(phase)); p+=7;
      const k=i*sides+j, l=i*sides+(j+1)%sides;
      const b=(k+sides)%(n*sides), e=(l+sides)%(n*sides);
      indices.set([k,l,b,b,l,e],q);q+=6;
    }
  }
  return {vertices,indices};
}

function initViewer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if (!gl) return;
  const program=gl.createProgram();
  function shader(type,src){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
  }
  shader(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in float occlusion;
    uniform mat3 view;
    uniform vec3 offset;
    out vec3 n;
    out float ao;
    void main() {
      vec3 p=view*point;
      gl_Position=vec4((p.xy-offset.xy)*offset.z, -p.z*.15, 1.);
      n=view*normal;
      ao=occlusion;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    in vec3 n;
    in float ao;
    out vec4 color;
    void main() {
      vec3 N=normalize(n);
      vec3 light=normalize(vec3(-.6,.83,.48));
      float key=max(0.,dot(N,light));
      float shine=pow(max(0.,dot(N,normalize(light+vec3(0,0,1)))),17.);
      float rim=pow(max(0.,dot(N,normalize(vec3(1.,.55,.18)))),4.);
      float exposure=(.45+.23*N.y+.12*N.z+.6*key+.22*rim)*ao;
      vec3 ink=vec3(1.38,.157,.013)*exposure;
      ink+=vec3(.24,.118,.053)*(shine+.62*rim)*ao;
      ink*=mix(vec3(.78,.32,.19),vec3(1.),smoothstep(.0,.8,exposure));
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      color=vec4(pow(ink,vec3(.4545))+.042*(noise-.5),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const {vertices,indices}=trefoil();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(const [i,n,start] of [[0,3,0],[1,3,12],[2,1,24]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,start);
  }
  gl.enable(gl.DEPTH_TEST);
  const view=gl.getUniformLocation(program,'view'), offset=gl.getUniformLocation(program,'offset');
  const start=[-.38,.13,3.5];
  let [x,y,z]=start;
  function draw(){
    const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
    const m=[c*e+b*d*f,a*f,-d*e+b*c*f,-c*f+b*d*e,a*e,d*f+b*c*e,a*d,-b,a*c];
    let left=10,right=-10,low=10,high=-10;
    for(let j=0;j<90;j++){
      const [i,k,l]=center(TAU*j/90);
      const X=m[0]*i+m[3]*k+m[6]*l,Y=m[1]*i+m[4]*k+m[7]*l;
      left=Math.min(X,left);right=Math.max(X,right);low=Math.min(low,Y);high=Math.max(high,Y);
    }
    gl.uniformMatrix3fv(view,false,m);
    gl.uniform3f(offset,(left+right)/2,(low+high)/2,1.96/(Math.max(right-left,high-low)+1.62));
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
  }
  function resize(){
    canvas.width=canvas.height=Math.min(1800,Math.round(canvas.clientWidth*Math.max(2,devicePixelRatio)));
    gl.viewport(0,0,canvas.width,canvas.height);draw();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  canvas.closest('.stage').classList.add('interactive');
  let drag;
  canvas.addEventListener('pointerdown',ev=>{
    if(drag||ev.button!==0)return;
    canvas.setPointerCapture(ev.pointerId);
    drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
  });
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointermove=ev=>{
    if(drag?.id!==ev.pointerId)return;
    y+=(ev.clientX-drag.x)*.012;x+=(ev.clientY-drag.y)*.012;
    drag.x=ev.clientX;drag.y=ev.clientY;draw();
  };
  function reset(){[x,y,z]=start;draw()}
  document.querySelector('#reset').onclick=reset;
  canvas.tabIndex=0;
  canvas.onkeydown=ev=>{
    if(ev.key==='Home')reset();
    else if(ev.key==='ArrowRight')y+=.18;
    else if(ev.key==='ArrowLeft')y-=.18;
    else if(ev.key==='ArrowUp')x-=.18;
    else if(ev.key==='ArrowDown')x+=.18;
    else return;
    ev.preventDefault();draw();
  };
  canvas.onwebglcontextlost=()=>canvas.closest('.stage').classList.remove('interactive');
}
initViewer(document.querySelector('#knot'));
