// Detached fixture only. Attach to the end of a known receiver's original
// ordinary fragment path, after its alpha coverage decision. The fixture
// supplies its own exact role identity and safe opaque subset; do not use
// this to reuse an unverified tile or rewrite alpha/blend behaviour.
vec3 signedEndpointRGB(int role, int plane, bool complement) {
  int v = role >> (3 * plane);
  vec3 b = vec3(float(v & 1), float((v >> 1) & 1), float((v >> 2) & 1));
  return complement ? vec3(1.0) - b : b;
}
