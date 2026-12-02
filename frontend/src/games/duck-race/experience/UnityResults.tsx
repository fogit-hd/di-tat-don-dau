import type { ExperienceSnapshot as RaceSnapshot } from '../contracts'
export function UnityResults({snapshot:s}:{snapshot:RaceSnapshot}){
 const u=s.experience?.unity,leader=s.experience?.puller
 if(!u)return null
 return <div className="q4-unity-results"><p>Cả lớp giữ vững khối đoàn kết {u.outcomes.filter(Boolean).length}/5 chặng</p>{leader&&<p>Kéo đoàn: {leader.name} · góp {leader.contributions??0} điểm Khối</p>}</div>
}
