precision highp float;

uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .11369, .13787));
    q += dot(q, q.yzx + 19.19);
    return fract((q.x + q.y) * q.z);
}

float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mix(hash(i), hash(i + vec2(1, 0)), f.x);
    float b = mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x);
    return mix(a, b, f.y);
}

float fbm(vec2 p) {
    return .66 * noise2(p) + .24 * noise2(p * 2.13 + 8.1) + .10 * noise2(p * 4.7 - 3.2);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord, in vec2 resolution) {
    vec2 uv = fragCoord / resolution.xy;
    float aspect = resolution.x / resolution.y;
    vec2 noiseUv = vec2(uv.x * aspect, uv.y);
    float t = uTime;

    float y = uv.y;
    vec2 p = noiseUv * vec2(4.4, 6.0) - vec2(0.0, t * .085);
    vec2 warp = vec2(
        fbm(p * .64 + vec2(2.3, t * .045)),
        fbm(p * .71 + vec2(8.7, -t * .032))
    ) - .5;
    float cloud = fbm(p + warp * 2.6);
    float rough = fbm(noiseUv * vec2(24.0, 35.0) - vec2(0.0, t * .14) + warp * .8);
    float pigment = cloud * .90 + rough * .10;

    vec3 deep = vec3(.023, .255, .352);
    vec3 teal = vec3(.030, .409, .493);
    vec3 cyan = vec3(.088, .565, .62);
    vec3 col = mix(deep, teal, 1.0 - smoothstep(.82, .995, y));
    float pigmentMask = mix(1.0, .5, smoothstep(.45, .92, y));
    col = mix(col, cyan, smoothstep(.47, .56, pigment) * .22 * pigmentMask);
    col = mix(col, deep, smoothstep(.58, .67, pigment) * .28 * pigmentMask);

    vec2 up = noiseUv * vec2(2.0, 3.1) + vec2(.13 * sin(t * .065), -t * .035);
    float upper = .84 * noise2(up + warp * .38) + .16 * noise2(up * 2.0 + 3.7);
    float ink = smoothstep(.34, .74, upper) * smoothstep(.35, .74, y);
    col = mix(col, vec3(.065, .48, .59), ink * 0.70 * .58);

    float rise = 1.0 - smoothstep(.18, .94, y + (pigment - .49) * .68);
    float mottled = smoothstep(.38, .59, fbm(p * .92 + warp + vec2(9.0, 3.0)));
    vec3 lime = mix(vec3(.32, .72, .38), vec3(.75, .83, .42), mottled);
    col = mix(col, lime, rise * (.56 + .18 * mottled));
    float base = exp(-pow(y / .24, 1.85));
    col = mix(col, vec3(.84, .90, .68), base * .81);

    float wall = pow(abs(uv.x - .50) * 2.0, 4.0);
    col *= 1.0 - .12 * wall;

    vec2 lightPos = vec2(.70 + .075 * sin(t * .11), .28 + .035 * cos(t * .16));
    vec2 ray = (noiseUv - vec2(lightPos.x * aspect, lightPos.y)) * vec2(1.50, 1.80);
    float glow = exp(-dot(ray, ray) * 3.2);
    float scatter = exp(-dot(ray, ray) * .98);
    float pulse = .94 + .06 * sin(t * .25);
    col = mix(col, vec3(.19, .65, .64), scatter * 0.85 * .23);
    col = mix(col, vec3(.67, .91, .70), glow * 0.85 * .37 * pulse);

    float edge = (noise2(vec2(y * 24.0 - t * .18, 8.2)) - .5) * .012
               + (noise2(vec2(y * 90.0 - t * .34, 4.3)) - .5) * .004;
    float x = uv.x + edge;
    float strip = smoothstep(.674, .68, x) * (1.0 - smoothstep(.709, .715, x));
    vec3 reflected = mix(vec3(.48, .84, .94), vec3(.96, 1.0, .93), 1.0 - smoothstep(.05, .72, y));
    col = mix(col, reflected, strip * .16);

    col = clamp(col, 0.0, 1.0);
    fragColor = vec4(col, 1.0);
}

void main() {
    vec2 shaderUv = vUv;
    vec4 color;
    mainImage(color, shaderUv * uResolution, uResolution);
    gl_FragColor = color;
}
