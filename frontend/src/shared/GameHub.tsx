import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { PartyCards } from './landing/PartyCards'
import { GAMES } from './rooms/games'
import { CreateDialog, JoinDialog } from './landing/RoomDialogs.tsx'
import './landing/fonts.css'
import './landing/landing.css'

const A = '/assets/landing-v3'
const DUCK = (color: string, frame: number) => `/assets/duck-race/duckee/${color}/walk_run/${frame}.png`

/** Project wordmark: "Neoforce" set in the display face, "Lab" inside a rounded box. Reads as one word, NeoforceLab. */
function Wordmark() {
  return <span className="lp-wm">Neoforce<span className="lp-wm-lab">Lab</span></span>
}

const FAQ: [string, string][] = [
  ['Có phải cài app không?', 'Không. Mở trình duyệt trên điện thoại là chơi được.'],
  ['Một phòng được bao nhiêu người?', 'Tối đa 50 người, tùy trò chơi.'],
  ['Người chơi có cần tài khoản không?', 'Không, chỉ cần nhập tên. Người host thì đăng nhập bằng Google.'],
  ['Một ván Duck Race bao lâu?', '5 phút, thời gian trả lời theo từng câu hỏi trong bộ câu của host.'],
  ['Chơi trên lớp cần những gì?', 'Một máy tính nối máy chiếu để mở phòng, và điện thoại có mạng cho người chơi.'],
]

const DUCKS = [['yellow', 1, '4%'], ['aqua', 2, '33%'], ['red', 0, '62%']] as const

const UPDATES: [string, string, string][] = [
  ['2026-12-04', '04/12/2026', 'Duck Race có nhạc nền trên màn chiếu và rương kho báu.'],
  ['2026-12-02', '02/12/2026', 'Chuyển máy chủ về Việt Nam cho đỡ trễ.'],
  ['2026-12-01', '01/12/2026', 'Làm lại màn chiếu của Duck Race, đủ mượt cho Tối đa 50 người, tùy trò chơi. Tạm dừng Đi Tắt Đón Đầu.'],
  ['2026-11-06', '06/11/2026', 'Bắt đầu làm Quiz Duck Race.'],
  ['2026-10-23', '23/10/2026', 'Bản đầu tiên của Đi Tắt Đón Đầu.'],
]

export function GameHub() {
  const joinDialog = useRef<HTMLDialogElement>(null)
  const createDialog = useRef<HTMLDialogElement>(null)
  const openJoin = () => joinDialog.current?.showModal()
  const openCreate = () => createDialog.current?.showModal()

  return <div className="lp">
    <a className="lp-skip" href="#lp-main">Bỏ qua tới nội dung</a>
    <header className="lp-header">
      <div className="lp-wrap lp-bar">
        <a className="lp-logo" href="#top" aria-label="NeoforceLab, về đầu trang"><Wordmark/></a>
        <nav className="lp-nav" aria-label="Chính"><a href="#games">Game</a><a href="#updates">Cập nhật</a><a href="#about">Giới thiệu</a><a href="#faq">Hỏi đáp</a></nav>
        <button type="button" className="lp-btn lp-btn-main lp-btn-sm" onClick={openJoin}>Nhập mã phòng</button>
      </div>
    </header>

    <main id="lp-main">
      <section className="lp-hero" id="top">
        <img className="lp-hero-art" src={`${A}/hero.webp`} alt="Học sinh cầm điện thoại chơi game, trên màn chiếu là đường đua và bảng xếp hạng" width="1672" height="941" fetchPriority="high"/>
        <div className="lp-hero-copy"><div className="lp-wrap"><div className="lp-hero-box">
          <h1 className="lp-in lp-h1-wm"><Wordmark/></h1>
          <p className="lp-lead lp-in lp-d2">Đây là dự án cá nhân của fon. Mình làm game nhiều người chơi chạy trên trình duyệt, chủ yếu để chơi cùng lớp trong giờ học.</p>
          <div className="lp-actions lp-in lp-d3">
            <button type="button" className="lp-btn lp-btn-main" onClick={openCreate}>Host</button>
            <button type="button" className="lp-btn lp-btn-ghost" onClick={openJoin}>Nhập mã phòng</button>
          </div>
        </div></div></div>
      </section>

      <section className="lp-sec" id="games">
        <div className="lp-wrap">
          <div className="lp-title"><h2>Các game</h2></div>
          <img className="lp-world" src={`${A}/world.webp`} alt="Hòn đảo có hai cổng, một bên là đường đua, một bên là khu nhà máy" width="1400" height="788" loading="lazy"/>
          <div className="lp-games">
            <Link to="/duck-race" className="lp-game lp-duck">
              <div className="lp-pic">
                <img src={`${A}/card-duck-race.webp`} alt="Đường đua trong Quiz Duck Race" width="900" height="507" loading="lazy"/>
                {DUCKS.map(([color, frame, left]) =>
                  <img key={color} className="lp-dk" src={DUCK(color, frame)} alt="" width="64" height="64" loading="lazy" style={{ left }}/>)}
              </div>
              <div className="lp-body">
                <div className="lp-row"><h3>Quiz Duck Race</h3><span className="lp-pill lp-on">Đang mở</span></div>
                <p>Game đố vui. Mỗi người chơi có một con vịt, trả lời đúng thì vịt chạy lên.</p>
                <ul className="lp-chips"><li>5 phút một ván</li><li>Tối đa 50 người</li></ul>
              </div>
            </Link>
            <article className="lp-game lp-factory">
              <div className="lp-pic"><img src={`${A}/card-factory.webp`} alt="Bến cảng và nhà máy trong Đi Tắt Đón Đầu" width="900" height="450" loading="lazy"/></div>
              <div className="lp-body">
                <div className="lp-row"><h3>Đi Tắt Đón Đầu</h3><span className="lp-pill lp-off">Tạm dừng</span></div>
                <p>Game quản lý doanh nghiệp, chơi theo đội.</p>
              </div>
            </article>
            <PartyCards/>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-how" id="updates">
        <div className="lp-wrap">
          <div className="lp-title"><h2>Cập nhật</h2></div>
          <ol className="lp-log">
            {UPDATES.map(([iso, date, text]) => <li key={iso}><time dateTime={iso}>{date}</time><p>{text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-sec lp-about" id="about">
        <div className="lp-wrap">
          <div className="lp-about-card">
            <div className="lp-avatar" aria-hidden="true">f</div>
            <div>
              <h2>Giới thiệu</h2>
              <p>Mình là fon. Game nào làm xong mình sẽ đưa lên trang này.</p>
              <p>Gặp lỗi thì nhắn mình nhé.</p>
              <p className="lp-sig">fon</p>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-faq" id="faq">
        <div className="lp-wrap">
          <div className="lp-title"><h2>Hỏi đáp</h2></div>
          <div className="lp-qa">
            {FAQ.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </div>
      </section>
    </main>

    <footer className="lp-footer">
      <svg className="lp-wave" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V20Q60 0 120 20T240 20T360 20T480 20T600 20T720 20T840 20T960 20T1080 20T1200 20T1320 20T1440 20V40Z" fill="#2d6a4c"/></svg>
      <div className="lp-wrap">
        <div className="lp-foot">
          <div><a className="lp-logo lp-logo-foot" href="#top" aria-label="NeoforceLab, về đầu trang"><Wordmark/></a><p>Các game nhiều người chơi trên web, do fon làm.</p></div>
          <div><h2 className="lp-foot-h">Game</h2><ul>{GAMES.map(game=><li key={game.id}>{game.open?<Link to={'/'+game.id}>{game.name}</Link>:<span className="lp-foot-off">{game.name} (tạm dừng)</span>}</li>)}</ul></div>
          <div><h2 className="lp-foot-h">Trên trang này</h2><ul><li><a href="#updates">Cập nhật</a></li><li><a href="#about">Giới thiệu</a></li><li><a href="#faq">Hỏi đáp</a></li></ul></div>
        </div>
        <div className="lp-sign">Game phát triển bởi fon, welcome bạn nhee.</div>
      </div>
    </footer>
    <JoinDialog dialog={joinDialog}/>
    <CreateDialog dialog={createDialog}/>
  </div>
}
