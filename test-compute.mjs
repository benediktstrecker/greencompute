import assert from 'node:assert/strict'
import {baseline,evaluate,normalize,liveCoverage} from './src/computeModel.ts'
const job={...baseline,hours:2,deadline:3}
const slots=[true,true,true,true,false,true,true,true,true,true,false,false]
assert.equal(evaluate(job,slots,[0]).median,2.5)
assert.equal(evaluate({...job,pause:false},slots,[0]).count,0)
assert.equal(evaluate({...job,deadline:1},slots,[0]).count,0)
assert.equal(evaluate({...job,restart:30},slots,[0]).count,0)
assert.equal(evaluate({...job,group:2},slots,[0]).ref,6.3)
assert.equal(evaluate(baseline,Array(192).fill(true),[0,96]).count,1)
assert.equal(evaluate(baseline,Array(192).fill(true),[0]).flex.toFixed(2),'5.06')
console.log('Rechenmodell OK')
assert.equal(normalize({...baseline,pause:false,wait:0},['wait']).discount,0)
assert.equal(normalize({...baseline,pause:false,wait:40},['wait']).discount,15)
assert.equal(normalize({...baseline,pause:true},[]).discount,20)
assert.equal(normalize({...baseline,job:2,from:9,to:17},[]).hours,8)
const daily=Array(96).fill(false)
daily.fill(true,32,72)
assert.equal(liveCoverage(daily,[0],8,18).count,1)
assert.equal(liveCoverage(daily,[0],8,19).count,0)
const skips=evaluate({...baseline,hours:.5,deadline:2},[true,false,true,false,true,false,true,true],[0])
assert.deepEqual(skips.sample,[1,0,0,0,0,0,2,1])
assert.equal(skips.stops,1)
const tail=evaluate({...baseline,hours:1,deadline:1,restart:30},[true,false,true,true],[0])
assert.deepEqual(tail.sample,[1,0,0,0])
const gap=evaluate({...baseline,hours:.5,deadline:2,restart:30},[true,false,true,true,false,true,true,true],[0])
assert.deepEqual(gap.sample,[1,0,0,0,0,2,2,1])

