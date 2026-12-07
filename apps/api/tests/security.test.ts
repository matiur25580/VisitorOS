import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";
import {signToken} from "../src/lib/tokens.js";

describe("VisitorOS protected route authentication matrix",()=>{
  it.each([
    ["GET","/api/v1/sites"],["POST","/api/v1/sites"],
    ["GET","/api/v1/visits"],["POST","/api/v1/visits"],
    ["PATCH","/api/v1/visits/507f1f77bcf86cd799439011/approval"],
    ["PATCH","/api/v1/visits/507f1f77bcf86cd799439011/check-in"],
    ["PATCH","/api/v1/visits/507f1f77bcf86cd799439011/check-out"],
    ["POST","/api/v1/visits/507f1f77bcf86cd799439011/badge"],
    ["PATCH","/api/v1/badges/507f1f77bcf86cd799439011/return"],
    ["GET","/api/v1/contractors"],["POST","/api/v1/contractors"],
    ["GET","/api/v1/audit"],["GET","/api/v1/analytics/site-occupancy"],
    ["GET","/api/v1/sites/507f1f77bcf86cd799439011/access-log"],
    ["POST","/api/v1/visits/507f1f77bcf86cd799439011/cancel"],
    ["POST","/api/v1/visits/507f1f77bcf86cd799439011/no-show"],
    ["GET","/api/v1/reports/site-activity"],
    ["GET","/api/v1/visits/redaction-candidates"],
    ["POST","/api/v1/visits/507f1f77bcf86cd799439011/redact"],
    ["GET","/api/v1/audit/export.csv"]
  ])("rejects anonymous %s %s",async(method,path)=>{
    const r=await request(app)[method.toLowerCase() as "get"|"post"|"patch"](path).send({});
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
  it("rejects malformed bearer tokens",async()=>{
    const r=await request(app).get("/api/v1/visits").set("Authorization","Bearer malformed.token");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("INVALID_TOKEN");
  });
  it("requires organization context even with a valid signed token",async()=>{
    const token=signToken("507f1f77bcf86cd799439011");
    const r=await request(app).get("/api/v1/visits").set("Authorization",`Bearer ${token}`);
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("ORGANIZATION_REQUIRED");
  });
  it("does not accept a forged organization header as authentication",async()=>{
    const r=await request(app).get("/api/v1/visits").set("X-Organization-Id","507f1f77bcf86cd799439011");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
});
