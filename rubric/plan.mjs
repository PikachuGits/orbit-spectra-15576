// Fixed acceptance data, independent of the game's implementation and its demo route.
// An operation with N steps advances the simulation, not the wall clock.
export const viewports = [
  { name:'desk', width:1280, height:900 },
  { name:'narrow', width:390, height:844 }
]
const press = key => ({press:key})
const click = selector => ({click:selector})
const step = (frames,...hold) => ({frames,hold})
const inspect = {}
const reset = press('r')
const start = press('Enter')
const ready = {
  phase:'ready', seed:15576, stage:1, frame:0, tick:0, x:480, y:270, hp:3, ammo:12,
  reload:0, cooldown:0, bolts:0, hostile:0, shots:0, hits:0, blocked:0, bands:[], cores:[2,2,2], reason:'', demo:false, captures:[]
}
const fresh = {...ready,phase:'playing'}
const east = {stage:1, frame:32, x:480, y:270, ammo:10, shots:2, hits:2, bands:[1], cores:[0,2,2]}
const stage2 = {...fresh, stage:2, frame:130, captures:[130], cores:[3,3,3]}
const won = {phase:'won', stage:2, tick:310, frame:440, x:480, y:438, bands:[1,3,2],
  cores:[0,0,0], shots:10, hits:9, blocked:1, ammo:2, hp:3, hostile:2, captures:[130,310], demo:false}
const defeat = {phase:'lost',stage:1, hp:0, reason:'hull',frame:535,tick:535,shots:0, hits:0, bands:[]}

// Columns: test ID, requirement, input, fields that must match exactly, optional capture label.
const desktop = [
  ['A00','R1',inspect,ready,'launch'],
  ['A01','R1',click('#start'),fresh],
  ['A02','R8',{reject:[0,-1,1.25,'NaN',3601]},fresh],
  ['A03','R3',step(1,'l'),{frame:1,shots:1,ammo:11,cooldown:12,hits:0,bolts:1}],
  ['A04','R3',step(11,'l'),{frame:12,shots:1,ammo:11,cooldown:1,hits:0}],
  ['A05','R3',step(1,'l'),{frame:13,shots:2,ammo:10,cooldown:12,hits:0,bolts:2},'salvo'],
  ['A06','R4',step(6),{frame:19,hits:0,cores:[2,2,2]}],
  ['A07','R4',step(1),{frame:20,hits:1,cores:[1,2,2],bands:[]}],
  ['A08','R5',step(12),{...east,phase:'playing'},'east'],
  ['A09','R2',click('#pause'),{...east,phase:'paused'},'pause'],
  ['A10','R2',step(60,'a','k'),{...east,phase:'paused'}],
  ['A11','R2',press('p'),{...east,phase:'playing'}],
  ['A12','R6',step(42,'s'),{stage:1,phase:'playing',y:438,bands:[1]},'too-early'],
  ['A13','R7',reset,ready],

  ['B00','R2',start,fresh],
  ['B01','R2',step(25,'w','i'),{frame:25,x:480,y:170,shots:0,ammo:12}],
  ['B02','R2',step(32,'a'),{frame:57,x:364,y:170,shots:0,ammo:12}],
  ['B03','R4',step(1,'j'),{frame:58,x:364,y:170,blocked:1,shots:1,hits:0,ammo:11,cores:[2,2,2]},'cover'],
  ['B04','R7',reset,ready],

  ['C00','R3',start,fresh],
  ['C01','R3',step(132,'k'),{frame:132,shots:11,ammo:1,reload:0}],
  ['C02','R3',step(1,'k'),{frame:133,shots:12,ammo:0,reload:60},'empty'],
  ['C03','R3',step(59,'k'),{frame:192,shots:12,ammo:0,reload:1}],
  ['C04','R3',step(1,'k'),{frame:193,shots:13,ammo:11,reload:0,cooldown:12}],
  ['C05','R3',step(1,'Shift'),{frame:194,ammo:11,reload:60}],
  ['C06','R3',step(60),{frame:254,ammo:12,shots:13,reload:0}],
  ['C07','R7',reset,ready],

  ['F00','R7',start,fresh],
  ['F01','R7',step(239),{frame:239,hp:3,hostile:0}],
  ['F02','R7',step(1),{frame:240,hp:3,hostile:1},'incoming'],
  ['F03','R7',step(1560),defeat,'loss'],
  ['F04','R7',step(30,'a','l'),defeat],
  ['F05','R7',reset,ready],
  ['F06','R8',start,fresh],
  ['F07','R8',step(1800),defeat],
  ['F08','R8',reset,ready],

  ['H00','R7',start,fresh],
  ['H01','R7',step(60,'a'),{frame:60,x:240,y:270}],
  ['H02','R7',step(17,'s'),{frame:77,x:240,y:338}],
  ['H03','R7',step(1722),{phase:'playing',frame:1799,hp:3,shots:0}],
  ['H04','R7',step(1),{phase:'lost',frame:1800,hp:3,reason:'timeout'},'timeout'],
  ['H05','R7',reset,ready]
]
const flight = [
  ['00','R1',start,fresh],
  ['01','R4',step(13,'l'),{frame:13,shots:2,hits:0}],
  ['02','R5',step(19),east],
  ['03','R4',step(13,'j'),{frame:45,shots:4,hits:2}],
  ['04','R5',step(19),{frame:64,shots:4,hits:4,cores:[0,2,0],bands:[1,3]}],
  ['05','R4',step(13,'i'),{frame:77,shots:6,hits:5,cores:[0,1,0]}],
  ['06','R5',step(11),{frame:88,stage:1,ammo:6,hits:6,cores:[0,0,0],bands:[1,3,2]},'triad'],
  ['07','R6',step(41,'s'),{frame:129,stage:1,y:434}],
  ['08','R6',step(1,'s'),stage2,'next'],
  ['09','R4',step(25,'l'),{tick:25,shots:3,hits:1,cores:[2,3,3]}],
  ['10','R5',step(19),{tick:44,cores:[0,3,3],bands:[1]}],
  ['11','R4',step(25,'j'),{tick:69,shots:6,hits:4}],
  ['12','R5',step(19),{tick:88,cores:[0,3,0],bands:[1,3]}],
  ['13','R4',step(1,'i'),{tick:89,shots:7,ammo:5,blocked:0}],
  ['14','R4',step(4),{tick:93,blocked:0,hits:6}],
  ['15','R4',step(1),{tick:94,blocked:1,hits:6,bolts:0,cores:[0,3,0]},'shield'],
  ['16','R2',step(24,'d'),{tick:118,x:576,y:270}],
  ['17','R2',step(48,'w'),{tick:166,x:576,y:78},'flank'],
  ['18','R4',step(25,'j'),{tick:191,shots:10,hits:8,ammo:2,cores:[0,1,0]}],
  ['19','R5',step(5),{tick:196,hits:9,bands:[1,3,2],cores:[0,0,0]},'clear'],
  ['20','R2',step(48,'s'),{tick:244,x:576,y:270}],
  ['21','R2',step(24,'a'),{tick:268,x:480,y:270}],
  ['22','R6',step(41,'s'),{tick:309,phase:'playing',x:480,y:434}],
  ['23','R6',step(1,'s'),won,'win'],
  ['24','R7',step(60,'i'),won]
]
const full = flight.map(([id,...rest])=>['W'+id,...rest])
const repeat = flight.map(([id,req,act,expected])=>['T'+id,'R8',act,expected])
const narrow = [
  ['M00','R1',inspect,ready,'launch'],
  ['M01','R1',click('#start'),fresh],
  ['M02','R3',step(1,'Space'),{frame:1,shots:1,ammo:11}],
  ['M03','R4',step(10),{frame:11,hits:1,cores:[2,1,2]},'north'],
  ['M04','R2',click('#pause'),{phase:'paused',frame:11}],
  ['M05','R2',step(8),{phase:'paused',frame:11}],
  ['M06','R2',click('#pause'),{phase:'playing',frame:11}],
  ['M07','R7',click('#reset'),ready],
  ['M08','R8',click('#demo'),{phase:'playing',stage:1,demo:true}],
  ['M09','R8',step(1800),{phase:'won',stage:2,bands:[1,3,2],cores:[0,0,0],hp:3,frame:434,tick:304,captures:[130,304],shots:9,hits:9,ammo:3,blocked:0,demo:true},'demo-win'],
  ['M10','R7',click('#reset'),ready],
  ['M11','R1',click('#start'),fresh],
  ['M12','R2',{touch:'KeyD',frames:5},{frame:5,x:500,y:270,shots:0}],
  ['M13','R3',{touch:'Space',frames:1},{frame:6,x:500,y:270,shots:1,ammo:11}],
  ['M14','R4',step(10),{frame:16,x:500,y:270,hits:1,cores:[2,1,2]},'touch'],
  ['M15','R7',click('#reset'),ready]
]
export const plans = {
  desk:[...desktop,...full,['T-R','R8',reset,ready],...repeat],
  narrow
}
export const pairs = [
  ['A09','A10'], ['F03','F04'], ['F03','F07'], ['W23','W24'], ['M04','M05'],
  ...flight.map(([id])=>['W'+id,'T'+id])
]

