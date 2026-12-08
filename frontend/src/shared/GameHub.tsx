import { StaticArt as S } from './ui/StaticArt'
import { Link } from 'react-router-dom'
import './game-hub.css'

export function GameHub() {
  return <main className="game-portal" translate="no">
    <header><h1><img className="dq-lettering-image" src="/assets/duck-race/lettering-v4/portal-title.svg" width="620" height="98" alt="Chọn trò chơi" draggable="false"/></h1><p><S text="Chọn một trò, rủ cả phòng cùng chơi."/></p></header>
    <div className="portal-games">
      <div className="portal-game portal-factory portal-paused" aria-disabled="true">
        <div className="portal-scene"><img className="portal-factory-art" src="/assets/landing-v2/hero-art.webp" alt="Thế giới doanh nghiệp Đi Tắt Đón Đầu" draggable="false"/><img className="portal-logo" src="/assets/landing-v2/brand-logo.webp" alt="Đi Tắt Đón Đầu" draggable="false"/></div>
        <div className="portal-description"><h2><S text="Đi Tắt Đón Đầu" bold/></h2><p><S text="Điều hành doanh nghiệp, đầu tư và vượt qua những biến cố để vươn lên dẫn đầu."/></p><span className="portal-tags"><S text="Quản lý doanh nghiệp · Chiến lược kinh tế"/></span><span className="portal-enter"><S text="Đang dừng"/></span></div>
      </div>
      <Link className="portal-game portal-duck" to="/duck-race">
        <div className="portal-scene"><img className="portal-race-art" src="/assets/duck-race/background-v3/terrain.webp" alt="Đường đua đất và cỏ Quiz Duck Race" draggable="false"/><div className="portal-ducks" aria-hidden="true">{['purple','yellow','aqua'].map((color,i)=><img key={color} style={{marginTop:`${i%2?30:0}px`}} src={`/assets/duck-race/duckee/${color}/walk_run/0.png`} alt="" draggable="false"/>)}</div></div>
        <div className="portal-description"><h2><S text="Quiz Duck Race" bold/></h2><p><S text="Tư tưởng Hồ Chí Minh về đại đoàn kết toàn dân tộc: trả lời đúng để tiến lên, cùng nhau về đích."/></p><span className="portal-tags"><S text="5 phút · 5 chặng · Đua vịt kiến thức"/></span><span className="portal-enter"><S text="Vào Quiz Duck Race"/></span></div>
      </Link>
      <Link className="portal-game portal-island" to="/dao-dung-sai">
        <div className="portal-scene"><svg viewBox="0 0 600 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hai đảo ĐÚNG và SAI trên biển xanh"><rect width="600" height="250" fill="#bfe6f2"/><path d="M0 95Q150 75 300 95T600 95V250H0Z" fill="#1f7fa6"/>{[{x:145,label:'ĐÚNG',color:'#2f9e5b'},{x:455,label:'SAI',color:'#e0574b'}].map(({x,label,color})=><g key={label}><ellipse cx={x} cy="175" rx="125" ry="34" fill="#f3d9a4"/><path d={`M${x-65} 164q10 -35 5 -65`} stroke="#7a4f2a" strokeWidth="7" fill="none"/><path d={`M${x-60} 99q-37 -28 -53 7q26 -13 53 -7q27 -34 48 -4q-24 -8 -48 4`} fill="#3f8a3c"/><path d={`M${x} 155v-70`} stroke="#5b3a1f" strokeWidth="5"/><path d={`M${x+2} 85h75l-10 17 10 17h-75Z`} fill={color}/><text x={x+37} y="108" textAnchor="middle" fontSize="17" fontWeight="900" fill="#fff" fontFamily="system-ui">{label}</text></g>)}<ellipse cx="300" cy="213" rx="45" ry="11" fill="#e8c98d"/></svg></div>
        <div className="portal-description"><h2>Đảo Đúng Sai</h2><p>Đúng thì ở lại đảo, sai thì xuống biển. Trả lời đúng hai câu liên tiếp để được vớt lên.</p><span className="portal-tags">2–50 người · 12 vòng · Sinh tồn kiến thức</span><span className="portal-enter">Vào Đảo Đúng Sai</span></div>
      </Link>
      <Link className="portal-game portal-thb" to="/that-hay-bia">
        <div className="portal-scene"><svg viewBox="0 0 600 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sân khấu màn nhung đỏ và những thẻ đáp án giấy"><rect width="600" height="250" fill="#1d1424"/><path d="M0 205Q300 180 600 205V250H0Z" fill="#8a5a2b"/><path d="M0 0H85V210Q45 170 0 220ZM600 0H515V210Q555 170 600 220Z" fill="#9b1c1c"/><path d="M0 0H600V30Q450 70 300 30Q150 70 0 30Z" fill="#9b1c1c"/><rect x="150" y="50" width="300" height="72" rx="4" fill="#8a5a2b" stroke="#c08a4f" strokeWidth="6"/><text x="300" y="96" textAnchor="middle" fill="#fbf3df" fontFamily="Georgia,serif" fontSize="30" fontWeight="bold">Thật hay Bịa?</text>{['A','B','C'].map((label,i)=><g key={label} transform={`translate(${165+i*95} 148) rotate(${(i-1)*5} 38 36)`}><rect width="80" height="70" rx="4" fill="#fbf3df"/><text x="40" y="44" textAnchor="middle" fill={i===1?'#2f8f5b':'#2a1a0e'} fontSize="28" fontFamily="system-ui" fontWeight="bold">{label}</text></g>)}</svg></div>
        <div className="portal-description"><h2>Thật hay Bịa</h2><p>Bịa đáp án thật khéo, tìm ra sự thật giữa đám tin đồn</p><span className="portal-tags">3–50 người · 6 vòng · Bịa chuyện vui</span><span className="portal-enter">Vào Thật hay Bịa</span></div>
      </Link>
      <Link className="portal-game portal-cd" to="/chiem-dat">
        <div className="portal-scene"><svg viewBox="0 0 600 250" role="img" aria-label="Bản đồ lục giác bốn làng cùng đình làng"><rect width="600" height="250" fill="#d9cfa4"/><path d="M0 210Q200 140 350 210T600 190" stroke="#9cc7d8" strokeWidth="28" fill="none"/>{Array.from({length:19},(_,i)=>{const row=i<5?0:i<12?1:2,col=i<5?i:i<12?i-5:i-12,x=140+col*48+(row===1?0:24),y=65+row*53;return <g key={i} transform={`translate(${x} ${y})`}><path d="M0-30 25-15 25 15 0 30-25 15-25-15Z" fill={['#e0a82e','#d9578a','#3f9a4f','#2f78c4'][i%4]} stroke="#727b50" strokeWidth="2"/><path d={i%4===0?'M0 12V-12M0-5-7-12M0 5 7-2':i%4===1?'M0 10Q-15 0-8-10L0 4 8-10Q15 0 0 10':i%4===2?'M-4-12V12M4-12V12M-7 0H7':'M-12-4Q-6-10 0-4T12-4M-12 6Q-6 0 0 6T12 6'} stroke="#fff" strokeWidth="2" fill="none"/></g>})}<g transform="translate(307 118)" fill="#f4ecd6" stroke="#304d32" strokeWidth="3"><path d="M0-20 24-7V20H-24V-7Z"/><path d="M-30-6Q-12-12 0-24Q12-12 30-6ZM-6 20V3H6V20"/></g></svg></div>
        <div className="portal-description"><h2>Chiếm Đất</h2><p>Trả lời để có cờ, cả làng cùng chiếm đồng bằng</p><span className="portal-tags">4–50 người · 8 vòng · Chiến thuật theo làng</span><span className="portal-enter">Vào Chiếm Đất</span></div>
      </Link>
    </div>
    <footer><S text="Game phát triển bởi fon, welcome bạn nhee."/></footer>
  </main>
}
