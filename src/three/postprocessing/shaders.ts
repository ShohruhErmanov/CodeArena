/** Passes of ScenePost. Everything works on the finished picture (display colours) and its depth. */

export const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

/** Metres in front of the camera, from the depth buffer of a perspective camera. */
const DISTANCE = /* glsl */ `
uniform highp sampler2D uDepth;
uniform vec2 uRange;
float distanceAt( vec2 uv ) {
  float d = textureLod( uDepth, uv, 0.0 ).x;
  return uRange.x * uRange.y / ( uRange.y - d * ( uRange.y - uRange.x ) );
}`;

/**
 * Ambient occlusion from depth alone (after McGuire's Scalable Ambient Obscurance): no second drawing of the city.
 * Writes how open a place is, and its distance for the blur.
 */
export const OCCLUSION = /* glsl */ `
varying vec2 vUv;
${DISTANCE}
uniform vec2 uTexel;
uniform vec2 uDepthSize;
/** Half the width and height of the view at one metre. */
uniform vec2 uSpan;
/** Metres up to which it is worked out. */
uniform float uFade;
const float RADIUS = 1.3;
// Always the middle of a depth pixel: this picture has half as many, so its own positions fall exactly between two of
// them, and rounding would pick now the one, now the other.
vec3 placeAt( vec2 uv ) {
  uv = ( floor( uv * uDepthSize ) + 0.5 ) / uDepthSize;
  float z = distanceAt( uv );
  return vec3( ( uv * 2.0 - 1.0 ) * uSpan * z, -z );
}
void main() {
  vec2 here = vUv + 0.5 / uDepthSize;
  vec3 p = placeAt( here );
  float away = -p.z;
  if ( away > uFade ) {
    gl_FragColor = vec4( 1.0, min( away / 200.0, 1.0 ), 0.0, 1.0 );
    return;
  }
  // Of the two neighbours on each side the nearer one in depth lies on the same surface.
  vec3 r = placeAt( here + vec2( uTexel.x, 0.0 ) ) - p;
  vec3 l = p - placeAt( here - vec2( uTexel.x, 0.0 ) );
  vec3 u = placeAt( here + vec2( 0.0, uTexel.y ) ) - p;
  vec3 d = p - placeAt( here - vec2( 0.0, uTexel.y ) );
  vec3 n = normalize( cross( abs( r.z ) < abs( l.z ) ? r : l, abs( u.z ) < abs( d.z ) ? u : d ) );
  float reach = min( 0.5 * RADIUS / ( uSpan.y * away ), 0.16 );
  // Interleaved gradient noise: repeats within the window of the blur, stays still on the screen.
  float turn = 6.2832 * fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) );
  float sum = 0.0;
  for ( int i = 0; i < SAMPLES; i ++ ) {
    float share = ( float( i ) + 0.5 ) / float( SAMPLES );
    float angle = share * 6.2832 * TURNS + turn;
    vec2 at = vec2( cos( angle ) * uSpan.y / uSpan.x, sin( angle ) ) * reach * share;
    vec3 v = placeAt( here + at ) - p;
    float near = max( RADIUS * RADIUS - dot( v, v ), 0.0 ) / ( RADIUS * RADIUS );
    sum += near * near * near * max( ( dot( v, n ) - 0.03 - 0.0012 * away ) / ( dot( v, v ) + 0.012 ), 0.0 );
  }
  float open = max( 0.0, 1.0 - sum * 1.9 / float( SAMPLES ) );
  gl_FragColor = vec4( mix( open, 1.0, smoothstep( uFade * 0.5, uFade, away ) ), min( away / 200.0, 1.0 ), 0.0, 1.0 );
}`;

/** Smooths the grain of the occlusion within a surface, never across an edge. */
export const OCCLUSION_BLUR = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uTexel;
void main() {
  vec2 here = texture2D( uSource, vUv ).xy;
  vec2 sum = vec2( here.x, 1.0 );
  for ( int y = -2; y < 2; y ++ ) for ( int x = -2; x < 2; x ++ ) {
    vec2 there = texture2D( uSource, vUv + ( vec2( x, y ) + 0.5 ) * uTexel ).xy;
    float same = 1.0 - smoothstep( 0.0, 0.006 + here.y * 0.08, abs( there.y - here.y ) );
    sum += vec2( there.x, 1.0 ) * same;
  }
  gl_FragColor = vec4( sum.x / sum.y, here.y, 0.0, 1.0 );
}`;

/** What shines: the picture back in linear light, without everything below the threshold. */
export const BRIGHT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uThreshold;
vec3 shine( vec2 uv ) {
  vec3 c = texture2D( uSource, uv ).rgb;
  float peak = max( c.r, max( c.g, c.b ) );
  return pow( c, vec3( 2.2 ) ) * smoothstep( uThreshold, 1.0, peak );
}
void main() {
  // Four soft samples cover the four by four pixels that become one.
  gl_FragColor = vec4( 0.25 * ( shine( vUv + uTexel * vec2( -1.0, -1.0 ) ) + shine( vUv + uTexel * vec2( 1.0, -1.0 ) )
    + shine( vUv + uTexel * vec2( -1.0, 1.0 ) ) + shine( vUv + uTexel ) ), 1.0 );
}`;

/** Dual filter: five samples on the way down, eight on the way up, wide and soft at little cost. */
export const DOWN = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uTexel;
void main() {
  vec3 sum = texture2D( uSource, vUv ).rgb * 4.0;
  sum += texture2D( uSource, vUv + uTexel ).rgb + texture2D( uSource, vUv - uTexel ).rgb;
  sum += texture2D( uSource, vUv + vec2( uTexel.x, -uTexel.y ) ).rgb + texture2D( uSource, vUv + vec2( -uTexel.x, uTexel.y ) ).rgb;
  gl_FragColor = vec4( sum / 8.0, 1.0 );
}`;

export const UP = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uTexel;
void main() {
  vec3 sum = vec3( 0.0 );
  sum += texture2D( uSource, vUv + vec2( uTexel.x * 2.0, 0.0 ) ).rgb + texture2D( uSource, vUv - vec2( uTexel.x * 2.0, 0.0 ) ).rgb;
  sum += texture2D( uSource, vUv + vec2( 0.0, uTexel.y * 2.0 ) ).rgb + texture2D( uSource, vUv - vec2( 0.0, uTexel.y * 2.0 ) ).rgb;
  sum += 2.0 * ( texture2D( uSource, vUv + uTexel ).rgb + texture2D( uSource, vUv - uTexel ).rgb );
  sum += 2.0 * ( texture2D( uSource, vUv + vec2( uTexel.x, -uTexel.y ) ).rgb + texture2D( uSource, vUv + vec2( -uTexel.x, uTexel.y ) ).rgb );
  gl_FragColor = vec4( sum / 12.0, 1.0 );
}`;

export const COMPOSE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uPicture;
uniform sampler2D uOpen;
uniform sampler2D uBloom;
uniform vec2 uTexel;
uniform float uGlow;
uniform float uSharpen;
void main() {
  vec3 color = texture2D( uPicture, vUv ).rgb;
  // Contrast-adaptive sharpening: only where the neighbours differ little, so edges get no halo.
  vec3 a = texture2D( uPicture, vUv + vec2( uTexel.x, 0.0 ) ).rgb;
  vec3 b = texture2D( uPicture, vUv - vec2( uTexel.x, 0.0 ) ).rgb;
  vec3 c = texture2D( uPicture, vUv + vec2( 0.0, uTexel.y ) ).rgb;
  vec3 d = texture2D( uPicture, vUv - vec2( 0.0, uTexel.y ) ).rgb;
  vec3 low = min( color, min( min( a, b ), min( c, d ) ) );
  vec3 high = max( color, max( max( a, b ), max( c, d ) ) );
  float busy = max( high.r - low.r, max( high.g - low.g, high.b - low.b ) );
  vec3 crisp = clamp( color + ( color - ( a + b + c + d ) * 0.25 ) * uSharpen * ( 1.0 - smoothstep( 0.1, 0.45, busy ) ), low, high );
  color = crisp;
  // Corners shade the light of the sky, hardly that of the sun: bright places keep most of theirs.
  float open = texture2D( uOpen, vUv ).x;
  float luma = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color *= mix( 1.0, open, mix( 0.85, 0.45, smoothstep( 0.35, 0.95, luma ) ) );
  vec3 glow = pow( min( texture2D( uBloom, vUv ).rgb * uGlow, vec3( 1.0 ) ), vec3( 1.0 / 2.2 ) );
  // Screen blend: light is added and nothing can burn out.
  color = 1.0 - ( 1.0 - color ) * ( 1.0 - glow );
  // Half a step of noise hides the bands of smooth skies.
  color += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( color, 1.0 );
}`;
