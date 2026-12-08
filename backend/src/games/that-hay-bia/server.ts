import type { Server as HttpServer } from 'node:http'
import { createPartyServer } from '../../shared/party/server'
import engine from './engine'

export function createThatHayBiaGame(http: HttpServer) {
  return createPartyServer(http, engine)
}
