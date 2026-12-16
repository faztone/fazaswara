import {connect,errorText} from './backend.js';
import {quote,rupiah} from './school-catalog.js';
import {icon} from './icons.js';
export function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
export function link(label,url){const a=node('a',label,'school-link');a.href=url;return a}
export function button(label,action){const b=node('button',label,'school-button');b.type='button';b.onclick=async()=>{b.disabled=true;try{await action()}catch(e){notice(errorText(e))}finally{b.disabled=false}};return b}
export function notice(message){const box=document.querySelector('#school-status');if(box){box.textContent=message;box.hidden=!message}}
export function dataUrl(bytes,type){const data=bytes.toUint8Array();let binary='';for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));return 'data:'+type+';base64,'+btoa(binary)}
export function field(parent,label,value='',options=null,type='text'){
 const wrap=node('label',label), input=node(options?'select':'input');if(options)for(const item of options){const o=node('option',item);o.value=item;input.append(o)}else input.type=type;
 input.value=value;wrap.append(input);parent.append(wrap);return input;
}
export async function context(scope){const svc=await connect(scope);await svc.auth.authStateReady();const {db,dbSdk:s}=svc;
 return {...svc,s,ref:(...path)=>s.doc(db,...path),list:async(collection,...conditions)=>(await s.getDocs(s.query(s.collection(db,collection),...conditions))).docs.map(d=>({...d.data(),id:d.id}))};}
export async function catalog(ctx){const [programs,settings]=await Promise.all([ctx.list('programs',ctx.s.where('active','==',true)),ctx.s.getDoc(ctx.ref('schoolSettings','public'))]);return {programs,settings:settings.data()};}
export const groupNames={piano:'Piano Lessons',guitar:'Guitar Lessons',technology:'Music Technology'};
export function showBenefits(root,list){const ul=node('ul');for(const label of list)ul.append(node('li',label));root.append(ul)}
export function card(p,settings,monthly){
 const q=quote(p,settings,monthly,true,'Online Class'), article=node('article',undefined,'price-card');
 const top=node('div',undefined,'price-meta');top.append(icon(p.group==='technology'?'music':p.group,22),node('span',q.discount?'New Student Offer':'Regular Price'));article.append(top,node('h3',p.name),node('p',p.description));
 if(q.discount)article.append(node('del',rupiah(q.regular)));
 article.append(node('strong',rupiah(q.price),'price-amount'),node('small',q.sessions+' sesi · '+p.duration+' menit/sesi'+(q.discount?' · Hemat '+q.discount+'%':'')),node('p','Student Access Included'),node('p',p.benefits.slice(0,3).join(' · ')));
 if(p.id==='technology')article.append(node('small','Mulai dari Basic Music Technology. Harga spesialisasi lain dapat berbeda.'));
 const actions=node('div',undefined,'school-actions');actions.append(link('Get Started','/enroll/?program='+encodeURIComponent(p.id)+'&package='+(monthly?'monthly':'single')),link('View Program Details','/programs/?id='+encodeURIComponent(p.id)));article.append(actions);return article;
}

