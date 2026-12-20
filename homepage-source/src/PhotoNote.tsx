// Use the photo's crop as the coordinate system so the arrow follows its subject.
const notes = {
  arrival: [5,34,'M89 43 Q94 79 184 103 M175 92 L186 104 L171 108'],
  porch: [224,39,'M246 48 Q248 80 174 88 M183 77 L172 88 L187 93'],
  lamp: [227,34,'M276 43 Q265 99 147 82 M158 76 L145 82 L155 93'],
  solar: [15,162,'M94 132 Q76 91 141 66 M127 63 L143 65 L136 78'],
  mower: [18,24,'M50 31 Q52 50 79 54 M70 46 L80 54 L69 59'],
  camera: [72,24,'M105 32 Q108 57 66 68 M71 60 L65 69 L76 72']
} as const;

export function PhotoNote({at,text}:{at:keyof typeof notes;text:string}){
  const [x,y,stroke]=notes[at];
  const small=at==='mower'||at==='camera';
  return <svg className={'photo-note note-'+at} aria-hidden="true"
    viewBox={small?'0 0 170 138':at==='arrival'?'0 0 195 115':'0 0 350 200'}>
    <text x={x} y={y} transform={'rotate(-5 '+x+' '+y+')'}>{text}</text>
    <path d={stroke} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}
