(()=>{
 const g=WebGL2RenderingContext.prototype,da=g.drawArrays,clear=g.clear,read=g.readPixels;
 const expected='ff57e31b415c70459afa686b8fa6c0f9e9fccd64ac9369801fd0578d0ea0ee69';
 const main=c=>c.canvas?.id==='world'&&c.getParameter(c.DRAW_FRAMEBUFFER_BINDING)===null;
 const bytes=new WeakMap(),pending=[],frames=[],events=[];
 let arm=false,rows=[],bad;
 const h=a=>crypto.subtle.digest('SHA-256',a).then(b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''));
 document.addEventListener('keydown',e=>{if(e.code==='KeyV')events.push(['KeyV',e.isTrusted,e.repeat]);},true);
 document.addEventListener('click',e=>{if(e.target?.closest?.('#dispatch #start'))events.push(['start',e.isTrusted,false]);},true);
 g.clear=function(m){if(arm&&main(this)&&(m&this.COLOR_BUFFER_BIT))rows=[];return Reflect.apply(clear,this,arguments);};
 g.drawArrays=function(m,o,n){
  const result=Reflect.apply(da,this,arguments);
  if(!arm||bad||!main(this)||m!==4||o!==0||n!==31812)return result;
  try{
   const p=this.getParameter(this.CURRENT_PROGRAM),position=this.getAttribLocation(p,'position');
   if(position<0||this.getAttribLocation(p,'topFlag')<0||this.getAttribLocation(p,'facadeStyle')<0||
     this.getVertexAttrib(position,this.VERTEX_ATTRIB_ARRAY_TYPE)!==this.FLOAT||
     this.getVertexAttrib(position,this.VERTEX_ATTRIB_ARRAY_SIZE)!==3||!this.getVertexAttrib(position,this.VERTEX_ATTRIB_ARRAY_ENABLED))return result;
   const b=this.getVertexAttrib(position,this.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
   if(!b)return result;
   let sha=bytes.get(b);
   if(!sha){
    const save=this.getParameter(this.COPY_READ_BUFFER_BINDING);let sample;
    try{
     this.bindBuffer(this.COPY_READ_BUFFER,b);
     if(this.getBufferParameter(this.COPY_READ_BUFFER,this.BUFFER_SIZE)!==n*12)return result;
     sample=new Uint8Array(n*12);this.getBufferSubData(this.COPY_READ_BUFFER,0,sample);
    }finally{this.bindBuffer(this.COPY_READ_BUFFER,save);}
    sha=h(sample);bytes.set(b,sha);
   }
   const u=k=>{const x=this.getUniformLocation(p,k);return x?Array.from(this.getUniform(p,x)):null;};
   const item={n,model:u('modelMatrix'),projection:u('projectionMatrix'),inverse:u('viewMatrix'),pixelCount:[this.drawingBufferWidth,this.drawingBufferHeight],sha:null,exact:false};
   rows.push(item);pending.push(sha.then(x=>{item.sha=x;item.exact=(x===expected);}));
  }catch(e){bad=String(e);}
  return result;
 };
 g.readPixels=function(x,y,w,h){
  const r=Reflect.apply(read,this,arguments);
  if(arm&&main(this)&&x===0&&y===0&&w===this.drawingBufferWidth&&h===this.drawingBufferHeight)frames.push(rows.slice());
  return r;
 };
 Object.defineProperty(window,'readCornwallNative',{value:Object.freeze({
  arm:()=>{if(arm)return false;arm=true;return true;},
  status:async()=>{await Promise.all(pending);return{bad,frames,events};}})});
})();
