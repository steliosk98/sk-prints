const TAU = Math.PI * 2;
const {sin, cos} = Math;
const center = t => [sin(t)+2*sin(t*2), cos(t)-2*cos(t*2), -1.05*sin(t*3)];
async function initViewer(canvas) {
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
      vec3 R=reflect(vec3(0.,0.,-1.),N);
      float y=R.y+.14*R.x+.18*sin(R.x*3.+R.z*2.);
      float hemi=clamp(.49+.38*N.y+.18*N.z-.23*N.x,.05,1.);
      float fres=pow(1.-clamp(N.z,0.,1.),2.);
      vec3 ink=mix(vec3(.102,.018,.32), vec3(.58,.4,1.),hemi);
      ink*=.32+.68*smoothstep(-.21,.19,y);
      ink+=vec3(.27,.105,.68)*pow(max(0.,-R.y),4.);
      ink+=vec3(.24,.18,.46)*pow(max(0.,R.y),6.);
      float light=smoothstep(.90,.95,dot(R,normalize(vec3(-.72,.8,.42))));
      float bar=exp(-pow(abs(y-.27)*13.,2.))*smoothstep(-.35,.8,-R.x);
      float edge=smoothstep(.78,.93,dot(R,normalize(vec3(.86,.14,-.96))));
      float bounce=exp(-pow(abs(y+.58)*9.,2.))*smoothstep(-.4,.95,R.x);
      float chrome=smoothstep(.82,.92,dot(R,normalize(vec3(.57,.84,.47))));
      ink+=vec3(1.,.92,1.)*(light*1.0+bar*.6+edge*.66+chrome*.23);
      ink+=vec3(.6,.81,1.)*bounce*.9;
      ink+=vec3(.65,.39,1.)*fres*.62;
      ink*=pow(ao,1.52);
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      color=vec4(pow(ink,vec3(.55))+.038*(noise-.5),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const worker = new Worker('trefoil.js?v=6');
  const {vertices,indices} = await new Promise((resolve,reject) => {
    worker.onmessage = event => resolve(event.data);
    worker.onerror = reject;
  }).finally(() => worker.terminate());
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
    canvas.width=canvas.height=Math.min(1800,Math.round(canvas.clientWidth*Math.min(2,Math.max(1.5,devicePixelRatio))));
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
  let frame;
  canvas.onpointermove=ev=>{
    if(drag?.id!==ev.pointerId)return;
    if (!drag.moved && Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)<4) return;
    drag.moved=true;
    y+=(ev.clientX-drag.x)*.012;
    if (ev.pointerType!=='touch') x+=(ev.clientY-drag.y)*.012;
    drag.x=ev.clientX;drag.y=ev.clientY;
    if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw()});
  };
  function reset(){[x,y,z]=start;draw()}
  document.querySelector('#reset').onclick=reset;
  const steps={left:[0,-.35],right:[0,.35],up:[-.35,0],down:[.35,0]};
  document.querySelectorAll('[data-turn]').forEach(button=>{
    button.onclick=()=>{
      const [dx,dy]=steps[button.dataset.turn];
      x+=dx; y+=dy; draw();
    };
  });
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
initViewer(document.querySelector('#knot')).catch(error=>console.warn('Using static preview',error));
