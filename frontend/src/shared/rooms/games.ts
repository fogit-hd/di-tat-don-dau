/** One list of games for the hub's create-room and join-room dialogs. Each game owns its own create flow at createPath. */
export type GameEntry = { id: string; name: string; open: boolean; codePrefix?: string; codeLength?: number; createPath?: string; joinPath?: (code: string) => string }

export const GAMES: GameEntry[] = [
  { id: 'duck-race', name: 'Quiz Duck Race', open: true, codePrefix: 'D', codeLength: 7, createPath: '/duck-race?create=1', joinPath: code => `/duck-race/join/${code}` },
  ...[
    ['dao-dung-sai','Đảo Đúng Sai','S'],
    ['that-hay-bia','Thật hay Bịa','B'],
    ['chiem-dat','Chiếm Đất','C'],
    ['phien-cho','Phiên Chợ Tri Thức','P'],
    ['mat-thu','Mật Thư','M'],
    ['trong-dong','Trống Đồng','T'],
  ].map(([id,name,codePrefix])=>({id,name,open:true,codePrefix,codeLength:7,createPath:`/${id}`,joinPath:(code:string)=>`/${id}/join/${code}`})),
  { id: 'di-tat-don-dau', name: 'Đi Tắt Đón Đầu', open: false },
]

export function normalizeRoomCode(value: string) {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/** The room code's first letter names the game; null when no open game uses that code. */
export function joinPathFor(code: string) {
  const game = GAMES.find(g => g.open && g.codePrefix && code.startsWith(g.codePrefix) && code.length === g.codeLength)
  return game?.joinPath?.(code) ?? null
}
