import{Router}from"express";import{z}from"zod";import{AuditEvent,Site,Visitor}from"../models/index.js";import{authenticate,allow}from"../middleware/auth.js";
export const privacyReportingRouter=Router();privacyReportingRouter.use(authenticate);const scope=(req:any)=>({organizationId:req.organizationId});
async function audit(req:any,action:string,type:string,id:string,metadata={}){await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action,resourceType:type,resourceId:id,metadata});}
function csvCell(value:unknown){let s=value===null||value===undefined?"":typeof value==="string"?value:typeof value==="object"?JSON.stringify(value):String(value);if(/^[=+@\-\t\r]/.test(s))s="'"+s;s=s.replace(/"/g,'""');return '"'+s+'"';}
privacyReportingRouter.get("/reports/site-activity",allow("owner","admin","reception","security"),async(req,res,next)=>{try{
 const now=new Date(),from=req.query.from?new Date(String(req.query.from)):new Date(now.getTime()-90*24*60*60*1000),to=req.query.to?new Date(String(req.query.to)):now;
 if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime())||from>=to||to.getTime()-from.getTime()>90*24*60*60*1000)return res.status(422).json({error:{code:"INVALID_DATE_RANGE",message:"Use a valid date range no longer than 90 days"}});
 const rows=await Visitor.aggregate([{$match:{organizationId:req.organizationId,visitStart:{$gte:from,$lt:to}}},{$group:{_id:{siteId:"$siteId",status:"$status"},count:{$sum:1}}},{$lookup:{from:"sites",localField:"_id.siteId",foreignField:"_id",as:"site"}},{$unwind:{path:"$site",preserveNullAndEmptyArrays:true}},{$match:{"site.organizationId":req.organizationId}},{$project:{_id:0,siteId:"$_id.siteId",siteName:"$site.name",status:"$_id.status",count:1}},{$sort:{siteName:1,status:1}}]);
 res.json({window:{from:from.toISOString(),to:to.toISOString()},items:rows});
 }catch(e){next(e);}});
privacyReportingRouter.get("/visits/redaction-candidates",allow("owner","admin"),async(req,res,next)=>{try{
 const cutoff=new Date(Date.now()-30*24*60*60*1000);
 const items=await Visitor.find({...scope(req),status:{$in:["checked_out","rejected","cancelled","no_show"]},visitEnd:{$lte:cutoff},redactedAt:null}).sort({visitEnd:1}).limit(200).select("_id siteId visitEnd status redactedAt").lean();
 res.json({retentionDays:30,cutoff:cutoff.toISOString(),items});
 }catch(e){next(e);}});
privacyReportingRouter.post("/visits/:id/redact",allow("owner","admin"),async(req,res,next)=>{try{
 const body=z.object({reason:z.string().trim().min(3).max(300)}).parse(req.body);
 const cutoff=new Date(Date.now()-30*24*60*60*1000);
 const visit=await Visitor.findOne({_id:String(req.params.id),...scope(req),status:{$in:["checked_out","rejected","cancelled","no_show"]},visitEnd:{$lte:cutoff},redactedAt:null});
 if(!visit)return res.status(409).json({error:{code:"REDACTION_NOT_ELIGIBLE",message:"Only unredacted terminal visits at least 30 days past their scheduled end may be redacted"}});
 visit.fullName="Redacted visitor";visit.organizationName="";visit.contactEmail="";visit.visitPurpose="Redacted under retention policy";visit.redactedAt=new Date();visit.redactedBy=req.userId as any;await visit.save();
 await audit(req,"visitor.personal_fields_redacted","visitor",String(visit._id),{policy:"30-day-post-visit",fields:["fullName","organizationName","contactEmail","visitPurpose"],reasonProvided:true});
 res.json({visitId:String(visit._id),redactedAt:visit.redactedAt,retainedFields:["siteId","visitStart","visitEnd","status","approval attribution","badge references"],message:"Personal visitor fields redacted; operational references retained."});
 }catch(e){next(e);}});
privacyReportingRouter.get("/audit/export.csv",allow("owner","admin","security"),async(req,res,next)=>{try{
 const now=new Date(),from=req.query.from?new Date(String(req.query.from)):new Date(now.getTime()-90*24*60*60*1000),to=req.query.to?new Date(String(req.query.to)):now,limit=Math.min(5000,Math.max(1,Number(req.query.limit)||5000));
 if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime())||from>=to||to.getTime()-from.getTime()>366*24*60*60*1000)return res.status(422).json({error:{code:"INVALID_DATE_RANGE",message:"Use a valid date range no longer than 366 days"}});
 const filter:any={...scope(req),createdAt:{$gte:from,$lt:to}};
 if(req.query.action)filter.action=String(req.query.action).slice(0,100);
 if(req.query.resourceType)filter.resourceType=String(req.query.resourceType).slice(0,100);
 const events=await AuditEvent.find(filter).sort({createdAt:-1}).limit(limit).lean();
 const rows=[["createdAt","actorId","action","resourceType","resourceId","metadata"].map(csvCell).join(","),...events.map(e=>[e.createdAt,e.actorId,e.action,e.resourceType,e.resourceId,e.metadata].map(csvCell).join(","))];
 res.status(200).setHeader("Content-Type","text/csv; charset=utf-8").setHeader("Content-Disposition",'attachment; filename="visitoros-audit-export.csv"').send(rows.join("\r\n")+"\r\n");
 }catch(e){next(e);}});
