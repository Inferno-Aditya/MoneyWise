// The scene uses a transparent canvas over the mint landscape. These shaders output
// premultiplied display colours, including the intermediate refraction pass.
export const glassVertex = `
varying vec3 n, p;
void main(){
  n=normalMatrix * normal;
  p=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

export const glassFragment = `
varying vec3 n, p;
uniform sampler2D interior;
uniform vec2 resolution;
uniform float glint;
uniform float night;

float strip(float x,float centre,float width,float blur){
  return 1.-smoothstep(width,width+blur,abs(x-centre));
}

void main(){
  vec3 N=normalize(n);
  vec3 V=vec3(0.,0.,1.);
  float facing=abs(N.z);
  float edge=pow(1.-facing,2.);
  float x=p.x;
  float h=p.y;
  vec3 R=reflect(-V,N);
  float side=1.-smoothstep(.2,.78,abs(N.y));
  float rim=smoothstep(2.08,2.24,h);
  float base=1.-smoothstep(.06,.23,h);
  float angle=atan(R.x,R.z)+.042*max(0.,1.-abs(glint));
  // Long studio softboxes, offset dark flags, and overhead strip lights.
  float key=strip(angle,-1.52,.078,.045)*strip(h,1.26,.53,.49)
      +.41*strip(angle,-1.86,.023,.018)*strip(h,1.33,.38,.52);
  float fill=.65*strip(angle,1.94,.045,.05)*strip(h,1.22,.42,.5)
      +.21*strip(angle,1.37,.18,.35);
  float sheen=(key+fill)*side+.16*strip(angle,-1.46,.32,.32)*side;
  float overhead=strip(R.y,.77,.09,.15)*(.45+.5*strip(x,-.32,.22,.42));
  float highlight=clamp(sheen+overhead+.82*edge+.58*strip(R.y,-.89,.035,.08),0.,1.);
  float flags=side*(strip(angle,2.47,.044,.11)+.72*strip(angle,-2.28,.07,.14));
  float thickness=clamp(.06 + .74*edge +.56*flags +.14*rim +.19*base +.27*abs(N.y),0.,.94);
  vec3 tint=mix(vec3(.77,1.,.96),vec3(.075,.34,.30),clamp(edge*2.+.78*flags+base*.44+rim*.33,0.,1.));
  // Cooler rim lighting keeps the glass visible against the moonlit valley.
  tint=mix(tint,mix(vec3(.20,.39,.44),vec3(.53,.88,.88),edge),night);
  vec3 reflectionLight=mix(vec3(1.),vec3(.72,.95,1.),night);
  vec4 light=vec4(tint*thickness,thickness);
  #ifdef REAR
    light=mix(light,vec4(reflectionLight,1.),highlight*(.7-.23*night));
    gl_FragColor=light*.83;
  #else
    // A ray through the air/glass boundary bends the interior image more at grazing angles.
    vec2 uv=gl_FragCoord.xy/resolution;
    vec3 ray=refract(-V,N,1./1.49);
    vec2 bend=ray.xy*(.027+.082*edge+.019*base+.023*rim)*vec2(resolution.y/resolution.x,1.);
    vec4 inside=texture2D(interior,uv+bend);
    float reflection=clamp(highlight*.95+.08*rim,0.,1.);
    vec4 glass=light+inside*(1.-light.a);
    glass=mix(glass,vec4(reflectionLight,1.),reflection*(1.-.19*night));
    float wave=strip(x-.28*h,glint,.035,.28);
    gl_FragColor=mix(glass,vec4(1.,.91,.41,1.),.72*wave);
  #endif
}`

export const coinVertex = `
varying vec3 localPoint, normalV, worldPoint;
varying float variation;
void main(){
  localPoint=position;
  mat4 m=modelMatrix*instanceMatrix;
  normalV=mat3(m)*normal;
  worldPoint=(m*vec4(position,1.)).xyz;
  variation=fract(float(gl_InstanceID)*.61803);
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
}`

export const coinFragment = `
varying vec3 localPoint, normalV, worldPoint;
varying float variation;
uniform float fillHeight;

// Signed distance to the strokes of the embossed rupee.
float lineDist(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
float stamp(vec2 p){
  float bars=min(lineDist(p,vec2(-.35,.5),vec2(.36,.5)),
                 lineDist(p,vec2(-.35,.25),vec2(.36,.25)));
  float arc=abs(length(vec2(max(0.,p.x+.14),p.y-.22))-.28);
  float tail=lineDist(p,vec2(-.31,-.06),vec2(.22,-.56));
  return min(min(bars,arc),tail);
}

void main(){
  vec3 N=normalize(normalV);
  vec3 V=normalize(cameraPosition-worldPoint);
  vec2 uv=localPoint.xz/.225;
  float r=length(uv);
  vec3 R=reflect(-V,N);
  float spec=pow(max(0.,dot(R,normalize(vec3(-.55,.6,.64)))),8.);
  float band=smoothstep(.72,1.,sin(R.y*9.+R.x*4.));
  float lit=.58+.36*N.y-.13*N.x+.1*variation+.15*band+.2*R.z;
  float depth=max(0.,fillHeight-worldPoint.y);
  float exposure=smoothstep(.52,.9,length(worldPoint.xz));
  float ao=mix(1.,.43+.29*exposure,smoothstep(0.,.44,depth));
  float bright=spec*.84+pow(max(0.,R.y),6.)*.32;
  if(r<.966){
    vec2 f=vec2(uv.x*sign(localPoint.y),-uv.y);
    float border=abs(r-.78);
    float motif=min(stamp(f),border+.035);
    float aa=clamp(fwidth(motif),.004,.046);
    float relief=1.-smoothstep(.071-aa,.071+aa,motif);
    lit-=.48*relief;
    bright+=.55*max(0.,smoothstep(.07,.095,motif)-smoothstep(.095,.13,motif));
    lit+=.14*smoothstep(.85,.93,r);
  } else {
    // Milled edges break up the specular reflection.
    float ridge=cos(atan(uv.y,uv.x)*54.);
    lit+=.12*ridge-.07;
    bright+=.3*max(0.,ridge)*band;
  }
  vec3 gold=mix(vec3(.38,.137,.008),vec3(1.,.684,.048),clamp(lit*ao,0.,1.));
  gold+=vec3(.19,.235,.22)*smoothstep(.65,1.08,lit*ao);
  gold=mix(gold,vec3(1.,.976,.74),clamp(bright*ao,0.,1.));
  gl_FragColor=vec4(gold,1.);
}`

// Only the lowest nine coins touch the flat base.
export const baseFragment = `
varying vec2 point;
uniform vec2 contacts[9];
uniform float count;
void main() {
  float radius=length(point);
  if(radius>.955)discard;
  float shade=.09*smoothstep(.6,.95,radius);
  for(int i=0;i<9;i++){
    float d=distance(point,contacts[i]);
    shade+=clamp(count-float(i),0.,1.)*(1.-smoothstep(.16,.305,d))*.48;
  }
  gl_FragColor=vec4(.22,.14,.025,min(shade,.58));
}`
