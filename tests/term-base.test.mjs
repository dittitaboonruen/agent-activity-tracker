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
state.tab='termFoundation';
assert.equal(minSumInsuredForPlan(),350000);
for(const n of [349999,350000.1,50000001])assert.equal(validateSumInsured(n).ok,false);
for(const n of [350000,500000,1000000,50000000])assert.equal(validateSumInsured(n).ok,true);
for(const term of [5,10,15,20]){
 const data={term,issueAge:25,sumAssured:1000000,standardPremium:3000,annualPremium:2000,discount:1000,totalPremium:term*2000,rows:Array.from({length:term},(_,i)=>({year:i+1,age:25+i,premium:2000,cumulative:2000*(i+1),coverage:1000000}))};
 const output=buildTermReport({data,gender:'หญิง',fullName:'<test>'});
 assert.ok(output.includes('AIA Term '+term)&&output.includes(fmt20(term*2000)));
 assert.equal(output.split('<tbody>')[1].split('</tbody>')[0].split('<tr>').length-1,term);
 assert.ok(!output.includes('Internal QA')&&!output.includes('<test>')&&!output.includes('undefined'));
}
`,context);
