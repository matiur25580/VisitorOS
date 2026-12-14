import mongoose from"mongoose";import{Router}from"express";import{z}from"zod";import{BadgeRecord,AuditEvent,Site,Visitor}from"../models/index.js";import{authenticate,allow}from"../middleware/auth.js";import{advanceVisitorRevision,recordVisitorAudit}from"../lib/visitor-workflow.js";
export const siteOperationsRouter=Router();siteOperationsRouter.use(authenticate);const scope=(req:any)=>({organizationId:req.organizationId});
async function audit(req:any,action:string,type:string,id:string,metadata={}){await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action,resourceType:type,resourceId:id,metadata});}
export function noShowTransitionFilter(visitId:string,organizationId:any,now:Date){return {_id:visitId,organizationId,status:"approved",visitEnd:{$lte:now}};}
siteOperationsRouter.get("/analytics/site-occupancy",allow("owner","admin","reception","security"),async(req,res,next)=>{try{
 const now=new Date(),nextDay=new Date(now.getTime()+24*60*60*1000);
 const[sites,visits,badges]=await Promise.all([
  Site.find({...scope(req),status:"active"}).select("name code").sort({name:1}).lean(),
  Visitor.aggregate([{$match:{organizationId:req.organizationId}},{$group:{_id:"$siteId",checkedInVisitors:{$sum:{$cond:[{$eq:["$status","checked_in"]},1,0]}},upcomingApprovedVisits:{$sum:{$cond:[{$and:[{$eq:["$status","approved"]},{$gte:["$visitStart",now]},{$lte:["$visitStart",nextDay]}]},1,0]}},overdueCheckedInVisits:{$sum:{$cond:[{$and:[{$eq:["$status","checked_in"]},{$lt:["$visitEnd",now]}]},1,0]}}}}]),
  BadgeRecord.aggregate([{$match:{organizationId:req.organizationId,returnedAt:null}},{$lookup:{from:"visitors",localField:"visitId",foreignField:"_id",as:"visit"}},{$unwind:"$visit"},{$match:{"visit.status":"checked_in","visit.organizationId":req.organizationId}},{$group:{_id:"$visit.siteId",outstandingBadgeReferences:{$sum:1}}}])
 ]);
 const vmap=new Map(visits.map(x=>[String(x._id),x])),bmap=new Map(badges.map(x=>[String(x._id),x]));
 res.json({asOf:now.toISOString(),sites:sites.map(s=>({site:s,checkedInVisitors:vmap.get(String(s._id))?.checkedInVisitors??0,upcomingApprovedVisits:vmap.get(String(s._id))?.upcomingApprovedVisits??0,overdueCheckedInVisits:vmap.get(String(s._id))?.overdueCheckedInVisits??0,outstandingBadgeReferences:bmap.get(String(s._id))?.outstandingBadgeReferences??0})),limitations:["Counts reflect VisitorOS records only and may not represent all people physically present.","This is not an emergency muster, life-safety, identity-verification or door-access system."]});
 }catch(e){next(e);}});
siteOperationsRouter.get("/sites/:id/access-log",allow("owner","admin","reception","security"),async(req,res,next)=>{try{
 const site=await Site.findOne({_id:String(req.params.id),...scope(req),status:"active"}).select("_id name code").lean();
 if(!site)return res.status(404).json({error:{code:"SITE_NOT_FOUND",message:"Active site not found"}});
 const visits=await Visitor.find({siteId:site._id,...scope(req)}).sort({visitStart:-1}).limit(100).select("fullName organizationName visitPurpose visitStart visitEnd status hostUserId").lean();
 const ids=visits.map(v=>v._id);
 const badges=await BadgeRecord.find({visitId:{$in:ids},...scope(req)}).sort({issuedAt:-1}).select("visitId badgeReference issuedAt returnedAt").lean();
 res.json({site,visits,badges,limit:100});
 }catch(e){next(e);}});
siteOperationsRouter.post("/visits/:id/cancel",allow("owner","admin","reception","host"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const body=z.object({reason:z.string().trim().min(3).max(500)}).parse(req.body);
 session=await mongoose.startSession();let failure:"missing"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const filter:any={_id:String(req.params.id),...scope(req),status:{$in:["pending_approval","approved"]}};
  if(req.role==="host")filter.hostUserId=req.userId;
  const current=await Visitor.findOne(filter).session(session!);
  if(!current){failure="missing";return;}
  if(!await advanceVisitorRevision(session!,current)){failure="conflict";return;}
  const updated=await Visitor.findOneAndUpdate(filter,{$set:{status:"cancelled",approvalNote:body.reason}},{new:true,runValidators:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordVisitorAudit(session!,req,"visitor.cancelled","visitor",String(updated._id),{reason:body.reason});
  result=updated;
 });
 if(failure==="missing")return res.status(409).json({error:{code:"VISIT_CANCELLATION_UNAVAILABLE",message:"Only pending or approved visits may be cancelled by an authorized host or operator"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit changed during this operation; reload and retry"}});
 res.json({visit:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
siteOperationsRouter.post("/visits/:id/no-show",allow("owner","admin","reception","security"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const body=z.object({note:z.string().trim().min(3).max(500)}).parse(req.body);
 session=await mongoose.startSession();let failure:"missing"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const filter=noShowTransitionFilter(String(req.params.id),req.organizationId,new Date());
  const current=await Visitor.findOne(filter).session(session!);
  if(!current){failure="missing";return;}
  if(!await advanceVisitorRevision(session!,current)){failure="conflict";return;}
  const updated=await Visitor.findOneAndUpdate(filter,{$set:{status:"no_show",approvalNote:body.note}},{new:true,runValidators:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordVisitorAudit(session!,req,"visitor.marked_no_show","visitor",String(updated._id),{note:body.note});
  result=updated;
 });
 if(failure==="missing")return res.status(409).json({error:{code:"NO_SHOW_NOT_ELIGIBLE",message:"Only approved visits whose scheduled window has ended may be marked as no-show"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit changed during this operation; reload and retry"}});
 res.json({visit:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
