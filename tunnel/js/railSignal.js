// 사다리에서 건진 비상등을 지상에서 그대로 쓴다. 손잡이 고리의 중심이 파란 수위선이다.
export function railSignal(T,own,glowTex){
  const root=new T.Group();
  root.name='파란 비상등';
  const geo=new T.CylinderGeometry(1,1,1,16);
  const dark=new T.MeshStandardMaterial({color:0x1c2e46,roughness:.58});
  const blue=new T.MeshBasicMaterial({color:0x249fff});
  const bulb=new T.MeshBasicMaterial({color:0x8ac3dc,toneMapped:false});
  for(const resource of [geo,dark,blue,bulb])own(resource);
  const ring=(mat,r,h,y)=>{
    const tube=new T.Mesh(geo,mat);tube.scale.set(r,h,r);tube.position.y=y;root.add(tube);return tube;
  };
  ring(dark,.018,.155,-.012);
  ring(blue,.034,.022,-.082);
  ring(blue,.041,.026,.061);
  ring(dark,.036,.015,.078);
  const glass=ring(bulb,.032,.087,.126);glass.name='비상등 불빛';
  ring(blue,.036,.014,.174);
  let glow;
  if(glowTex){
    const mat=new T.SpriteMaterial({map:glowTex,color:0x99ecff,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
    own(mat);glow=new T.Sprite(mat);glow.position.set(0,.132,.044);glow.scale.setScalar(.52);root.add(glow);
  }
  function light(v){
    bulb.color.setHex(v?0xe0ffff:0x5790af);
    if(glow)glow.material.opacity=v;
  }
  light(0);
  return {root,light};
}
