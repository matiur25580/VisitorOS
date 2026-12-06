import{describe,expect,it}from"vitest";import request from"supertest";import{app}from"../src/app.js";
describe("VisitorOS site access assurance boundaries",()=>{
 it("requires authentication for site occupancy analytics",async()=>{const r=await request(app).get("/api/v1/analytics/site-occupancy");expect(r.status).toBe(401);});
 it("requires authentication for site access logs",async()=>{const r=await request(app).get("/api/v1/sites/507f1f77bcf86cd799439011/access-log");expect(r.status).toBe(401);});
 it("requires authentication to cancel a visit",async()=>{const r=await request(app).post("/api/v1/visits/507f1f77bcf86cd799439011/cancel").send({reason:"Schedule changed"});expect(r.status).toBe(401);});
 it("requires authentication to mark a no-show",async()=>{const r=await request(app).post("/api/v1/visits/507f1f77bcf86cd799439011/no-show").send({note:"Visit window elapsed"});expect(r.status).toBe(401);});
});
