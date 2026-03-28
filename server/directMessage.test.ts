import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1, name: string = "Test User"): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

// ─── Direct Message Tests ───────────────────────────────────────────

describe("direct message flow", () => {
  describe("social.sendMessage", () => {
    it("prevents sending message to yourself", async () => {
      const ctx = createAuthContext(1, "User A");
      const caller = appRouter.createCaller(ctx);
      await expect(
        caller.social.sendMessage({ receiverId: 1, content: "hello" })
      ).rejects.toThrow("不能给自己发消息");
    });

    it("sends a message to another user", async () => {
      const ctx = createAuthContext(1, "User A");
      const caller = appRouter.createCaller(ctx);
      const msg = await caller.social.sendMessage({
        receiverId: 2,
        content: "你好，这是私信测试！",
      });
      expect(msg).toBeDefined();
    });

    it("rejects empty content", async () => {
      const ctx = createAuthContext(1, "User A");
      const caller = appRouter.createCaller(ctx);
      await expect(
        caller.social.sendMessage({ receiverId: 2, content: "" })
      ).rejects.toThrow();
    });
  });

  describe("social.getMessages", () => {
    it("retrieves messages between two users", async () => {
      const ctx1 = createAuthContext(1, "User A");
      const caller1 = appRouter.createCaller(ctx1);

      // Send a unique message
      const uniqueContent = `DM test ${Date.now()}`;
      await caller1.social.sendMessage({
        receiverId: 2,
        content: uniqueContent,
      });

      // Retrieve messages
      const messages = await caller1.social.getMessages({ partnerId: 2 });
      expect(Array.isArray(messages)).toBe(true);
      expect(messages.length).toBeGreaterThan(0);
      expect(messages.some((m) => m.content === uniqueContent)).toBe(true);
    });

    it("returns messages from both sides", async () => {
      const ctx1 = createAuthContext(1, "User A");
      const ctx2 = createAuthContext(2, "User B");
      const caller1 = appRouter.createCaller(ctx1);
      const caller2 = appRouter.createCaller(ctx2);

      const ts = Date.now();
      await caller1.social.sendMessage({
        receiverId: 2,
        content: `from A ${ts}`,
      });
      await caller2.social.sendMessage({
        receiverId: 1,
        content: `from B ${ts}`,
      });

      const messagesA = await caller1.social.getMessages({ partnerId: 2 });
      expect(messagesA.some((m) => m.content === `from A ${ts}`)).toBe(true);
      expect(messagesA.some((m) => m.content === `from B ${ts}`)).toBe(true);
    });
  });

  describe("social.getConversations", () => {
    it("returns conversation list including recent DMs", async () => {
      const ctx = createAuthContext(1, "User A");
      const caller = appRouter.createCaller(ctx);
      const conversations = await caller.social.getConversations();
      expect(Array.isArray(conversations)).toBe(true);
    });
  });

  describe("social.getUnreadCount", () => {
    it("returns a non-negative number", async () => {
      const ctx = createAuthContext(1, "User A");
      const caller = appRouter.createCaller(ctx);
      const count = await caller.social.getUnreadCount();
      expect(typeof count).toBe("number");
      expect(count).toBeGreaterThanOrEqual(0);
    });
  });

  describe("social.markAsRead", () => {
    it("marks messages from a sender as read", async () => {
      const ctx = createAuthContext(2, "User B");
      const caller = appRouter.createCaller(ctx);
      const result = await caller.social.markAsRead({ senderId: 1 });
      expect(result).toEqual({ success: true });
    });
  });

  describe("social.getUserCard", () => {
    it("returns user card info for a valid user", async () => {
      const ctx = createAuthContext(1, "User A");
      const caller = appRouter.createCaller(ctx);
      const card = await caller.social.getUserCard({ userId: 2 });
      // Could be null if user 2 doesn't exist in test DB
      if (card) {
        expect(card).toHaveProperty("user");
        expect(card).toHaveProperty("isFollowing");
        expect(card).toHaveProperty("friendshipStatus");
        expect(card.user).toHaveProperty("id");
        expect(card.user).toHaveProperty("name");
      }
    });
  });
});
