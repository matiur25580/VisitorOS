import { afterEach, describe, expect, it, vi } from "vitest";
import { Membership } from "../src/models/index.js";
import { authenticate } from "../src/middleware/auth.js";
import { signToken } from "../src/lib/tokens.js";

afterEach(() => vi.restoreAllMocks());

describe("authentication middleware infrastructure failures", () => {
  it("forwards membership database errors instead of misreporting them as invalid credentials", async () => {
    const failure = new Error("database unavailable");
    vi.spyOn(Membership, "findOne").mockReturnValue({
      lean: vi.fn().mockRejectedValue(failure),
    } as any);
    const req = {
      header: (name: string) => name === "authorization" ? `Bearer ${signToken("user-1")}` : "org-1",
    } as any;
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() } as any;
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(failure);
    expect(res.status).not.toHaveBeenCalled();
  });
});
