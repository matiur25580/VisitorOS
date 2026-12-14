import mongoose from "mongoose";
import { AuditEvent, Visitor } from "../models/index.js";

type WorkflowRequest = { organizationId?: string; userId?: string };
export async function advanceVisitorRevision(session: mongoose.ClientSession, visit: any) {
  const revision = visit.workflowRevision ?? 0;
  const revisionFilter = revision === 0
    ? { $or: [{ workflowRevision: 0 }, { workflowRevision: { $exists: false } }] }
    : { workflowRevision: revision };
  const result = await Visitor.updateOne(
    { _id: visit._id, organizationId: visit.organizationId, status: visit.status, ...revisionFilter },
    { $inc: { workflowRevision: 1 } },
    { session },
  );
  return result.modifiedCount === 1;
}
export async function recordVisitorAudit(
  session: mongoose.ClientSession,
  req: WorkflowRequest,
  action: string,
  resourceType: string,
  resourceId: string,
  metadata: Record<string, unknown> = {},
) {
  await AuditEvent.create([{
    organizationId: req.organizationId,
    actorId: req.userId,
    action,
    resourceType,
    resourceId,
    metadata,
  }], { session });
}
