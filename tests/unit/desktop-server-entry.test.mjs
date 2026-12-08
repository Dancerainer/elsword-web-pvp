import test from 'node:test';
import assert from 'node:assert/strict';
import policy from '../../apps/desktop/policy.cjs';
test('manual address accepts an origin, including IPv6, or an empty default',()=>{
  assert.equal(policy.manualServerOrigin('  '),'');
  assert.equal(policy.manualServerOrigin('localhost:6123'),'http://localhost:6123');
  assert.equal(policy.manualServerOrigin('[::1]:4321'),'http://[::1]:4321');
  assert.equal(policy.manualServerOrigin('https://example.org/'),'https://example.org');
  assert.equal(policy.manualServerOrigin('example.org'),'http://example.org:4196');
  for(const input of ['file:///tmp/a','https://user@example.org','http://example.org/a','example.org?q=1','https://example.org:70000','a\\b',null])
    assert.throws(()=>policy.manualServerOrigin(input));
});
