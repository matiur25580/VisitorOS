import{createHmac,randomBytes,scrypt as scryptCb,timingSafeEqual,createHash}from"node:crypto";import{promisify}from"node:util";import{env}from"../config/env.js";const scrypt=promisify(scryptCb),secret=env.ACCESS_TOKEN_SECRET??"visitoros-local-development-secret-change-before-prod";export async function hashPassword(password:string,salt=randomBytes(16).toString("hex")){const key=await scrypt(password,salt,64)as Buffer;return{salt,hash:key.toString("hex")};}export async function verifyPassword(password:string,salt:string,expected:string){const v=await hashPassword(password,salt);const a=Buffer.from(v.hash,"hex"),b=Buffer.from(expected,"hex");return a.length===b.length&&timingSafeEqual(a,b);}export function signToken(id:string){const p=Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+900})).toString("base64url");return p+"."+createHmac("sha256",secret).update(p).digest("base64url");}export function verifyToken(t:string){
 try{
  const parts=t.split(".");
  if(parts.length!==2)return null;
  const [payload,signature]=parts;
  if(!payload||!signature||!/^[A-Za-z0-9_-]+$/.test(payload)||!/^[A-Za-z0-9_-]+$/.test(signature))return null;
  const payloadBytes=Buffer.from(payload,"base64url"),given=Buffer.from(signature,"base64url");
  if(payloadBytes.toString("base64url")!==payload||given.toString("base64url")!==signature)return null;
  const expected=createHmac("sha256",secret).update(payload).digest();
  if(given.length!==expected.length||!timingSafeEqual(given,expected))return null;
  const claims=JSON.parse(payloadBytes.toString()) as {sub?:unknown;exp?:unknown};
  if(typeof claims.sub!=="string"||!claims.sub||typeof claims.exp!=="number"||!Number.isFinite(claims.exp)||claims.exp<=Math.floor(Date.now()/1000))return null;
  return claims.sub;
 }catch{return null;}
}export const newRefresh=()=>randomBytes(48).toString("base64url");export const hashToken=(t:string)=>createHash("sha256").update(t).digest("hex");