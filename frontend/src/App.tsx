import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import { GameHub } from './shared/GameHub.tsx'
const DuckRace = lazy(() => import('./games/duck-race/experience/DuckExperience.tsx').then(m => ({ default: m.DuckExperience })))
const QuizSetList = lazy(() => import('./games/duck-race/quiz-sets/SetListPage.tsx'))
const QuizSetEditor = lazy(() => import('./games/duck-race/quiz-sets/EditorPage.tsx'))
const DaoLanding = lazy(() => import('./games/dao-dung-sai/DaoLanding'))
const DaoHost = lazy(() => import('./games/dao-dung-sai/DaoHost'))
const DaoJoin = lazy(() => import('./games/dao-dung-sai/DaoJoin'))
const DaoPlay = lazy(() => import('./games/dao-dung-sai/DaoPlay'))
const DaoHostPreview = import.meta.env.DEV ? lazy(() => import('./games/dao-dung-sai/DaoHostPreview')) : null
const ThbLanding = lazy(() => import('./games/that-hay-bia/ThbLanding'))
const ThbHost = lazy(() => import('./games/that-hay-bia/ThbHost'))
const ThbJoin = lazy(() => import('./games/that-hay-bia/ThbJoin'))
const ThbPlay = lazy(() => import('./games/that-hay-bia/ThbPlay'))
const ThbHostPreview = import.meta.env.DEV ? lazy(() => import('./games/that-hay-bia/ThbHostPreview')) : null
const CdLanding = lazy(() => import('./games/chiem-dat/CdLanding'))
const CdHost = lazy(() => import('./games/chiem-dat/CdHost'))
const CdJoin = lazy(() => import('./games/chiem-dat/CdJoin'))
const CdPlay = lazy(() => import('./games/chiem-dat/CdPlay'))
const CdHostPreview = import.meta.env.DEV ? lazy(() => import('./games/chiem-dat/CdHostPreview')) : null
const PcLanding = lazy(() => import('./games/phien-cho/PcLanding'))
const PcHost = lazy(() => import('./games/phien-cho/PcHost'))
const PcJoin = lazy(() => import('./games/phien-cho/PcJoin'))
const PcPlay = lazy(() => import('./games/phien-cho/PcPlay'))
const PcHostPreview = import.meta.env.DEV ? lazy(() => import('./games/phien-cho/PcHostPreview')) : null
const MtLanding = lazy(() => import('./games/mat-thu/MtLanding'))
const MtHost = lazy(() => import('./games/mat-thu/MtHost'))
const MtJoin = lazy(() => import('./games/mat-thu/MtJoin'))
const MtPlay = lazy(() => import('./games/mat-thu/MtPlay'))
const MtHostPreview = import.meta.env.DEV ? lazy(() => import('./games/mat-thu/MtHostPreview')) : null
const TdLanding = lazy(() => import('./games/trong-dong/TdLanding'))
const TdHost = lazy(() => import('./games/trong-dong/TdHost'))
const TdJoin = lazy(() => import('./games/trong-dong/TdJoin'))
const TdPlay = lazy(() => import('./games/trong-dong/TdPlay'))
const TdHostPreview = import.meta.env.DEV ? lazy(() => import('./games/trong-dong/TdHostPreview')) : null
const MascotSheet = import.meta.env.DEV ? lazy(() => import('./shared/party/mascots/MascotSheet')) : null
const HostPreview = lazy(() => import('./games/duck-race/experience/HostPreview.tsx').then(m => ({ default: m.HostPreview })))
const StrategyPreview = lazy(() => import('./games/duck-race/experience/StrategyPreview.tsx').then(m => ({ default: m.StrategyPreview })))
const PhaserPreview = lazy(() => import('./games/duck-race/phaser/PhaserPreview.tsx').then(m => ({ default: m.PhaserPreview })))

function RoutePresentation() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = pathname.startsWith('/trong-dong') ? 'Trống Đồng' : pathname.startsWith('/mat-thu') ? 'Mật Thư' : pathname.startsWith('/phien-cho') ? 'Phiên Chợ Tri Thức' : pathname.startsWith('/chiem-dat') ? 'Chiếm Đất' : pathname.startsWith('/that-hay-bia') ? 'Thật hay Bịa' : pathname.startsWith('/dao-dung-sai') ? 'Đảo Đúng Sai' : pathname.startsWith('/duck-race') ? 'Quiz Duck Race — Đua Vịt Chiến Thuật' : 'NeoforceLab: game nhiều người chơi trên web'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pathname.startsWith('/duck-race') ? '#5a2236' : '#fbf4e8')
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <RoutePresentation />
      <Suspense fallback={<p role="status">Đang mở trò chơi…</p>}>
      <Routes>
        <Route path="/chiem-dat" element={<CdLanding />} />
        {import.meta.env.DEV && CdHostPreview && <Route path="/chiem-dat/preview/host" element={<CdHostPreview />} />}
        <Route path="/chiem-dat/host/:code" element={<CdHost />} />
        <Route path="/chiem-dat/join/:code" element={<CdJoin />} />
        <Route path="/chiem-dat/play/:code" element={<CdPlay />} />
        <Route path="/phien-cho" element={<PcLanding />} />
        {import.meta.env.DEV && MascotSheet && <Route path="/party/mascots" element={<MascotSheet />} />}
        {import.meta.env.DEV && PcHostPreview && <Route path="/phien-cho/preview/host" element={<PcHostPreview />} />}
        <Route path="/phien-cho/host/:code" element={<PcHost />} />
        <Route path="/phien-cho/join/:code" element={<PcJoin />} />
        <Route path="/phien-cho/play/:code" element={<PcPlay />} />
        <Route path="/mat-thu" element={<MtLanding />} />
        {import.meta.env.DEV && MtHostPreview && <Route path="/mat-thu/preview/host" element={<MtHostPreview />} />}
        <Route path="/mat-thu/host/:code" element={<MtHost />} />
        <Route path="/mat-thu/join/:code" element={<MtJoin />} />
        <Route path="/mat-thu/play/:code" element={<MtPlay />} />
        <Route path="/trong-dong" element={<TdLanding />} />
        {import.meta.env.DEV && TdHostPreview && <Route path="/trong-dong/preview/host" element={<TdHostPreview />} />}
        <Route path="/trong-dong/host/:code" element={<TdHost />} />
        <Route path="/trong-dong/join/:code" element={<TdJoin />} />
        <Route path="/trong-dong/play/:code" element={<TdPlay />} />
        <Route path="/that-hay-bia" element={<ThbLanding />} />
        {import.meta.env.DEV && ThbHostPreview && <Route path="/that-hay-bia/preview/host" element={<ThbHostPreview />} />}
        <Route path="/that-hay-bia/host/:code" element={<ThbHost />} />
        <Route path="/that-hay-bia/join/:code" element={<ThbJoin />} />
        <Route path="/that-hay-bia/play/:code" element={<ThbPlay />} />
        <Route path="/dao-dung-sai" element={<DaoLanding />} />
        {import.meta.env.DEV && DaoHostPreview && <Route path="/dao-dung-sai/preview/host" element={<DaoHostPreview />} />}
        <Route path="/dao-dung-sai/host/:code" element={<DaoHost />} />
        <Route path="/dao-dung-sai/join/:code" element={<DaoJoin />} />
        <Route path="/dao-dung-sai/play/:code" element={<DaoPlay />} />
        <Route path="/games" element={<Suspense fallback={<p>Đang tải danh sách game…</p>}><GameHub /></Suspense>} />
        <Route path="/duck-race" element={<Suspense fallback={<p>Đang tải đường đua…</p>}><DuckRace /></Suspense>} />
        <Route path="/duck-race/join/:code" element={<DuckRace />} />
        <Route path="/duck-race/bo-cau-hoi" element={<QuizSetList />} />
        <Route path="/duck-race/bo-cau-hoi/:id" element={<QuizSetEditor />} />
        <Route path="/duck-race/preview/phaser" element={<PhaserPreview />} />
        {import.meta.env.DEV && <Route path="/duck-race/preview/host" element={<HostPreview />} />}
        {import.meta.env.DEV && <Route path="/duck-race/preview/strategy" element={<StrategyPreview />} />}
        <Route path="/duck-race/host/:code" element={<Suspense fallback={<p>Đang tải đường đua…</p>}><DuckRace /></Suspense>} />
        <Route path="/duck-race/play/:code" element={<Suspense fallback={<p>Đang tải đường đua…</p>}><DuckRace /></Suspense>} />
        <Route path="/" element={<GameHub />} />
        {/* Đi Tắt Đón Đầu is paused: its routes return to the hub, where its card stays visible. */}
        {['/di-tat-don-dau', '/wiki', '/host/:code', '/play/:code', '/join/:code'].map(path => <Route key={path} path={path} element={<Navigate replace to="/" />} />)}
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
