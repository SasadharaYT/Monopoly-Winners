import test from 'node:test';
import assert from 'node:assert/strict';
import {standings,orderedGames,validatePlayer} from './model.js';
test('wins include previous results, rank ties together, and include zero-win players',()=>{const p=[{id:'a',name:'A',startingWins:1},{id:'b',name:'B',startingWins:2},{id:'c',name:'C',startingWins:0}];assert.deepEqual(standings(p,[{winnerId:'a'}]).map(x=>[x.wins,x.rank]),[[2,1],[2,1],[0,3]]);});
test('last three games preserve repeat winners and order games on the same day',()=>{const games=[{id:'1',winnerId:'a',playedAt:100,createdAt:1},{id:'2',winnerId:'b',playedAt:200,createdAt:2},{id:'3',winnerId:'a',playedAt:300,createdAt:3},{id:'4',winnerId:'a',playedAt:300,createdAt:4}];assert.deepEqual(orderedGames(games).slice(0,3).map(g=>g.id),['4','3','2']);assert.equal(games[0].id,'1');});
test('deleting a result recalculates the total',()=>{const p=[{id:'a',name:'A',startingWins:5}];assert.equal(standings(p,[])[0].wins,5);assert.equal(standings(p,[{winnerId:'a'}])[0].wins,6);});
test('reject invalid previous wins and unsafe photo protocols',()=>{assert.throws(()=>validatePlayer('A','',-1));assert.throws(()=>validatePlayer('A','',1.5));assert.throws(()=>validatePlayer('A','javascript:alert(1)',0));assert.throws(()=>validatePlayer(' ','',0));assert.doesNotThrow(()=>validatePlayer('A','https://example.com/photo.jpg',0));});
