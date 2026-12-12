const assert=require('node:assert/strict');const {forward}=require('./kinematics');
function check(a,b,x,z){const p=forward(a,b);assert.ok(Math.abs(p.x-x)<1e-9);assert.ok(Math.abs(p.z-z)<1e-9);assert.equal(p.y,0);}
check(0,0,0,.8);check(Math.PI/2,0,.7,.1);check(0,Math.PI/2,.3,.5);check(Math.PI/2,-Math.PI/2,.4,.4);console.log('4 FK tests passed');
