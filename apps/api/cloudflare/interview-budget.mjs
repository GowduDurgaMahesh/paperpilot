// Units must be conservative provider-specific upper bounds, not estimated actual usage.
export function createInterviewBudget(db,{dailyLimit,now=Date.now}={}){
 if(!Number.isSafeInteger(dailyLimit)||dailyLimit<1)throw Error("INVALID_BUDGET");
 return {async reserve(units){
 if(!Number.isSafeInteger(units)||units<1||units>dailyLimit)return false;
 const day=Math.floor(now()/86400000);
 return !!await db.prepare("INSERT INTO interview_daily_budget(day,scope,used) VALUES(?,'global',?) ON CONFLICT(day,scope) DO UPDATE SET used=used+excluded.used WHERE used+excluded.used<=? RETURNING used").bind(day,units,dailyLimit).first();
 },async cleanup(){await db.prepare("DELETE FROM interview_daily_budget WHERE day<?").bind(Math.floor(now()/86400000)).run();}};
}
