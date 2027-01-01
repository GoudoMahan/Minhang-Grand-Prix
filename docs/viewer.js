'use strict';
// Orthographic projection shared by the scene, the vector overlay and the flat fallback.
function camera(yaw, pitch, path, width, height, zoom, dx, dy) {
  const c=Math.cos(yaw), s=Math.sin(yaw), h=Math.sin(pitch), v=Math.cos(pitch);
  let left=Infinity, right=-Infinity, bottom=Infinity, top=-Infinity;
  for(const [x,y] of path){
    const u=c*x-s*y, w=h*(s*x+c*y);
    left=Math.min(left,u); right=Math.max(right,u);
    top=Math.max(top,w); bottom=Math.min(bottom,w);
  }
  const compact=height<380, mobile=width<720;
  const padX=mobile?32:Math.min(105,width*.077), padY=compact?28:mobile?68:Math.min(98,height*.15);
  const safe=mobile?28:14;
  const scale=Math.min((width-2*padX-safe)/(right-left),(height-2*padY)/(top-bottom))*zoom;
  const ox=(width-safe)/2-(left+right)*scale/2+dx;
  const oy=height/2+(bottom+top)*scale/2+dy+(compact?2:mobile?10:11);
  const m=[c*scale,-s*scale,0,ox,-s*h*scale,-c*h*scale,-v*1.22*scale,oy,s*v,c*v,-h*1.22,0];
  return {m,scale,point:([x,y,z=0])=>[x*m[0]+y*m[1]+ox,x*m[4]+y*m[5]+z*m[6]+oy]};
}

// The binary starts with two uint32 counts and then signed 16-bit x,y,z,shade or radius.
function meshes(buffer) {
  const [count,trees]=new Uint32Array(buffer,0,2);
  if(count%3||buffer.byteLength!==8+8*(count+trees)) throw Error('Invalid mesh');
  const rows=new Int16Array(buffer,8), n=7;
  const vertices=new Float32Array((6+count+trees*n*12)*4);
  let j=0;
  function put(x,y,z,t){vertices[j++]=x;vertices[j++]=y;vertices[j++]=z;vertices[j++]=t}
  for(const [x,y] of [[-1408,1216],[-1408,-1088],[1664,1216],[1664,1216],[-1408,-1088],[1664,-1088]])put(x,y,-.1,0);
  for(let i=0;i<count*4;i+=4)put(rows[i]/8,rows[i+1]/8,rows[i+2]/32,rows[i+3]/255);
  for(let i=count*4;i<rows.length;i+=4){
    const x=rows[i]/8, y=rows[i+1]/8, h=rows[i+2]/32, r=rows[i+3]/64, a=i*1.68;
    const ring=(k,b)=>[x+Math.cos(a+k*2*Math.PI/n)*r*b,y+Math.sin(a+k*2*Math.PI/n)*r*b];
    for(let k=0;k<n;k++){
      const lo=ring(k,1),lo2=ring(k+1,1),hi=ring(k,.72),hi2=ring(k+1,.72);
      const light=.53+.18*Math.cos(a+(k+.5)*2*Math.PI/n-2.4)+.09*Math.sin(a);
      const A=[x,y,.06*h,.14],B=[...lo,h*.48,light*.64],C=[...lo2,h*.48,light*.64];
      const D=[...hi,h*.84,light],E=[...hi2,h*.84,light],F=[x,y,h,light+.25];
      for(const p of [A,B,C,B,C,D,D,C,E,D,E,F])put(...p);
    }
  }
  return {vertices,count};
}
function initGL(canvas, surface, buffer){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true});
  if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<surface.width)throw Error('WebGL2 unavailable');
  const program=gl.createProgram();
  function shader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,[
    '#version 300 es',
    'layout(location=0) in vec4 pt;',
    'uniform vec4 mx, my, mz;',
    'uniform vec2 size;',
    'out vec2 uv; out float shade;',
    'void main(){',
    ' vec4 p=vec4(pt.xyz,1.);',
    ' gl_Position=vec4(dot(mx,p)*2./size.x-1.,1.-dot(my,p)*2./size.y,dot(mz,p)/3500.,1.);',
    ' uv=vec2((pt.x+1408.)/3072.,(1216.-pt.y)/2304.); shade=pt.w;',
    '}'
  ].join('\n'));
  shader(gl.FRAGMENT_SHADER,[
    '#version 300 es',
    'precision highp float;',
    'in vec2 uv; in float shade; out vec4 color;',
    'uniform sampler2D ground; uniform int kind;',
    'void main(){',
    ' vec3 col;',
    ' if(kind==0) col=texture(ground,uv).rgb;',
    ' else if(kind==1) col=vec3(shade)+vec3(-.027,.005,.023);',
    ' else col=mix(vec3(.09,.23,.23),vec3(.59,.75,.49),shade);',
    ' color=vec4(col,1.);',
    '}'
  ].join('\n'));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const {vertices,count}=meshes(buffer);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.clearColor(212/255,224/255,224/255,1);
  gl.enable(gl.DEPTH_TEST);
  const loc=k=>gl.getUniformLocation(program,k);
  const uniforms=['mx','my','mz'].map(loc), kind=loc('kind'), size=loc('size');
  const total=vertices.length/4;
  return function({m},w,h){
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(size,w,h);
    uniforms.forEach((u,i)=>gl.uniform4fv(u,m.slice(i*4,i*4+4)));
    gl.uniform1i(kind,0);gl.drawArrays(gl.TRIANGLES,0,6);
    gl.uniform1i(kind,1);gl.drawArrays(gl.TRIANGLES,6,count);
    gl.uniform1i(kind,2);gl.drawArrays(gl.TRIANGLES,6+count,total-6-count);
  };
}
function flatView(canvas, surface) {
  const ctx=canvas.getContext('2d');
  return function({m,point},w,h){
    const [x,y]=point([-1408,1216]), rx=canvas.width/w, ry=canvas.height/h;
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(m[0]*rx,m[4]*ry,-m[1]*rx,-m[5]*ry,x*rx,y*ry);
    ctx.drawImage(surface,0,0,3072,2304);
  };
}
