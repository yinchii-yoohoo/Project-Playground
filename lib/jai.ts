export type Cycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
export type Schedule = { cycle: Cycle; nextBillingDate: string; stoppedAt?: string; interval?: number; intervalUnit?: 'days' | 'weeks' | 'months' | 'years' };
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function parseDate(key: string): Date {
  const [y,m,d] = key.split('-').map(Number);
  return new Date(y,m-1,d);
}
export function validDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= '9999-12-31' && dateKey(parseDate(value)) === value;
}
export function validMoney(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= 99999999.99 && Math.abs(value*100-Math.round(value*100)) < 0.00001;
}
export function sumMoney(values: number[]): number {
  return values.reduce((sum,value)=>sum+Math.round(value*100),0)/100;
}
export function formatMoney(value: number, decimals = !Number.isInteger(value)): string {
  return new Intl.NumberFormat('en-US',{minimumFractionDigits:decimals?2:0,maximumFractionDigits:2}).format(value);
}
export function subscriptionOccursOn(schedule: Schedule, date: Date): boolean {
  const key=dateKey(date);
  if (key < schedule.nextBillingDate || (schedule.stoppedAt && key >= schedule.stoppedAt)) return false;
  const anchor=parseDate(schedule.nextBillingDate);
  const interval = schedule.cycle === 'custom' ? schedule.interval ?? 1 : 1;
  const unit = schedule.cycle === 'custom' ? schedule.intervalUnit ?? 'months' : schedule.cycle === 'weekly' ? 'weeks' : 'months';
  if (unit === 'days' || unit === 'weeks') {
    const days=(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()))/86400000;
    return days % (interval * (unit === 'weeks' ? 7 : 1)) === 0;
  }
  const months=(date.getFullYear()-anchor.getFullYear())*12+date.getMonth()-anchor.getMonth();
  const monthInterval = schedule.cycle==='quarterly'?3:schedule.cycle==='yearly'?12:unit==='years'?interval*12:interval;
  const last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
  return months % monthInterval === 0 && date.getDate() === Math.min(anchor.getDate(),last);
}
export function nextOccurrence(schedule: Schedule, from: string): string | null {
  const anchor=parseDate(schedule.nextBillingDate);
  const target=parseDate(from > schedule.nextBillingDate ? from : schedule.nextBillingDate);
  const step=schedule.cycle==='custom' ? schedule.interval ?? 1 : 1;
  const unit=schedule.cycle==='custom' ? schedule.intervalUnit ?? 'months' : schedule.cycle==='weekly' ? 'weeks' : 'months';
  let candidate:Date;
  if (unit==='days' || unit==='weeks') {
    const period=step*(unit==='weeks'?7:1);
    const elapsed=Math.round((Date.UTC(target.getFullYear(),target.getMonth(),target.getDate())-Date.UTC(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()))/86400000);
    candidate=parseDate(schedule.nextBillingDate);
    candidate.setDate(candidate.getDate()+Math.ceil(elapsed/period)*period);
  } else {
    const period=schedule.cycle==='quarterly'?3:schedule.cycle==='yearly'?12:unit==='years'?step*12:step;
    const elapsed=(target.getFullYear()-anchor.getFullYear())*12+target.getMonth()-anchor.getMonth();
    let count=Math.max(0,Math.ceil(elapsed/period));
    const at=(n:number)=>{
      const month=new Date(anchor.getFullYear(),anchor.getMonth()+n*period,1);
      return new Date(month.getFullYear(),month.getMonth(),Math.min(anchor.getDate(),new Date(month.getFullYear(),month.getMonth()+1,0).getDate()));
    };
    candidate=at(count);
    if (candidate<target) candidate=at(++count);
  }
  const key=dateKey(candidate);
  return schedule.stoppedAt && key>=schedule.stoppedAt ? null : key;
}

export function budgetCycle(date: Date, startDay: number): {start: string; end: string; daysRemaining: number} {
  const day=Math.max(1,Math.min(31,Math.trunc(startDay) || 1));
  const anchor=(y:number,m:number)=>new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
  let start=anchor(date.getFullYear(),date.getMonth());
  if (date < start) start=anchor(date.getFullYear(),date.getMonth()-1);
  const next=anchor(start.getFullYear(),start.getMonth()+1);
  const end=new Date(next.getFullYear(),next.getMonth(),next.getDate()-1);
  const daysRemaining=Math.round((Date.UTC(next.getFullYear(),next.getMonth(),next.getDate())-Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()))/86400000);
  return {start:dateKey(start),end:dateKey(end),daysRemaining};
}
