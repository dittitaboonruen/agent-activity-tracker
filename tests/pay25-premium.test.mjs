import {readFileSync} from 'node:fs';
import test from 'node:test';

test('15 Pay 25 annual premiums, totals, tax base and discount boundaries',()=>{
  const html=readFileSync(new URL('../public/illustrations/royal_partners_illustration_tool.html',import.meta.url),'utf8');
  const calc = Function(html.slice(html.indexOf('const PAY25_LATEST'),html.indexOf('const fmt =',html.indexOf('const PAY25_LATEST'))) + html.match(/function calcPay25\([\s\S]*?\n}/)[0]+';return calcPay25')();
  for(const [age,sum,expected] of [[25,200000,16400],[25,300000,24300],[25,500000,40500],[25,550000,44550],[25,600000,48300],[25,1000000,80500],[25,2000000,161000],[25,3000000,241500],[40,600000,48900],[45,1000000,82500]]){
    const r=calc(age,sum,0.1);
    if(r.premium!==expected || r.net!==expected || r.gross-r.discount!==expected || r.rows.length!==25 || r.rows.reduce((a,b)=>a+b.premium,0)!==15*expected || r.rows[0].taxRelief!==Math.min(expected,100000)*0.1) throw Error([age,sum]);
  }
  for(let age=0;age<=70;age++) for(const [sum,discount] of [[299999,0],[300000,300],[599999,599.999],[600000,900]]){
    if(calc(age,sum,0).discount!==discount) throw Error([age,sum]);
  }
});
