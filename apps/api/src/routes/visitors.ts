import mongoose from"mongoose";import{Router}from"express";import{z}from"zod";import{Site,Visitor,Contractor,BadgeRecord,AuditEvent,Membership}from"../models/index.js";import{authenticate,allow}from"../middleware/auth.js";import{advanceVisitorRevision,recordVisitorAudit}from"../lib/visitor-workflow.js";export const visitorRouter=Router();visitorRouter.use(authenticate);const scope=(req:any)=>({organizationId:req.organizationId});async function audit(req:any,action:string,type:string,id:string,metadata={}){await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action,resourceType:type,resourceId:id,metadata});}const pg=(req:any)=>({page:Math.max(1,Number(req.query.page)||1),limit:Math.min(100,Math.max(1,Number(req.query.limit)||20))});visitorRouter.get("/sites",async(req,res,next)=>{try{res.json({items:await Site.find({...scope(req),status:"active"}).sort({name:1}).lean()});}catch(e){next(e);}});visitorRouter.post("/sites",allow("owner","admin"),async(req,res,next)=>{try{const d=z.object({name:z.string().trim().min(2).max(120),code:z.string().trim().min(2).max(40),addressLabel:z.string().max(240).optional(),timezone:z.string().max(80).optional()}).parse(req.body);const x=await Site.create({...d,...scope(req)});await audit(req,"site.created","site",String(x._id));res.status(201).json({site:x});}catch(e){next(e);}});visitorRouter.get("/visits",async(req,res,next)=>{try{const{page,limit}=pg(req),filter=scope(req);const[items,total]=await Promise.all([Visitor.find(filter).sort({visitStart:-1}).skip((page-1)*limit).limit(limit).lean(),Visitor.countDocuments(filter)]);res.json({items,page,limit,total});}catch(e){next(e);}});visitorRouter.post("/visits",allow("owner","admin","reception","host"),async(req,res,next)=>{try{const d=z.object({fullName:z.string().trim().min(2).max(120),organizationName:z.string().max(120).optional(),contactEmail:z.email().max(254).optional(),visitPurpose:z.string().trim().min(3).max(500),hostUserId:z.string(),siteId:z.string(),visitStart:z.iso.datetime(),visitEnd:z.iso.datetime()}).parse(req.body);if(new Date(d.visitEnd)<=new Date(d.visitStart))return res.status(422).json({error:{code:"INVALID_VISIT_WINDOW",message:"Visit end must be after start"}});const site=await Site.findOne({_id:d.siteId,...scope(req),status:"active"});if(!site)return res.status(422).json({error:{code:"INVALID_SITE",message:"Active site in this organization required"}});if(!await Membership.exists({organizationId:req.organizationId,userId:d.hostUserId,status:"active"}))return res.status(422).json({error:{code:"INVALID_HOST",message:"Host must be an active member of this organization"}});const x=await Visitor.create({...d,...scope(req),contactEmail:d.contactEmail?.toLowerCase()??"",status:"pending_approval"});await audit(req,"visitor.pre_registered","visitor",String(x._id));res.status(201).json({visit:x});}catch(e){next(e);}});visitorRouter.patch("/visits/:id/approval",allow("owner","admin","host","security"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const d=z.object({decision:z.enum(["approved","rejected"]),note:z.string().max(1000).optional()}).parse(req.body);
 session=await mongoose.startSession();let failure:"missing"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const filter:any={_id:String(req.params.id),...scope(req),status:"pending_approval"};
  if(req.role==="host")filter.hostUserId=req.userId;
  const current=await Visitor.findOne(filter).session(session!);
  if(!current){failure="missing";return;}
  if(!await advanceVisitorRevision(session!,current)){failure="conflict";return;}
  const updated=await Visitor.findOneAndUpdate({_id:current._id,...scope(req),status:"pending_approval",...(req.role==="host"?{hostUserId:req.userId}:{})},{$set:{status:d.decision,approvalNote:d.note??"",approvedBy:req.userId}},{new:true,runValidators:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordVisitorAudit(session!,req,"visitor.approval_recorded","visitor",String(updated._id),{decision:d.decision});
  result=updated;
 });
 if(failure==="missing")return res.status(404).json({error:{code:"VISIT_NOT_FOUND",message:"Pending visit not found"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit changed during this operation; reload and retry"}});
 res.json({visit:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
visitorRouter.patch("/visits/:id/check-in",allow("owner","admin","reception","security"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 session=await mongoose.startSession();let failure:"missing"|"window"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const current=await Visitor.findOne({_id:String(req.params.id),...scope(req),status:"approved"}).session(session!);
  if(!current){failure="missing";return;}
  const now=new Date();if(current.visitStart>now||current.visitEnd<now){failure="window";return;}
  if(!await advanceVisitorRevision(session!,current)){failure="conflict";return;}
  const updated=await Visitor.findOneAndUpdate({_id:current._id,...scope(req),status:"approved",visitStart:{$lte:now},visitEnd:{$gte:now}},{$set:{status:"checked_in"}},{new:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordVisitorAudit(session!,req,"visitor.checked_in","visitor",String(updated._id));
  result=updated;
 });
 if(failure==="missing")return res.status(409).json({error:{code:"CHECK_IN_NOT_ALLOWED",message:"Visit must be approved before check-in"}});
 if(failure==="window")return res.status(409).json({error:{code:"CHECK_IN_NOT_ALLOWED",message:"Visit must be within its arrival window"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit changed during this operation; reload and retry"}});
 res.json({visit:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
visitorRouter.patch("/visits/:id/check-out",allow("owner","admin","reception","security"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 session=await mongoose.startSession();let failure:"missing"|"badge"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const current=await Visitor.findOne({_id:String(req.params.id),...scope(req),status:"checked_in"}).session(session!);
  if(!current){failure="missing";return;}
  const activeBadge=await BadgeRecord.exists({visitId:current._id,...scope(req),returnedAt:null}).session(session!);
  if(activeBadge){failure="badge";return;}
  if(!await advanceVisitorRevision(session!,current)){failure="conflict";return;}
  const updated=await Visitor.findOneAndUpdate({_id:current._id,...scope(req),status:"checked_in"},{$set:{status:"checked_out"}},{new:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordVisitorAudit(session!,req,"visitor.checked_out","visitor",String(updated._id));
  result=updated;
 });
 if(failure==="missing")return res.status(409).json({error:{code:"CHECK_OUT_NOT_ALLOWED",message:"Only checked-in visits can be checked out"}});
 if(failure==="badge")return res.status(409).json({error:{code:"BADGE_RETURN_REQUIRED",message:"Return all issued badge references before checking out"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit changed during this operation; reload and retry"}});
 res.json({visit:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
visitorRouter.post("/visits/:id/badge",allow("owner","admin","reception","security"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const d=z.object({badgeReference:z.string().trim().min(1).max(80)}).parse(req.body);
 session=await mongoose.startSession();let failure:"missing"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const current=await Visitor.findOne({_id:String(req.params.id),...scope(req),status:"checked_in"}).session(session!);
  if(!current){failure="missing";return;}
  if(!await advanceVisitorRevision(session!,current)){failure="conflict";return;}
  const [badge]=await BadgeRecord.create([{...d,visitId:current._id,issuedAt:new Date(),issuedBy:req.userId,...scope(req)}],{session:session!});
  await recordVisitorAudit(session!,req,"badge_reference.issued","badge_record",String(badge._id));
  result=badge;
 });
 if(failure==="missing")return res.status(404).json({error:{code:"ACTIVE_VISIT_NOT_FOUND",message:"Checked-in visit not found"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit changed during this operation; reload and retry"}});
 res.status(201).json({badge:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
visitorRouter.patch("/badges/:id/return",allow("owner","admin","reception","security"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 session=await mongoose.startSession();let failure:"missing"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const badge=await BadgeRecord.findOne({_id:String(req.params.id),...scope(req),returnedAt:null}).session(session!);
  if(!badge){failure="missing";return;}
  const visit=await Visitor.findOne({_id:badge.visitId,...scope(req),status:"checked_in"}).session(session!);
  if(!visit){failure="missing";return;}
  if(!await advanceVisitorRevision(session!,visit)){failure="conflict";return;}
  const updated=await BadgeRecord.findOneAndUpdate({_id:badge._id,...scope(req),returnedAt:null},{$set:{returnedAt:new Date()}},{new:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordVisitorAudit(session!,req,"badge_reference.returned","badge_record",String(updated._id));
  result=updated;
 });
 if(failure==="missing")return res.status(404).json({error:{code:"BADGE_NOT_FOUND",message:"Active badge reference not found"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"VISIT_WORKFLOW_CONFLICT",message:"Visit or badge changed during this operation; reload and retry"}});
 res.json({badge:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
visitorRouter.get("/contractors",async(req,res,next)=>{try{const{page,limit}=pg(req);const[items,total]=await Promise.all([Contractor.find(scope(req)).sort({companyName:1}).skip((page-1)*limit).limit(limit).lean(),Contractor.countDocuments(scope(req))]);res.json({items,page,limit,total});}catch(e){next(e);}});visitorRouter.post("/contractors",allow("owner","admin","security"),async(req,res,next)=>{try{const d=z.object({companyName:z.string().trim().min(2).max(140),contactName:z.string().trim().min(2).max(120),workScope:z.string().trim().min(3).max(1000),siteId:z.string(),sponsorUserId:z.string()}).parse(req.body);if(!await Site.exists({_id:d.siteId,...scope(req),status:"active"}))return res.status(422).json({error:{code:"INVALID_SITE",message:"Active site in this organization required"}});if(!await Membership.exists({organizationId:req.organizationId,userId:d.sponsorUserId,status:"active"}))return res.status(422).json({error:{code:"INVALID_SPONSOR",message:"Sponsor must be an active organization member"}});const x=await Contractor.create({...d,...scope(req)});await audit(req,"contractor.created","contractor",String(x._id));res.status(201).json({contractor:x});}catch(e){next(e);}});visitorRouter.get("/audit",allow("owner","admin","security"),async(req,res,next)=>{try{const{page,limit}=pg(req);res.json({items:await AuditEvent.find(scope(req)).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),page,limit});}catch(e){next(e);}});