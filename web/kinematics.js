// Positive rotation about +Y moves +Z toward +X.
function forward(q1, q2) {
  return {x: 0.4*Math.sin(q1)+0.3*Math.sin(q1+q2), y:0, z:0.1+0.4*Math.cos(q1)+0.3*Math.cos(q1+q2)};
}
if (typeof module !== 'undefined') module.exports = {forward};
