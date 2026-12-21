import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('../public/illustrations/royal_partners_illustration_tool.html',import.meta.url),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];
new vm.Script(js);
const fields={};
const document={getElementById(id){return fields[id]??={value:'',style:{},classList:{add(){},remove(){}},addEventListener(k,fn){this[k]=fn},replaceChildren(){this.innerHTML=''}}},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const context=vm.createContext({assert,document,window:{addEventListener(){}},console,URLSearchParams,location:{search:''}});
vm.runInContext(js.slice(0,js.lastIndexOf('\nbuildTabs();')),context);
vm.runInContext(`
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,[a,b].join(' vs '));
for(const [age,low,high] of [[0,[104700,88500],[84600,68400]],[5,[104700,88500],[84600,68400]],[6,[58500,47700],[40500,29700]],[10,[58500,47700],[40500,29700]]]){
  for(const [idx,gender] of ['ชาย','หญิง'].entries()){
    state.age=age;state.gender=gender;state.sum=300000;
    for(const [ded,expected] of [[10000,low[idx]],[30000,high[idx]]]){
      state.plusHappy.deduct=ded;
      close(plusHealthModel('happy').fees[2],expected);
      close(riderHealthHappyKids(age,gender,2,fmt(ded)),expected);
    }
    close(riderHBExtra(age,gender,500),idx?1625:1800);
  }
}
close(riderHBExtra(21,'ชาย',500),1050);
close(riderMultiPayCI(81,'หญิง',1000000).total,480750);
close(riderMultiPayCI(80,'หญิง',1000000).total,211650);
close(riderMultiPayCI(96,'ชาย',1000000).total,1043290);
for(const [a,m,f] of [[80,70.72,28.32],[81,78.68,34.04],[86,102.93,44.52],[91,137.74,59.59],[98,173.51,75.05]]){
  close(riderCITopUp(a,'ชาย',true,1000),m);
  close(riderCITopUp(a,'หญิง',true,1000),f);
}
state.age=25;state.gender='หญิง';state.paylife20.mode='full';
const {riders,opts}=state.paylife20;
riders.ciplus=riders.citopup=true;
for(const amount of [100000,500000,1000000]){
  opts.ciplusSi=amount;
  const expected=amount*0.4/1000*2.02;
  close(get20PayLifeSelectedRiders().find(x=>x.name==='AIA CI Top Up').premium,expected);
  close(build20PayLifeRiderDetailRows().find(x=>x.name==='AIA CI Top Up').total,expected);
  close(productCardData('paylife20').premiumValue,calc20PayLife(25,'หญิง',state.sum,0).net+computeRiderTotal());
}
assert.ok(!riderControlsHTML().includes('data-rider-opt="ctuSi"'));
for(const [kind,rates,rcc] of [['AI',[5,6,7,9],1.25],['ADD',[2,3,4,5],1],['ADB',[1.5,2.25,3],0.75]]){
  rates.forEach((rate,i)=>close(riderAccident(30,i,kind,100000),rate*100));
  close(riderRCC(kind,100000),100*rcc);
}
for(const [i,rate] of [150,150,187,225].entries())close(riderHB(35,i,500),5*rate);
close(riderHB(12,0,500),450);
close(riderHealthCancer(25,'หญิง',false,10),1314);
close(riderCareForCancer(25,'หญิง',2),365);
close(riderLadyCare(25,'หญิง','Lady Care Plus',100000),523);
close(riderTPD(25,'หญิง',100000),9);
close(riderCIPlus(25,'หญิง',100000),215);
`,context);
