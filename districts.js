// The five buildable streets share their colors with the transit platforms.
// Variation is address-based so construction, reload and previews agree.
const streets=[
 ['North Head',0x276293,0x274459,[0xf4e7c8,0xb6d8e2,0xffdfae]],
 ['Orchard Hill',0x53733d,0x85452e,[0xe4bd80,0xf5e1a9,0xdf9770]],
 ['Clock Square',0x00766e,0x27546a,[0xffdeb4,0xf6b16e,0xfdf1cf]],
 ['Brick Wharf',0xa83f32,0x313f58,[0xc97050,0xeba67a,0xe9c594]],
 ['South Gardens',0x287668,0xa54e38,[0xffe6b4,0xa6ccb3,0xf2ad91]]
]
export function district(row,col=0){
 const [name,accent,roof,colors]=streets[row]||streets[2]
 const variation=(col+row)%3
 return {name,accent,roof:variation===1?0x455169:roof,wall:colors[variation],variation}
}
