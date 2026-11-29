 if(cyyg10BlockGain>1.5){
  bool one=metric.x>=222.&&metric.x<=264.&&((metric.y>=-14.4659375000&&metric.y<=-9.1084375000)||(metric.y>=9.4656250000&&metric.y<=14.8231250000));
  bool two=metric.x>=296.&&metric.x<=347.&&((metric.y>=-20.&&metric.y<=-8.5)||(metric.y>=6.75&&metric.y<=18.25));
  return one||two?(cyyg10BlockGain<2.5?vec3(1.,0.,1.):vec3(0.,1.,0.)):paint;
 }
