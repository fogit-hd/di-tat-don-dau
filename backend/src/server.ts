import { createServer } from 'node:http'
import express from 'express'
import { createFactoryGame } from './games/di-tat-don-dau/server'
import { createDuckGame } from './games/duck-race/server'
import type { QuizStore } from './games/duck-race/quiz/store'
import { createDaoDungSaiGame } from './games/dao-dung-sai/server'
import { createThatHayBiaGame } from './games/that-hay-bia/server'
import { createChiemDatGame } from './games/chiem-dat/server'
import { createPhienChoGame } from './games/phien-cho/server'
import { createMatThuGame } from './games/mat-thu/server'
import { createTrongDongGame } from './games/trong-dong/server'

/** Đi Tắt Đón Đầu is paused unless FACTORY_GAME_ENABLED=true; its card stays visible on the hub. */
export const factoryGameEnabled = () => process.env.FACTORY_GAME_ENABLED === 'true'

/** Deployment composition only: games never import one another. One Render port. */
export function createBackend(options: { factory?: boolean; quizStore?: QuizStore } = {}) {
  const app = express()
  const server = createServer(app)
  const factory = (options.factory ?? factoryGameEnabled()) ? createFactoryGame(server) : undefined
  const duck = createDuckGame(server, { quizStore: options.quizStore })
  const daoDungSai = createDaoDungSaiGame(server)
  const thatHayBia = createThatHayBiaGame(server)
  const chiemDat = createChiemDatGame(server)
  const phienCho = createPhienChoGame(server)
  const matThu = createMatThuGame(server)
  const trongDong = createTrongDongGame(server)

  // Render's health check probes /health; the factory owns it only while it is enabled.
  if (!factory) app.get(['/health', '/api/health'], (_req, res) => { res.json({ ok: true }) })

  // Preserve the full path and keep body limits, errors and state game-local.
  // Duck also mounts the shared /api/auth router, so sign-in works with the factory paused.
  app.use((req, res, next) => {
    if (req.path === '/api/dao-dung-sai' || req.path.startsWith('/api/dao-dung-sai/')) {
      daoDungSai.app(req, res, next)
    } else if (req.path === '/api/that-hay-bia' || req.path.startsWith('/api/that-hay-bia/')) {
      thatHayBia.app(req, res, next)
    } else if (req.path === '/api/chiem-dat' || req.path.startsWith('/api/chiem-dat/')) {
      chiemDat.app(req, res, next)
    } else if (req.path === '/api/phien-cho' || req.path.startsWith('/api/phien-cho/')) {
      phienCho.app(req, res, next)
    } else if (req.path === '/api/mat-thu' || req.path.startsWith('/api/mat-thu/')) {
      matThu.app(req, res, next)
    } else if (req.path === '/api/trong-dong' || req.path.startsWith('/api/trong-dong/')) {
      trongDong.app(req, res, next)
    } else if (!factory || req.path === '/api/duck-race' || req.path.startsWith('/api/duck-race/')) {
      duck.app(req, res, next)
    } else {
      factory.app(req, res, next)
    }
  })

  async function start(port = Number(process.env.PORT || 4607), host = '0.0.0.0') {
    await factory?.start()
    await duck.start()
    await daoDungSai.start()
    await thatHayBia.start()
    await chiemDat.start()
    await phienCho.start()
    await matThu.start()
    await trongDong.start()
    await new Promise<void>((resolve, reject) => {
      const failed = (error: Error) => { server.off('listening', ready); reject(error) }
      const ready = () => { server.off('error', failed); resolve() }
      server.once('error', failed)
      server.once('listening', ready)
      server.listen(port, host)
    })
  }

  async function close() {
    factory?.stop()
    duck.stop()
    daoDungSai.stop()
    thatHayBia.stop()
    chiemDat.stop()
    phienCho.stop()
    matThu.stop()
    trongDong.stop()
    // io.close() would close the other game's shared HTTP listener as well.
    for (const game of factory ? [factory, duck, daoDungSai, thatHayBia, chiemDat, phienCho, matThu, trongDong] : [duck, daoDungSai, thatHayBia, chiemDat, phienCho, matThu, trongDong]) {
      game.io.disconnectSockets(true)
      game.io.engine.close()
    }
    if (server.listening) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
  return { app, server, factory, duck, daoDungSai, thatHayBia, chiemDat, phienCho, matThu, trongDong, start, close }
}
