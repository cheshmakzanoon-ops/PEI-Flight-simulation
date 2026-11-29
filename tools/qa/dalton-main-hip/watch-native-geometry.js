// QA observer only. The exact stored app never imports this file.
(pins)=>{
 const api=WebGL2RenderingContext.prototype;
 const original=api.drawArrays;
 const known=new WeakMap(),results={stock:{draws:0},alt:{draws:0}};
 Object.defineProperty(window,'__daltonNativeWitness',{value:results});
 api.drawArrays=function(mode,first,count){
  const kind=count===24762?'stock':count===24918?'alt':'';
  if(kind&&this.canvas?.id==='world'&&this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)===null&&mode===this.TRIANGLES&&first===0){
   const gl=this,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
   const p=gl.getParameter(gl.CURRENT_PROGRAM);
   if(vao&&p){
    let states=known.get(vao);
    if(!states){states=new Map();known.set(vao,states);}
    let state=states.get(kind);
    if(!state){
     state={status:'pending',draws:0};states.set(kind,state);
     const prior=gl.getParameter(gl.COPY_READ_BUFFER_BINDING),bytes=[],distinct=new Set();
     try{
      for(const [key,wanted] of Object.entries(pins[kind])){
       const slot=gl.getAttribLocation(p,key);
       if(slot<0||!gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_ENABLED))throw new Error('absent lane');
       const buffer=gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
       const size=gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_SIZE);
       const type=gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_TYPE);
       const stride=gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_STRIDE);
       const bpe=key==='facadeStyle'?1:4,want=key==='facadeStyle'||key==='topFlag'?1:key==='uv'?2:3;
       if(!buffer||distinct.has(buffer)||size!==want||stride!==want*bpe||
         type!==(bpe===1?gl.UNSIGNED_BYTE:gl.FLOAT)||gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)||
         gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_INTEGER)||gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)||
         gl.getVertexAttribOffset(slot,gl.VERTEX_ATTRIB_ARRAY_POINTER))throw new Error('wrong layout');
       distinct.add(buffer);
       gl.bindBuffer(gl.COPY_READ_BUFFER,buffer);
       if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==count*stride)throw new Error('wrong size');
       const owned=new Uint8Array(count*stride);
       gl.getBufferSubData(gl.COPY_READ_BUFFER,0,owned);
       bytes.push([key,owned,wanted,{size,type,stride}]);
      }
     }catch(e){state.status='other';bytes.length=0;}
     finally{gl.bindBuffer(gl.COPY_READ_BUFFER,prior);}
     if(bytes.length===6)void Promise.all(bytes.map(async ([k,v,x,l])=>[k,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),z=>z.toString(16).padStart(2,'0')).join(''),x,l]))
      .then(values=>{
       if(!values.every(a=>a[1]===a[2])){state.status='other';return;}
       state.status='signed';const lane=results[kind];
       lane.draws+=state.draws;
       lane.attributes=Object.fromEntries(values.map(([k,a,_,l])=>[k,{sha256:a,...l}]));
       lane.vertices=count;
      }).catch(()=>{state.status='other';});
    }
    state.draws++;
    if(state.status==='signed')results[kind].draws++;
   }
  }
  return original.call(this,mode,first,count);
 };
}
