import assert from 'node:assert/strict'
import {sequence,judge} from '../games/flash-echo/rules.js'
const pattern=sequence(42)
assert.deepEqual(sequence(42,3),pattern.slice(0,3))
assert.equal(new Set(pattern).size,4)
assert.equal(judge([2,2,1],[2,2]),'continue')
assert.equal(judge(pattern,pattern),'clear')
assert.equal(judge([0],[1]),'miss')
assert.equal(judge([0],[0,1]),'miss')
