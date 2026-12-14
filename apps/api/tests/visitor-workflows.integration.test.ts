import{afterAll,beforeAll,beforeEach,describe,expect,it}from"vitest";
import mongoose from"mongoose";
import request from"supertest";
import{app}from"../src/app.js";
import{signToken}from"../src/lib/tokens.js";
import{AuditEvent,BadgeRecord,Membership,Organization,Site,User,Visitor}from"../src/models/index.js";

const configuredUri=process.env.MONGODB_URI;
const mongoUri=configuredUri?.replace(/\/[^/?]+(?=\?|$)/,"/visitoros_workflow_test");
const integration=mongoUri?describe:describe.skip;

integration("VisitorOS transactional access workflows",()=>{
 let organizationId:string,userId:string,token:string,siteId:string;
 const headers=()=>({Authorization:`Bearer ${token}`,"X-Organization-Id":organizationId});
 beforeAll(async()=>{await mongoose.connect(mongoUri!);});
 beforeEach(async()=>{
  await mongoose.connection.dropDatabase();
  await Promise.all(mongoose.modelNames().map(name=>mongoose.model(name).createIndexes()));
  const suffix=`${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const organization=await Organization.create({name:"VisitorOS Workflow Test",slug:`visitoros-workflow-${suffix}`});
  const user=await User.create({email:`operator-${suffix}@example.test`,displayName:"Access Operator",passwordHash:"synthetic",passwordSalt:"synthetic"});
  organizationId=String(organization._id);userId=String(user._id);token=signToken(userId);
  await Membership.create({organizationId,userId,role:"owner",status:"active"});
  const site=await Site.create({organizationId,name:"Test Office",code:`SITE-${suffix}`});siteId=String(site._id);
 });
 afterAll(async()=>{await mongoose.disconnect();});

 async function createVisit(status:"approved"|"checked_in"="approved"){
  return Visitor.create({organizationId,fullName:"Synthetic Visitor",visitPurpose:"Workflow integration test",hostUserId:userId,siteId,visitStart:new Date(Date.now()-60_000),visitEnd:new Date(Date.now()+60*60_000),status});
 }

 it("allows only one concurrent check-in and records exactly one audit event",async()=>{
  const visit=await createVisit("approved");
  const checkIn=()=>request(app).patch(`/api/v1/visits/${visit.id}/check-in`).set(headers()).send({});
  const responses=await Promise.all([checkIn(),checkIn()]);
  expect(responses.map(r=>r.status).sort()).toEqual([200,409]);
  const stored=await Visitor.findById(visit._id);
  expect(stored?.status).toBe("checked_in");
  expect(stored?.workflowRevision).toBe(1);
  expect(await AuditEvent.countDocuments({organizationId,resourceType:"visitor",resourceId:String(visit._id),action:"visitor.checked_in"})).toBe(1);
 });

 it("serializes badge issuance against check-out so no active badge can be stranded",async()=>{
  const visit=await createVisit("checked_in");
  const issue=()=>request(app).post(`/api/v1/visits/${visit.id}/badge`).set(headers()).send({badgeReference:"BADGE-TEST-01"});
  const checkout=()=>request(app).patch(`/api/v1/visits/${visit.id}/check-out`).set(headers()).send({});
  const [issueResponse,checkoutResponse]=await Promise.all([issue(),checkout()]);
  const stored=await Visitor.findById(visit._id);
  const badges=await BadgeRecord.find({organizationId,visitId:visit._id});
  const checkoutAudits=await AuditEvent.countDocuments({organizationId,resourceType:"visitor",resourceId:String(visit._id),action:"visitor.checked_out"});
  const badgeIssueAudits=await AuditEvent.countDocuments({organizationId,resourceType:"badge_record",action:"badge_reference.issued"});
  expect([issueResponse.status,checkoutResponse.status].every(status=>status===200||status===201||status===409||status===404)).toBe(true);
  if(stored?.status==="checked_out"){
   expect(badges).toHaveLength(0);
   expect(checkoutAudits).toBe(1);
   expect(badgeIssueAudits).toBe(0);
  }else{
   expect(stored?.status).toBe("checked_in");
   expect(badges).toHaveLength(1);
   expect(badges[0].returnedAt).toBeNull();
   expect(checkoutAudits).toBe(0);
   expect(badgeIssueAudits).toBe(1);
  }
 });

 it("commits badge return and its audit event together",async()=>{
  const visit=await createVisit("checked_in");
  const [badge]=await BadgeRecord.create([{organizationId,visitId:visit._id,badgeReference:"BADGE-RETURN-01",issuedAt:new Date(),issuedBy:userId}]);
  const response=await request(app).patch(`/api/v1/badges/${badge.id}/return`).set(headers()).send({});
  expect(response.status).toBe(200);
  expect((await BadgeRecord.findById(badge._id))?.returnedAt).toBeInstanceOf(Date);
  expect(await AuditEvent.countDocuments({organizationId,resourceType:"badge_record",resourceId:String(badge._id),action:"badge_reference.returned"})).toBe(1);
 });
});
