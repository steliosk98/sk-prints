// A continuous trefoil. The valleys and ridges are part of the mesh.
const TAU = Math.PI * 2;
const {sin, cos} = Math;
const cross = ([x,y,z],[i,j,k]) => [y*k-z*j,z*i-x*k,x*j-y*i];
const unit = a => a.map(x => x / Math.hypot(...a));
const center = t => [sin(t)+2*sin(t*2), cos(t)-2*cos(t*2), -1.05*sin(t*3)];
const tangent = t => unit([cos(t)+4*cos(2*t), -sin(t)+4*sin(t*2), -3.15*cos(3*t)]);
function trefoil() {
  const count=58, n=count*20, sides=120;
  const vertices=new Float32Array(n*sides*7);
  const indices=new Uint32Array(n*sides*6);
  const samples=Array.from({length:90},(_,i)=>center(i*TAU/90));
  let p=0, q=0;
  for(let i=0;i<n;i++) {
    const t=i*TAU/n, c=center(t), d=tangent(t);
    const u=unit(cross(d,[0,0,1])), v=cross(d,u);
    const phase=t*count;
    const r=.763+.020*cos(phase);
    for(let j=0;j<sides;j++) {
      const a=TAU*j/sides;
      const normal=u.map((x,k)=>x*cos(a)+v[k]*sin(a));
      const pos=normal.map((x,k)=>c[k]+r*x);
      const rib=unit(normal.map((x,k)=>x+.228*sin(phase)*d[k]));
      // Approximate occlusion by integrating over the central curve.
      let occ=0;
      for(const s of samples) {
        const x=s[0]-pos[0],y=s[1]-pos[1],z=s[2]-pos[2];
        const diff=x*normal[0]+y*normal[1]+z*normal[2]+.32;
        if(diff>0) occ+=diff/Math.pow(x*x+y*y+z*z,1.65);
      }
      vertices.set(pos,p);vertices.set(rib,p+3);
      vertices[p+6]=Math.exp(-.18*occ)*(.972+.028*cos(phase)); p+=7;
      const k=i*sides+j, l=i*sides+(j+1)%sides;
      const b=(k+sides)%(n*sides), e=(l+sides)%(n*sides);
      indices.set([k,l,b,b,l,e],q);q+=6;
    }
  }
  return {vertices,indices};
}

// Transfer mesh buffers once. The UI can render and scroll while they are built.
const mesh = trefoil();
postMessage(mesh, [mesh.vertices.buffer, mesh.indices.buffer]);
