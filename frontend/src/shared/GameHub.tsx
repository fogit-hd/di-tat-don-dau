import { StaticArt as S } from './ui/StaticArt'
import { Link } from 'react-router-dom'
import './game-hub.css'

export function GameHub() {
  return <main className="game-portal" translate="no">
    <header><h1><img className="dq-lettering-image" src="/assets/duck-race/lettering-v4/portal-title.svg" width="620" height="98" alt="Chọn trò chơi" draggable="false"/></h1><p><S text="Hai thế giới. Hai cách dẫn đầu."/></p></header>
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
    </div>
    <footer><S text="Game phát triển bởi fon, welcome bạn nhee."/></footer>
  </main>
}
