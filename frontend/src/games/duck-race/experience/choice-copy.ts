import { unityPercent, type ChoiceKind } from '../experience-contracts'

/** Player choice copy: a one-line summary for the compact row and the full text behind "?". */
export const CHOICES:{kind:ChoiceKind;name:string;detail:string;extra?:string}[]=[
 {kind:'self',name:'Chạy riêng',detail:'Bạn nhận 30–50 điểm',extra:'5% nhận Khiên, 20% nhận câu thử thách'},
 {kind:'help',name:'Kéo bạn',detail:'Bạn nhận 35–45 điểm, người được giúp nhận 25–40 điểm\nGóp vào Sức bầy',extra:'Người nhận đúng câu kế tiếp: cả hai thêm 15 điểm'},
 {kind:'request',name:'Nhờ đẩy',detail:'Nhận 4–6% điểm từ một người chơi khác do bạn chọn\nKhông tăng Sức bầy. Tối đa hai lượt liên tiếp. Khiên có thể chặn'},
]
export type ChoiceBits={unityTarget?:number;shield?:boolean;available?:boolean;reason?:string}
export function choiceSummary(kind:ChoiceKind,bits:ChoiceBits):string {
 if(bits.available===false)return bits.reason??''
 if(kind==='self')return '30–50 điểm cho bạn'
 if(kind==='request')return 'Lấy 4–6% điểm của một bạn'
 return bits.unityTarget?`Cả hai cùng lên · Sức bầy +${unityPercent(3,bits.unityTarget)}`:'Cả hai cùng lên · Góp Sức bầy'
}
export function choiceDetails(kind:ChoiceKind,bits:ChoiceBits):string {
 const choice=CHOICES.find(c=>c.kind===kind)!
 const detail=kind==='help'&&bits.unityTarget?choice.detail.replace('Góp vào Sức bầy',`Sức bầy tăng ${unityPercent(3,bits.unityTarget)}`):choice.detail
 const extra=kind==='self'&&bits.shield?'5% nhận Khiên, 40% nhận câu hỏi thử thách (đang có Khiên)':choice.extra
 return [detail,extra].filter(Boolean).join('\n')
}
