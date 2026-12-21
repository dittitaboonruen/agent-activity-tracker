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
state.age=25;
for(const plan of ['plusHappy','plusSaver','paylifeplus']){
 state.tab=plan;
 for(const t of [20,10,15,20]){
  state[plan].term=t;
  const min=t===20?150000:300000;
  state.sum=min-1;
  assert.equal(validateSumInsured(state.sum).ok,false);
  syncSelectedPlanSumMinimum();
  assert.equal(state.sum,min);
  assert.equal(validateSumInsured(min).ok,true);
  assert.equal(validateSumInsured(9999999).ok,true);
  assert.equal(validateSumInsured(10000000).ok,false);
  assert.equal(calcPayLifePlus(25,'หญิง',min-1,t,0).ok,false);
  if(plan==='paylifeplus')assert.ok(buildPayLifePlusReportHTML().includes(fmt(min)));
  else assert.ok(plusHealthModel(plan==='plusHappy'?'happy':'saver').eligible);
 }
}
state.tab='cisupercare';
for(const term of [10,20]){
 state.cisupercare.payPeriod=term;
 for(const sum of [199999,200000,4999999,5000000,15000000,15000001,20000000]){
  state.sum=sum;
  const valid=sum>=200000&&sum<=15000000;
  assert.equal(validateSumInsured(sum).ok,valid);
  const data=buildCISuperCareReportData();
  assert.equal(validateCISuperCareReportData(data).ok,valid);
  if(valid){
   const report=buildCISuperCareReportHTML();
   assert.ok(report.includes('ci-supercare-report-page-1'));
   assert.equal(report.includes('Prestige'),sum>=5000000);
   if(sum>=5000000)assert.equal(data.premium.discount,(term===10?3.5:2)*sum/1000);
  }
 }
}
wireInputs();
const field=document.getElementById('in-sum');
field.value='20,000,000';
document.getElementById('app').innerHTML='previous';
field.input({target:field});
field.blur({target:field});
assert.equal(document.getElementById('app').innerHTML,'');
assert.equal(quoteValidation().ok,false);
state.sum=5000000;
field.value='5,000,000';
assert.ok(quoteValidation().ok);
state.age=66;
assert.equal(quoteValidation().ok,false);
assert.equal(validateCISuperCareReportData(buildCISuperCareReportData()).ok,false);
state.tab='excellent';
assert.ok(validateSumInsured(50000000).ok);
`,context);
