export type Cycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type Schedule = { cycle: Cycle; nextBillingDate: string; stoppedAt?: string };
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
  if (schedule.cycle === 'weekly') {
    const days=(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()))/86400000;
    return days % 7 === 0;
  }
  const months=(date.getFullYear()-anchor.getFullYear())*12+date.getMonth()-anchor.getMonth();
  const interval=schedule.cycle==='monthly'?1:schedule.cycle==='quarterly'?3:12;
  const last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
  return months % interval === 0 && date.getDate() === Math.min(anchor.getDate(),last);
}
export function nextOccurrence(schedule: Schedule, from: string): string | null {
  const date=parseDate(from > schedule.nextBillingDate ? from : schedule.nextBillingDate);
  for(let i=0;i<370;i++) {
    if(subscriptionOccursOn(schedule,date)) return dateKey(date);
    date.setDate(date.getDate()+1);
  }
  return null;
}
