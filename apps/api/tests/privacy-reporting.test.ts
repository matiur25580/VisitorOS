import{describe,expect,it}from"vitest";import request from"supertest";import{app}from"../src/app.js";
describe("VisitorOS privacy and reporting boundaries",()=>{
 it("requires authentication for site activity reports",async()=>{const r=await request(app).get("/api/v1/reports/site-activity");expect(r.status).toBe(401);});
 it("requires authentication for redaction candidates",async()=>{const r=await request(app).get("/api/v1/visits/redaction-candidates");expect(r.status).toBe(401);});
 it("requires authentication to redact visitor fields",async()=>{const r=await request(app).post("/api/v1/visits/507f1f77bcf86cd799439011/redact").send({reason:"Retention review complete"});expect(r.status).toBe(401);});
 it("requires authentication for audit CSV export",async()=>{const r=await request(app).get("/api/v1/audit/export.csv");expect(r.status).toBe(401);});
});
