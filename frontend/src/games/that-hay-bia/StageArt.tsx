/** Hand-drawn village theatre; no external art or renderer. */
export function Curtains() { return <div className="thb-scenery" aria-hidden="true"><div className="thb-curtain thb-curtain-left"/><div className="thb-curtain thb-curtain-right"/><div className="thb-valance"/><div className="thb-stage-floor"/></div> }
export function StageArt() {
  return <svg viewBox="0 0 640 440" role="img" aria-label="Sân khấu kể chuyện với màn nhung đỏ, bảng gỗ và các thẻ thật hay bịa">
    <rect width="640" height="440" fill="#1d1424"/><path d="M0 360Q320 320 640 360V440H0Z" fill="#8a5a2b"/>
    {[0,550].map(x => <g key={x}><path d={`M${x} 0h90v310q-45 -25 -90 30Z`} fill="#9b1c1c"/>{[15,40,65].map(dx => <path key={dx} d={`M${x+dx} 0v300`} stroke="#5e0f12" strokeWidth="12"/>)}<path d={`M${x} 220q45 25 90 -5`} stroke="#e8b23a" strokeWidth="8" fill="none"/></g>)}
    <path d="M0 0H640V32Q580 70 530 32Q475 70 420 32Q365 70 310 32Q255 70 200 32Q145 70 90 32Q45 70 0 32Z" fill="#9b1c1c" stroke="#5e0f12" strokeWidth="5"/>
    <rect x="125" y="87" width="390" height="115" rx="5" fill="#8a5a2b" stroke="#c08a4f" strokeWidth="9"/><text x="320" y="158" textAnchor="middle" fill="#fbf3df" fontSize="37" fontFamily="'Noto Serif','Times New Roman',Cambria,serif" fontWeight="bold">Thật hay Bịa?</text>
    {['A','B','C'].map((label,i) => <g key={label} transform={`translate(${140+i*126} 245) rotate(${(i-1)*5} 54 54)`}><rect width="108" height="115" rx="4" fill="#fbf3df"/><circle cx="24" cy="24" r="17" fill="#2a1a0e"/><text x="24" y="30" textAnchor="middle" fill="#fbf3df" fontSize="18" fontWeight="bold">{label}</text><path d="M18 64h72M18 80h54" stroke="#c7b58f" strokeWidth="5"/>{i===1 && <g transform="rotate(-12 54 95)"><rect x="17" y="83" width="75" height="27" rx="2" fill="#e6f6ec" stroke="#2f8f5b" strokeWidth="3"/><text x="54" y="103" textAnchor="middle" fill="#246d45" fontSize="19" fontWeight="bold">THẬT</text></g>}</g>)}
  </svg>
}
