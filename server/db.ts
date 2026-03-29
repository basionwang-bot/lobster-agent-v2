import { eq, desc, and, sql, not } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { type InsertUser, users, classes, bears, conversations, messages, knowledgePoints, parentShareTokens, learningMaterials, generatedCourses, courseChapters, studentCourseProgress, chapterPages, pageQuestions, studentAnswers, examAnalyses, learningPathNodes, aiProviderConfigs, systemSettings, classrooms, classroomScenes, classroomMessages, studentClassroomProgress, userProfiles, followers, friendships, directMessages, roleQuotas, dailyUsageRecords, blogPosts, blogLikes, bearMoods, type InsertClass, type InsertBear, type InsertConversation, type InsertMessage, type InsertKnowledgePoint, type InsertParentShareToken, type InsertLearningMaterial, type InsertGeneratedCourse, type InsertCourseChapter, type InsertStudentCourseProgress, type InsertChapterPage, type InsertPageQuestion, type InsertStudentAnswer, type InsertExamAnalysis, type InsertLearningPathNode, type InsertAiProviderConfig, type AiProviderConfig, type SystemSetting, type InsertClassroom, type InsertClassroomScene, type InsertClassroomMessage, type InsertStudentClassroomProgress, type InsertUserProfile, type InsertFollower, type InsertFriendship, type InsertDirectMessage, type RoleQuota, type InsertRoleQuota, type DailyUsageRecord, type BlogPost, type InsertBlogPost, type BlogLike, type BearMood, type InsertBearMood, dailyCheckins, dailyCareActions, dailyChatExpLogs, type DailyCheckin, type DailyCareAction, type DailyChatExpLog, parentChildBindings, parentTasks, type ParentChildBinding, type InsertParentChildBinding, type ParentTask, type InsertParentTask } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== USER QUERIES ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
      displayId: user.displayId || `BEAR${Date.now().toString(36).toUpperCase()}`,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (user.username !== undefined) {
      values.username = user.username;
      updateSet.username = user.username;
    }
    if (user.passwordHash !== undefined) {
      values.passwordHash = user.passwordHash;
      updateSet.passwordHash = user.passwordHash;
    }
    if (user.classId !== undefined) {
      values.classId = user.classId;
      updateSet.classId = user.classId;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    // Auto-generate displayId for new users (will be updated with actual ID after insert)
    if (!values.displayId) {
      values.displayId = `BEAR${Date.now().toString(36).toUpperCase()}`;
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByUsername(username: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserChatDisabled(userId: number, disabled: boolean) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ isChatDisabled: disabled }).where(eq(users.id, userId));
}

export async function getAllStudents() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).where(not(eq(users.role, "admin")));
}

/** Get all students in a specific class */
export async function getStudentsByClassId(classId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).where(and(not(eq(users.role, "admin")), eq(users.classId, classId)));
}

// ==================== CLASS QUERIES ====================

export async function createClass(data: InsertClass) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(classes).values(data);
  return getClassByInviteCode(data.inviteCode);
}

export async function getClassByInviteCode(inviteCode: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(classes).where(eq(classes.inviteCode, inviteCode)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getClassById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(classes).where(eq(classes.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllClasses() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(classes).orderBy(desc(classes.createdAt));
}

export async function getClassesByCreator(createdBy: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(classes).where(eq(classes.createdBy, createdBy));
}

// ==================== BEAR QUERIES ====================

export async function createBear(data: InsertBear) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(bears).values(data);
  return getBearByUserId(data.userId);
}

export async function getBearByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(bears).where(eq(bears.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getBearById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(bears).where(eq(bears.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateBear(id: number, data: Partial<InsertBear>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(bears).set(data).where(eq(bears.id, id));
  return getBearById(id);
}

export async function getAllBears() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(bears).orderBy(desc(bears.experience));
}

export async function getTopBears(limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(bears).orderBy(desc(bears.experience)).limit(limit);
}

// ==================== CONVERSATION QUERIES ====================

export async function createConversation(data: InsertConversation) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(conversations).values(data);
  // Get the inserted ID
  const [inserted] = await db.select().from(conversations)
    .where(and(eq(conversations.userId, data.userId), eq(conversations.bearId, data.bearId)))
    .orderBy(desc(conversations.createdAt))
    .limit(1);
  return inserted;
}

export async function getConversationsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(conversations).where(eq(conversations.userId, userId)).orderBy(desc(conversations.updatedAt));
}

export async function getConversationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(conversations).where(eq(conversations.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateConversation(id: number, data: Partial<InsertConversation>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(conversations).set(data).where(eq(conversations.id, id));
}

export async function deleteConversation(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Delete messages first
  await db.delete(messages).where(eq(messages.conversationId, id));
  // Nullify knowledge points referencing this conversation
  await db.update(knowledgePoints)
    .set({ conversationId: null })
    .where(eq(knowledgePoints.conversationId, id));
  // Delete the conversation
  await db.delete(conversations).where(eq(conversations.id, id));
}

// ==================== MESSAGE QUERIES ====================

export async function createMessage(data: InsertMessage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(messages).values(data);
  // Update conversation message count
  await db.update(conversations)
    .set({ messageCount: sql`${conversations.messageCount} + 1` })
    .where(eq(conversations.id, data.conversationId));
}

export async function getMessagesByConversationId(conversationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
}

// ==================== KNOWLEDGE POINT QUERIES ====================

export async function createKnowledgePoint(data: InsertKnowledgePoint) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(knowledgePoints).values(data);
}

export async function getKnowledgePointsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(knowledgePoints)
    .where(eq(knowledgePoints.userId, userId))
    .orderBy(desc(knowledgePoints.lastMentionedAt));
}

export async function getKnowledgePointByNameAndUser(userId: number, name: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(knowledgePoints)
    .where(and(eq(knowledgePoints.userId, userId), eq(knowledgePoints.name, name)))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateKnowledgePoint(id: number, data: Partial<InsertKnowledgePoint>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(knowledgePoints).set(data).where(eq(knowledgePoints.id, id));
}

export async function getKnowledgePointStats(userId: number) {
  const db = await getDb();
  if (!db) return { total: 0, subjects: {} as Record<string, number>, avgMastery: 0 };
  const points = await db.select().from(knowledgePoints).where(eq(knowledgePoints.userId, userId));
  const subjects: Record<string, number> = {};
  let totalMastery = 0;
  for (const p of points) {
    subjects[p.subject] = (subjects[p.subject] || 0) + 1;
    totalMastery += p.mastery;
  }
  return {
    total: points.length,
    subjects,
    avgMastery: points.length > 0 ? Math.round(totalMastery / points.length) : 0,
  };
}

// ==================== DELETE QUERIES ====================

/**
 * Delete a user and all their related data (bears, conversations, messages)
 * This is a cascading delete operation
 */
export async function deleteUserAndRelatedData(userId: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    // Get all bears for this user
    const userBears = await db.select().from(bears).where(eq(bears.userId, userId));
    
    // Delete all messages for conversations belonging to this user's bears
    for (const bear of userBears) {
      const userConversations = await db
        .select()
        .from(conversations)
        .where(eq(conversations.bearId, bear.id));
      
      for (const conv of userConversations) {
        // @ts-ignore - drizzle delete method
        await db.delete(messages).where(eq(messages.conversationId, conv.id));
      }
      
      // Delete all conversations for this bear
      // @ts-ignore - drizzle delete method
      await db.delete(conversations).where(eq(conversations.bearId, bear.id));
    }
    
    // Delete all bears for this user
    // @ts-ignore - drizzle delete method
    await db.delete(bears).where(eq(bears.userId, userId));
    
    // Delete the user
    // @ts-ignore - drizzle delete method
    await db.delete(users).where(eq(users.id, userId));
    
    return { success: true };
  } catch (error) {
    console.error("[Database] Error deleting user:", error);
    throw error;
  }
}

// ==================== PARENT SHARE TOKEN QUERIES ====================

export async function createParentShareToken(data: InsertParentShareToken) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(parentShareTokens).values(data);
  return getParentShareTokenByToken(data.token);
}

export async function getParentShareTokenByToken(token: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(parentShareTokens)
    .where(and(eq(parentShareTokens.token, token), eq(parentShareTokens.isActive, 1)))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getParentShareTokensByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(parentShareTokens)
    .where(eq(parentShareTokens.userId, userId))
    .orderBy(desc(parentShareTokens.createdAt));
}

export async function incrementShareTokenViewCount(token: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(parentShareTokens)
    .set({
      viewCount: sql`${parentShareTokens.viewCount} + 1`,
      lastViewedAt: new Date(),
    })
    .where(eq(parentShareTokens.token, token));
}

export async function deactivateShareToken(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(parentShareTokens)
    .set({ isActive: 0 })
    .where(eq(parentShareTokens.id, id));
}

/** Get recent conversation summaries for a user (last N conversations with message previews) */
export async function getRecentConversationSummaries(userId: number, limit: number = 10) {
  const db = await getDb();
  if (!db) return [];
  const convs = await db.select().from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt))
    .limit(limit);

  const summaries = await Promise.all(convs.map(async (conv) => {
    // Get first and last few messages for summary
    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, conv.id))
      .orderBy(messages.createdAt);
    
    // Build a brief summary from the messages
    const userMessages = msgs.filter(m => m.role === "user").map(m => m.content);
    const topicPreview = userMessages.slice(0, 3).join("；").slice(0, 200);
    
    return {
      id: conv.id,
      title: conv.title,
      messageCount: conv.messageCount,
      topicPreview: topicPreview || "暂无内容",
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
    };
  }));

  return summaries;
}

// ==================== LEARNING TIME TRACKING ====================

/** Update conversation timing when a message is sent */
export async function updateConversationTiming(conversationId: number) {
  const db = await getDb();
  if (!db) return;
  const conv = await getConversationById(conversationId);
  if (!conv) return;

  const now = new Date();
  const updates: Record<string, any> = { endedAt: now };

  if (!conv.startedAt) {
    updates.startedAt = now;
    updates.durationMinutes = 0;
  } else {
    const startMs = new Date(conv.startedAt).getTime();
    const endMs = now.getTime();
    updates.durationMinutes = Math.max(0, Math.round((endMs - startMs) / 60000));
  }

  await db.update(conversations).set(updates).where(eq(conversations.id, conversationId));
}

/** Get total learning time for a user (in minutes) */
export async function getUserLearningTime(userId: number) {
  const db = await getDb();
  if (!db) return { totalMinutes: 0, todayMinutes: 0, weekMinutes: 0, conversationCount: 0 };

  const convs = await db.select().from(conversations).where(eq(conversations.userId, userId));

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

  let totalMinutes = 0;
  let todayMinutes = 0;
  let weekMinutes = 0;

  for (const c of convs) {
    const dur = c.durationMinutes || 0;
    totalMinutes += dur;
    if (c.startedAt) {
      const start = new Date(c.startedAt);
      if (start >= todayStart) todayMinutes += dur;
      if (start >= weekStart) weekMinutes += dur;
    }
  }

  return { totalMinutes, todayMinutes, weekMinutes, conversationCount: convs.length };
}

/** Check how many share tokens a user has created today */
export async function getUserDailyReportCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const tokens = await db.select().from(parentShareTokens)
    .where(eq(parentShareTokens.userId, userId));

  return tokens.filter(t => new Date(t.createdAt) >= todayStart).length;
}

// ==================== CLASS ANALYTICS QUERIES ====================

/** Get detailed analytics for a specific class */
export async function getClassAnalytics(classId: number) {
  const db = await getDb();
  if (!db) return null;

  const students = await db.select().from(users)
    .where(and(not(eq(users.role, "admin")), eq(users.classId, classId)));

  if (students.length === 0) {
    return {
      studentCount: 0,
      bearCount: 0,
      totalConversations: 0,
      totalMessages: 0,
      totalKnowledgePoints: 0,
      avgExperience: 0,
      avgMastery: 0,
      activeStudents7d: 0,
      subjectDistribution: {} as Record<string, number>,
      tierDistribution: {} as Record<string, number>,
      studentDetails: [] as any[],
    };
  }

  const studentIds = students.map(s => s.id);
  let bearCount = 0;
  let totalConversations = 0;
  let totalMessages = 0;
  let totalKnowledgePoints = 0;
  let totalExperience = 0;
  let totalMastery = 0;
  let masteryCount = 0;
  let activeStudents7d = 0;
  const subjectDistribution: Record<string, number> = {};
  const tierDistribution: Record<string, number> = {};
  const studentDetails: any[] = [];
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  for (const student of students) {
    const bear = await db.select().from(bears).where(eq(bears.userId, student.id)).limit(1);
    const convs = await db.select().from(conversations).where(eq(conversations.userId, student.id));
    const kps = await db.select().from(knowledgePoints).where(eq(knowledgePoints.userId, student.id));

    const studentBear = bear[0] || null;
    const convCount = convs.length;
    const msgCount = convs.reduce((sum, c) => sum + (c.messageCount || 0), 0);
    const kpCount = kps.length;

    if (studentBear) {
      bearCount++;
      totalExperience += studentBear.experience || 0;
      const tier = studentBear.tier || "bronze";
      tierDistribution[tier] = (tierDistribution[tier] || 0) + 1;
    }

    totalConversations += convCount;
    totalMessages += msgCount;
    totalKnowledgePoints += kpCount;

    for (const kp of kps) {
      subjectDistribution[kp.subject] = (subjectDistribution[kp.subject] || 0) + 1;
      totalMastery += kp.mastery;
      masteryCount++;
    }

    // Check if active in last 7 days
    if (student.lastSignedIn && new Date(student.lastSignedIn) > sevenDaysAgo) {
      activeStudents7d++;
    }

      // Calculate learning time for this student
      const learningMinutes = convs.reduce((sum, c) => sum + (c.durationMinutes || 0), 0);

      studentDetails.push({
        id: student.id,
        name: student.name || student.username || "未知",
        username: student.username,
        bearName: studentBear?.bearName || null,
        bearType: studentBear?.bearType || null,
        tier: studentBear?.tier || null,
        level: studentBear?.level || 0,
        experience: studentBear?.experience || 0,
        totalChats: studentBear?.totalChats || 0,
        conversationCount: convCount,
        messageCount: msgCount,
        knowledgePointCount: kpCount,
        learningMinutes,
        lastSignedIn: student.lastSignedIn,
      });
  }

  const totalLearningMinutes = studentDetails.reduce((sum: number, s: any) => sum + (s.learningMinutes || 0), 0);

  return {
    studentCount: students.length,
    bearCount,
    totalConversations,
    totalMessages,
    totalKnowledgePoints,
    totalLearningMinutes,
    avgExperience: bearCount > 0 ? Math.round(totalExperience / bearCount) : 0,
    avgMastery: masteryCount > 0 ? Math.round(totalMastery / masteryCount) : 0,
    activeStudents7d,
    subjectDistribution,
    tierDistribution,
    studentDetails,
  };
}

/** Get analytics for all classes (overview) */
export async function getAllClassesAnalytics() {
  const db = await getDb();
  if (!db) return [];

  const allClasses = await db.select().from(classes).orderBy(desc(classes.createdAt));
  const result = [];

  for (const cls of allClasses) {
    const students = await db.select().from(users)
      .where(and(not(eq(users.role, "admin")), eq(users.classId, cls.id)));
    
    let totalExp = 0;
    let bearCount = 0;
    let totalConvs = 0;
    let totalKps = 0;
    let activeCount = 0;
    let totalLearningMinutes = 0;
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    for (const s of students) {
      const bear = await db.select().from(bears).where(eq(bears.userId, s.id)).limit(1);
      const convs = await db.select().from(conversations).where(eq(conversations.userId, s.id));
      const kps = await db.select().from(knowledgePoints).where(eq(knowledgePoints.userId, s.id));
      
      if (bear[0]) {
        bearCount++;
        totalExp += bear[0].experience || 0;
      }
      totalConvs += convs.length;
      totalKps += kps.length;
      totalLearningMinutes += convs.reduce((sum, c) => sum + (c.durationMinutes || 0), 0);
      if (s.lastSignedIn && new Date(s.lastSignedIn) > sevenDaysAgo) {
        activeCount++;
      }
    }

    result.push({
      classId: cls.id,
      className: cls.name,
      inviteCode: cls.inviteCode,
      studentCount: students.length,
      bearCount,
      avgExperience: bearCount > 0 ? Math.round(totalExp / bearCount) : 0,
      totalConversations: totalConvs,
      totalKnowledgePoints: totalKps,
      totalLearningMinutes,
      activeStudents7d: activeCount,
    });
  }

  return result;
}


// ==================== LEARNING MATERIALS QUERIES ====================

export async function createLearningMaterial(data: InsertLearningMaterial) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(learningMaterials).values(data);
  const id = result[0].insertId;
  return { id, ...data };
}

export async function getLearningMaterialById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(learningMaterials).where(eq(learningMaterials.id, id));
  return rows[0];
}

export async function listLearningMaterials() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(learningMaterials).orderBy(desc(learningMaterials.createdAt));
}

export async function listPublishedMaterials() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(learningMaterials)
    .where(eq(learningMaterials.isPublished, true))
    .orderBy(desc(learningMaterials.createdAt));
}

export async function updateLearningMaterial(id: number, data: Partial<InsertLearningMaterial>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(learningMaterials).set(data).where(eq(learningMaterials.id, id));
}

export async function deleteLearningMaterial(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Also delete related courses and chapters
  const courses = await db.select({ id: generatedCourses.id }).from(generatedCourses)
    .where(eq(generatedCourses.materialId, id));
  for (const course of courses) {
    await db.delete(courseChapters).where(eq(courseChapters.courseId, course.id));
    await db.delete(studentCourseProgress).where(eq(studentCourseProgress.courseId, course.id));
  }
  await db.delete(generatedCourses).where(eq(generatedCourses.materialId, id));
  await db.delete(learningMaterials).where(eq(learningMaterials.id, id));
}

// ==================== GENERATED COURSES QUERIES ====================

export async function createGeneratedCourse(data: InsertGeneratedCourse) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(generatedCourses).values(data);
  const id = result[0].insertId;
  return { id, ...data };
}

export async function getGeneratedCourseById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(generatedCourses).where(eq(generatedCourses.id, id));
  return rows[0];
}

export async function listCoursesByMaterialId(materialId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(generatedCourses)
    .where(eq(generatedCourses.materialId, materialId))
    .orderBy(desc(generatedCourses.createdAt));
}

export async function listPublishedCourses() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(generatedCourses)
    .where(eq(generatedCourses.status, "published"))
    .orderBy(desc(generatedCourses.createdAt));
}

export async function updateGeneratedCourse(id: number, data: Partial<InsertGeneratedCourse>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(generatedCourses).set(data).where(eq(generatedCourses.id, id));
}

export async function deleteGeneratedCourse(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(courseChapters).where(eq(courseChapters.courseId, id));
  await db.delete(studentCourseProgress).where(eq(studentCourseProgress.courseId, id));
  await db.delete(generatedCourses).where(eq(generatedCourses.id, id));
}

// ==================== COURSE CHAPTERS QUERIES ====================

export async function createCourseChapter(data: InsertCourseChapter) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(courseChapters).values(data);
  const id = result[0].insertId;
  return { id, ...data };
}

export async function getChaptersByCourseId(courseId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(courseChapters)
    .where(eq(courseChapters.courseId, courseId))
    .orderBy(courseChapters.chapterIndex);
}

export async function getCourseChapterById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(courseChapters).where(eq(courseChapters.id, id));
  return rows[0];
}

export async function updateCourseChapter(id: number, data: Partial<InsertCourseChapter>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(courseChapters).set(data).where(eq(courseChapters.id, id));
}

// ==================== STUDENT COURSE PROGRESS QUERIES ====================

export async function getOrCreateProgress(userId: number, courseId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await db.select().from(studentCourseProgress)
    .where(and(
      eq(studentCourseProgress.userId, userId),
      eq(studentCourseProgress.courseId, courseId)
    ));
  if (existing[0]) return existing[0];
  const result = await db.insert(studentCourseProgress).values({ userId, courseId });
  return { id: result[0].insertId, userId, courseId, lastCompletedChapter: 0, timeSpentMinutes: 0, status: "not_started" as const, startedAt: null, completedAt: null, createdAt: new Date(), updatedAt: new Date() };
}

export async function updateCourseProgress(id: number, data: Partial<InsertStudentCourseProgress>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(studentCourseProgress).set(data).where(eq(studentCourseProgress.id, id));
}

export async function getStudentCourseProgressList(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studentCourseProgress)
    .where(eq(studentCourseProgress.userId, userId));
}


// ==================== CHAPTER PAGES QUERIES ====================

export async function createChapterPage(data: InsertChapterPage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(chapterPages).values(data);
  return { id: result[0].insertId, ...data };
}

export async function createChapterPagesBatch(dataList: InsertChapterPage[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (dataList.length === 0) return [];
  await db.insert(chapterPages).values(dataList);
  // Return the pages for this chapter
  return db.select().from(chapterPages)
    .where(eq(chapterPages.chapterId, dataList[0].chapterId))
    .orderBy(chapterPages.pageIndex);
}

export async function getPagesByChapterId(chapterId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(chapterPages)
    .where(eq(chapterPages.chapterId, chapterId))
    .orderBy(chapterPages.pageIndex);
}

export async function getChapterPageById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(chapterPages).where(eq(chapterPages.id, id));
  return rows[0];
}

export async function updateChapterPage(id: number, data: Partial<InsertChapterPage>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(chapterPages).set(data).where(eq(chapterPages.id, id));
}

export async function deletePagesByChapterId(chapterId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // First delete questions for all pages of this chapter
  const pages = await db.select({ id: chapterPages.id }).from(chapterPages)
    .where(eq(chapterPages.chapterId, chapterId));
  for (const page of pages) {
    await db.delete(pageQuestions).where(eq(pageQuestions.pageId, page.id));
  }
  await db.delete(chapterPages).where(eq(chapterPages.chapterId, chapterId));
}

// ==================== PAGE QUESTIONS QUERIES ====================

export async function createPageQuestionsBatch(dataList: InsertPageQuestion[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (dataList.length === 0) return [];
  await db.insert(pageQuestions).values(dataList);
  return db.select().from(pageQuestions)
    .where(eq(pageQuestions.pageId, dataList[0].pageId))
    .orderBy(pageQuestions.questionIndex);
}

export async function getQuestionsByPageId(pageId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(pageQuestions)
    .where(eq(pageQuestions.pageId, pageId))
    .orderBy(pageQuestions.questionIndex);
}

export async function getQuestionById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(pageQuestions).where(eq(pageQuestions.id, id));
  return rows[0];
}

// ==================== STUDENT ANSWERS QUERIES ====================

export async function createStudentAnswer(data: InsertStudentAnswer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(studentAnswers).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getStudentAnswersForPage(userId: number, pageId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studentAnswers)
    .where(and(
      eq(studentAnswers.userId, userId),
      eq(studentAnswers.pageId, pageId)
    ))
    .orderBy(desc(studentAnswers.createdAt));
}

export async function getStudentAnswersForChapter(userId: number, chapterId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studentAnswers)
    .where(and(
      eq(studentAnswers.userId, userId),
      eq(studentAnswers.chapterId, chapterId)
    ))
    .orderBy(studentAnswers.createdAt);
}

export async function getStudentAnswersForCourse(userId: number, courseId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studentAnswers)
    .where(and(
      eq(studentAnswers.userId, userId),
      eq(studentAnswers.courseId, courseId)
    ))
    .orderBy(studentAnswers.createdAt);
}

/**
 * Check if a student has passed all questions on a page (all correct on latest attempt).
 */
export async function hasStudentPassedPage(userId: number, pageId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  
  // Get all questions for this page
  const questions = await db.select({ id: pageQuestions.id }).from(pageQuestions)
    .where(eq(pageQuestions.pageId, pageId));
  
  if (questions.length === 0) return true; // No questions = auto-pass
  
  // For each question, check if the student has at least one correct answer
  for (const q of questions) {
    const correctAnswers = await db.select().from(studentAnswers)
      .where(and(
        eq(studentAnswers.userId, userId),
        eq(studentAnswers.questionId, q.id),
        eq(studentAnswers.isCorrect, true)
      ))
      .limit(1);
    if (correctAnswers.length === 0) return false;
  }
  
  return true;
}

/**
 * Check if a student has passed all pages in a chapter.
 */
export async function hasStudentPassedChapter(userId: number, chapterId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  
  const pages = await db.select({ id: chapterPages.id }).from(chapterPages)
    .where(eq(chapterPages.chapterId, chapterId));
  
  if (pages.length === 0) return true;
  
  for (const page of pages) {
    const passed = await hasStudentPassedPage(userId, page.id);
    if (!passed) return false;
  }
  
  return true;
}

/**
 * Get the student's progress summary for a chapter (which pages are passed).
 */
export async function getChapterPageProgress(userId: number, chapterId: number) {
  const db = await getDb();
  if (!db) return { totalPages: 0, passedPages: 0, pageStatuses: [] as { pageId: number; pageIndex: number; passed: boolean }[] };
  
  const pages = await db.select().from(chapterPages)
    .where(eq(chapterPages.chapterId, chapterId))
    .orderBy(chapterPages.pageIndex);
  
  const pageStatuses: { pageId: number; pageIndex: number; passed: boolean }[] = [];
  let passedPages = 0;
  
  for (const page of pages) {
    const passed = await hasStudentPassedPage(userId, page.id);
    pageStatuses.push({ pageId: page.id, pageIndex: page.pageIndex, passed });
    if (passed) passedPages++;
  }
  
  return { totalPages: pages.length, passedPages, pageStatuses };
}

// ==================== EXAM ANALYSIS QUERIES ====================

export async function createExamAnalysis(data: InsertExamAnalysis) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(examAnalyses).values(data).$returningId();
  return { id: result.id, ...data };
}

export async function getExamAnalysisById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(examAnalyses).where(eq(examAnalyses.id, id));
  return rows[0] || undefined;
}

export async function listExamAnalysesByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(examAnalyses)
    .where(eq(examAnalyses.userId, userId))
    .orderBy(desc(examAnalyses.createdAt));
}

export async function updateExamAnalysis(id: number, data: Partial<InsertExamAnalysis>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(examAnalyses).set(data).where(eq(examAnalyses.id, id));
}

export async function deleteExamAnalysis(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Delete associated learning path nodes first
  await db.delete(learningPathNodes).where(eq(learningPathNodes.examAnalysisId, id));
  await db.delete(examAnalyses).where(eq(examAnalyses.id, id));
}

// ==================== LEARNING PATH NODE QUERIES ====================

export async function createLearningPathNodesBatch(dataList: InsertLearningPathNode[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (dataList.length === 0) return [];
  const results = await db.insert(learningPathNodes).values(dataList).$returningId();
  return dataList.map((d, i) => ({ id: results[i].id, ...d }));
}

export async function getLearningPathNodesByAnalysisId(examAnalysisId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(learningPathNodes)
    .where(eq(learningPathNodes.examAnalysisId, examAnalysisId))
    .orderBy(learningPathNodes.phaseIndex, learningPathNodes.nodeIndex);
}

export async function updateLearningPathNode(id: number, data: Partial<InsertLearningPathNode>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(learningPathNodes).set(data).where(eq(learningPathNodes.id, id));
}

export async function getLearningPathNodeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(learningPathNodes).where(eq(learningPathNodes.id, id));
  return rows[0] || undefined;
}

// ==================== EXAM SHARE QUERIES ====================

export async function getExamAnalysisByShareToken(shareToken: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(examAnalyses).where(eq(examAnalyses.shareToken, shareToken)).limit(1);
  return rows[0] ?? null;
}

export async function setExamShareToken(id: number, shareToken: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(examAnalyses).set({ shareToken }).where(eq(examAnalyses.id, id));
}


// ==================== AI PROVIDER CONFIG QUERIES ====================

export async function getAllAiProviderConfigs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(aiProviderConfigs).orderBy(aiProviderConfigs.category, aiProviderConfigs.createdAt);
}

export async function getAiProviderConfigsByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(aiProviderConfigs)
    .where(eq(aiProviderConfigs.category, category as any))
    .orderBy(aiProviderConfigs.createdAt);
}

export async function getAiProviderConfigById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(aiProviderConfigs).where(eq(aiProviderConfigs.id, id));
  return rows[0] || undefined;
}

export async function getDefaultAiProviderConfig(category: string) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(aiProviderConfigs)
    .where(and(
      eq(aiProviderConfigs.category, category as any),
      eq(aiProviderConfigs.isDefault, true),
      eq(aiProviderConfigs.isActive, true),
    ));
  return rows[0] || undefined;
}

export async function createAiProviderConfig(data: InsertAiProviderConfig) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(aiProviderConfigs).values(data);
  return result[0].insertId;
}

export async function updateAiProviderConfig(id: number, data: Partial<InsertAiProviderConfig>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(aiProviderConfigs).set(data).where(eq(aiProviderConfigs.id, id));
}

export async function deleteAiProviderConfig(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(aiProviderConfigs).where(eq(aiProviderConfigs.id, id));
}

/** Clear isDefault for all providers in a category, then set the specified one as default */
export async function setDefaultAiProvider(id: number, category: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Clear all defaults in the category
  await db.update(aiProviderConfigs)
    .set({ isDefault: false })
    .where(eq(aiProviderConfigs.category, category as any));
  // Set the new default
  await db.update(aiProviderConfigs)
    .set({ isDefault: true })
    .where(eq(aiProviderConfigs.id, id));
}

export async function updateAiProviderTestResult(id: number, success: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(aiProviderConfigs)
    .set({ lastTestResult: success, lastTestedAt: new Date() })
    .where(eq(aiProviderConfigs.id, id));
}

// ==================== SYSTEM SETTINGS QUERIES ====================

export async function getSystemSetting(key: string): Promise<SystemSetting | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(systemSettings).where(eq(systemSettings.settingKey, key));
  return rows[0] || null;
}

export async function upsertSystemSetting(key: string, value: string, description?: string, updatedBy?: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(systemSettings)
    .values({ settingKey: key, settingValue: value, description: description || null, updatedBy: updatedBy || null })
    .onDuplicateKeyUpdate({ set: { settingValue: value, updatedBy: updatedBy || null } });
}

export async function getAllSystemSettings(): Promise<SystemSetting[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(systemSettings);
}


// ==================== INTERACTIVE CLASSROOM QUERIES ====================

export async function createClassroom(data: InsertClassroom) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(classrooms).values(data);
  return result.insertId;
}

export async function getClassroomById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(classrooms).where(eq(classrooms.id, id));
  return row || null;
}

export async function getClassroomsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(classrooms)
    .where(eq(classrooms.userId, userId))
    .orderBy(desc(classrooms.createdAt));
}

export async function updateClassroom(id: number, data: Partial<InsertClassroom>) {
  const db = await getDb();
  if (!db) return;
  await db.update(classrooms).set(data).where(eq(classrooms.id, id));
}

export async function deleteClassroom(id: number) {
  const db = await getDb();
  if (!db) return;
  // Delete related data first
  await db.delete(classroomMessages).where(eq(classroomMessages.classroomId, id));
  await db.delete(classroomScenes).where(eq(classroomScenes.classroomId, id));
  await db.delete(studentClassroomProgress).where(eq(studentClassroomProgress.classroomId, id));
  await db.delete(classrooms).where(eq(classrooms.id, id));
}

// ─── Classroom Scenes ─────────────────────────────────────────────────

export async function insertClassroomScenes(scenes: InsertClassroomScene[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (scenes.length === 0) return;
  await db.insert(classroomScenes).values(scenes);
}

export async function getClassroomScenes(classroomId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(classroomScenes)
    .where(eq(classroomScenes.classroomId, classroomId))
    .orderBy(classroomScenes.sceneIndex);
}

export async function updateClassroomScene(id: number, data: Partial<InsertClassroomScene>) {
  const db = await getDb();
  if (!db) return;
  await db.update(classroomScenes).set(data).where(eq(classroomScenes.id, id));
}

// ─── Classroom Messages ───────────────────────────────────────────────

export async function insertClassroomMessage(data: InsertClassroomMessage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(classroomMessages).values(data);
  return result.insertId;
}

export async function getClassroomMessagesByScene(classroomId: number, sceneId?: number) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(classroomMessages.classroomId, classroomId)];
  if (sceneId !== undefined) {
    conditions.push(eq(classroomMessages.sceneId, sceneId));
  }
  return db.select().from(classroomMessages)
    .where(and(...conditions))
    .orderBy(classroomMessages.createdAt);
}

// ─── Student Classroom Progress ───────────────────────────────────────

export async function getOrCreateClassroomProgress(userId: number, classroomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const [existing] = await db.select().from(studentClassroomProgress)
    .where(and(
      eq(studentClassroomProgress.userId, userId),
      eq(studentClassroomProgress.classroomId, classroomId),
    ));
  
  if (existing) return existing;
  
  const [result] = await db.insert(studentClassroomProgress).values({
    userId,
    classroomId,
    currentSceneIndex: 0,
    timeSpentSeconds: 0,
    status: "not_started",
  });
  
  const [created] = await db.select().from(studentClassroomProgress)
    .where(eq(studentClassroomProgress.id, result.insertId));
  return created;
}

export async function updateClassroomProgress(id: number, data: Partial<InsertStudentClassroomProgress>) {
  const db = await getDb();
  if (!db) return;
  await db.update(studentClassroomProgress).set(data).where(eq(studentClassroomProgress.id, id));
}


// ═══════════════════════════════════════════════════════════════════════
// SOCIAL SYSTEM — User Profiles, Followers, Friendships, Direct Messages
// ═══════════════════════════════════════════════════════════════════════

// ─── User Profiles ───────────────────────────────────────────────────

export async function getOrCreateProfile(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const existing = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
  if (existing.length > 0) return existing[0];
  await db.insert(userProfiles).values({ userId });
  const created = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
  return created[0] || null;
}

export async function updateProfile(userId: number, data: { emoji?: string; bio?: string }) {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
  if (existing.length === 0) {
    await db.insert(userProfiles).values({ userId, ...data });
  } else {
    await db.update(userProfiles).set(data).where(eq(userProfiles.userId, userId));
  }
}

export async function getProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
  return result[0] || null;
}

// ─── Followers ───────────────────────────────────────────────────────

export async function followUser(followerId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  // Check if already following
  const existing = await db.select().from(followers)
    .where(and(eq(followers.userId, userId), eq(followers.followerId, followerId)))
    .limit(1);
  if (existing.length > 0) return; // Already following

  await db.insert(followers).values({ userId, followerId });
  // Update cached counts
  await db.update(userProfiles).set({
    followerCount: sql`${userProfiles.followerCount} + 1`,
  }).where(eq(userProfiles.userId, userId));
  await db.update(userProfiles).set({
    followingCount: sql`${userProfiles.followingCount} + 1`,
  }).where(eq(userProfiles.userId, followerId));
}

export async function unfollowUser(followerId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(followers)
    .where(and(eq(followers.userId, userId), eq(followers.followerId, followerId)))
    .limit(1);
  if (existing.length === 0) return; // Not following

  await db.delete(followers).where(
    and(eq(followers.userId, userId), eq(followers.followerId, followerId))
  );
  // Update cached counts
  await db.update(userProfiles).set({
    followerCount: sql`GREATEST(${userProfiles.followerCount} - 1, 0)`,
  }).where(eq(userProfiles.userId, userId));
  await db.update(userProfiles).set({
    followingCount: sql`GREATEST(${userProfiles.followingCount} - 1, 0)`,
  }).where(eq(userProfiles.userId, followerId));
}

export async function isFollowing(followerId: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const result = await db.select().from(followers)
    .where(and(eq(followers.userId, userId), eq(followers.followerId, followerId)))
    .limit(1);
  return result.length > 0;
}

export async function getFollowers(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: followers.id,
    followerId: followers.followerId,
    followerName: users.name,
    followerUsername: users.username,
    createdAt: followers.createdAt,
  }).from(followers)
    .innerJoin(users, eq(followers.followerId, users.id))
    .where(eq(followers.userId, userId))
    .orderBy(desc(followers.createdAt));
}

export async function getFollowing(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: followers.id,
    userId: followers.userId,
    userName: users.name,
    userUsername: users.username,
    createdAt: followers.createdAt,
  }).from(followers)
    .innerJoin(users, eq(followers.userId, users.id))
    .where(eq(followers.followerId, userId))
    .orderBy(desc(followers.createdAt));
}

// ─── Friendships ─────────────────────────────────────────────────────

export async function sendFriendRequest(userId: number, friendId: number) {
  const db = await getDb();
  if (!db) return null;
  // Check if request already exists (either direction)
  const existing = await db.select().from(friendships)
    .where(
      sql`(${friendships.userId} = ${userId} AND ${friendships.friendId} = ${friendId})
       OR (${friendships.userId} = ${friendId} AND ${friendships.friendId} = ${userId})`
    )
    .limit(1);
  if (existing.length > 0) return existing[0]; // Already exists

  const result = await db.insert(friendships).values({ userId, friendId, status: "pending" });
  return { id: Number(result[0].insertId), userId, friendId, status: "pending" as const };
}

export async function acceptFriendRequest(requestId: number, acceptingUserId: number) {
  const db = await getDb();
  if (!db) return false;
  // Verify the request is addressed to this user
  const request = await db.select().from(friendships).where(eq(friendships.id, requestId)).limit(1);
  if (request.length === 0 || request[0].friendId !== acceptingUserId || request[0].status !== "pending") {
    return false;
  }
  await db.update(friendships).set({ status: "accepted" }).where(eq(friendships.id, requestId));
  // Update cached friend counts for both users
  const senderId = request[0].userId;
  await db.update(userProfiles).set({
    friendCount: sql`${userProfiles.friendCount} + 1`,
  }).where(eq(userProfiles.userId, senderId));
  await db.update(userProfiles).set({
    friendCount: sql`${userProfiles.friendCount} + 1`,
  }).where(eq(userProfiles.userId, acceptingUserId));
  return true;
}

export async function rejectFriendRequest(requestId: number, rejectingUserId: number) {
  const db = await getDb();
  if (!db) return false;
  const request = await db.select().from(friendships).where(eq(friendships.id, requestId)).limit(1);
  if (request.length === 0 || request[0].friendId !== rejectingUserId || request[0].status !== "pending") {
    return false;
  }
  await db.delete(friendships).where(eq(friendships.id, requestId));
  return true;
}

export async function removeFriend(userId: number, friendId: number) {
  const db = await getDb();
  if (!db) return false;
  const result = await db.delete(friendships).where(
    sql`((${friendships.userId} = ${userId} AND ${friendships.friendId} = ${friendId})
      OR (${friendships.userId} = ${friendId} AND ${friendships.friendId} = ${userId}))
      AND ${friendships.status} = 'accepted'`
  );
  if (!result[0].affectedRows) return false;
  // Update cached friend counts
  await db.update(userProfiles).set({
    friendCount: sql`GREATEST(${userProfiles.friendCount} - 1, 0)`,
  }).where(eq(userProfiles.userId, userId));
  await db.update(userProfiles).set({
    friendCount: sql`GREATEST(${userProfiles.friendCount} - 1, 0)`,
  }).where(eq(userProfiles.userId, friendId));
  return true;
}

export async function getFriendsList(userId: number) {
  const db = await getDb();
  if (!db) return [];
  // Friends where user is either userId or friendId
  const results = await db.select({
    friendshipId: friendships.id,
    friendUserId: friendships.userId,
    friendFriendId: friendships.friendId,
    status: friendships.status,
    createdAt: friendships.createdAt,
  }).from(friendships)
    .where(
      and(
        sql`(${friendships.userId} = ${userId} OR ${friendships.friendId} = ${userId})`,
        eq(friendships.status, "accepted")
      )
    )
    .orderBy(desc(friendships.createdAt));

  // Resolve friend user IDs
  const friendUserIds = results.map(r => r.friendUserId === userId ? r.friendFriendId : r.friendUserId);
  if (friendUserIds.length === 0) return [];

  const friendUsers = await db.select({
    id: users.id,
    name: users.name,
    username: users.username,
  }).from(users).where(sql`${users.id} IN (${sql.join(friendUserIds.map(id => sql`${id}`), sql`, `)})`);

  return results.map(r => {
    const fId = r.friendUserId === userId ? r.friendFriendId : r.friendUserId;
    const fUser = friendUsers.find(u => u.id === fId);
    return {
      friendshipId: r.friendshipId,
      friendId: fId,
      friendName: fUser?.name || fUser?.username || "未知用户",
      friendUsername: fUser?.username,
      createdAt: r.createdAt,
    };
  });
}

export async function getPendingFriendRequests(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: friendships.id,
    userId: friendships.userId,
    senderName: users.name,
    senderUsername: users.username,
    createdAt: friendships.createdAt,
  }).from(friendships)
    .innerJoin(users, eq(friendships.userId, users.id))
    .where(and(eq(friendships.friendId, userId), eq(friendships.status, "pending")))
    .orderBy(desc(friendships.createdAt));
}

export async function getFriendshipStatus(userId: number, otherUserId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(friendships)
    .where(
      sql`(${friendships.userId} = ${userId} AND ${friendships.friendId} = ${otherUserId})
       OR (${friendships.userId} = ${otherUserId} AND ${friendships.friendId} = ${userId})`
    )
    .limit(1);
  return result[0] || null;
}

// ─── Direct Messages ─────────────────────────────────────────────────

export async function sendDirectMessage(senderId: number, receiverId: number, content: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(directMessages).values({ senderId, receiverId, content });
  return { id: Number(result[0].insertId), senderId, receiverId, content };
}

export async function getDirectMessages(userId1: number, userId2: number, limit: number = 50, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(directMessages)
    .where(
      sql`(${directMessages.senderId} = ${userId1} AND ${directMessages.receiverId} = ${userId2})
       OR (${directMessages.senderId} = ${userId2} AND ${directMessages.receiverId} = ${userId1})`
    )
    .orderBy(desc(directMessages.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function markMessagesAsRead(receiverId: number, senderId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(directMessages).set({ isRead: true, readAt: new Date() })
    .where(
      and(
        eq(directMessages.senderId, senderId),
        eq(directMessages.receiverId, receiverId),
        eq(directMessages.isRead, false)
      )
    );
}

export async function getUnreadMessageCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({
    count: sql<number>`COUNT(*)`,
  }).from(directMessages)
    .where(and(eq(directMessages.receiverId, userId), eq(directMessages.isRead, false)));
  return result[0]?.count || 0;
}

export async function getUnreadCountBySender(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    senderId: directMessages.senderId,
    count: sql<number>`COUNT(*)`,
  }).from(directMessages)
    .where(and(eq(directMessages.receiverId, userId), eq(directMessages.isRead, false)))
    .groupBy(directMessages.senderId);
}

export async function getConversationList(userId: number) {
  const db = await getDb();
  if (!db) return [];
  // Get the latest message for each conversation partner
  const rawMessages = await db.select().from(directMessages)
    .where(sql`${directMessages.senderId} = ${userId} OR ${directMessages.receiverId} = ${userId}`)
    .orderBy(desc(directMessages.createdAt));

  // Group by conversation partner
  const partnerMap = new Map<number, typeof rawMessages[0]>();
  for (const msg of rawMessages) {
    const partnerId = msg.senderId === userId ? msg.receiverId : msg.senderId;
    if (!partnerMap.has(partnerId)) {
      partnerMap.set(partnerId, msg);
    }
  }

  // Get partner info
  const partnerIds = Array.from(partnerMap.keys());
  if (partnerIds.length === 0) return [];

  const partners = await db.select({
    id: users.id,
    name: users.name,
    username: users.username,
  }).from(users).where(sql`${users.id} IN (${sql.join(partnerIds.map(id => sql`${id}`), sql`, `)})`);

  // Get unread counts
  const unreadCounts = await getUnreadCountBySender(userId);
  const unreadMap = new Map(unreadCounts.map(u => [u.senderId, u.count]));

  return partnerIds.map(partnerId => {
    const lastMsg = partnerMap.get(partnerId)!;
    const partner = partners.find(p => p.id === partnerId);
    return {
      partnerId,
      partnerName: partner?.name || partner?.username || "未知用户",
      partnerUsername: partner?.username,
      lastMessage: lastMsg.content.slice(0, 100),
      lastMessageAt: lastMsg.createdAt,
      unreadCount: unreadMap.get(partnerId) || 0,
      isLastMessageMine: lastMsg.senderId === userId,
    };
  }).sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
}

// ─── Leaderboards ────────────────────────────────────────────────────

export async function getExperienceLeaderboard(limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    userId: bears.userId,
    bearName: bears.bearName,
    bearType: bears.bearType,
    tier: bears.tier,
    level: bears.level,
    experience: bears.experience,
    userName: users.name,
    username: users.username,
  }).from(bears)
    .innerJoin(users, eq(bears.userId, users.id))
    .orderBy(desc(bears.experience))
    .limit(limit);
}

export async function getPopularityLeaderboard(limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    userId: userProfiles.userId,
    followerCount: userProfiles.followerCount,
    emoji: userProfiles.emoji,
    userName: users.name,
    username: users.username,
  }).from(userProfiles)
    .innerJoin(users, eq(userProfiles.userId, users.id))
    .orderBy(desc(userProfiles.followerCount))
    .limit(limit);
}

// ─── User Card / Profile Info ────────────────────────────────────────

export async function getUserCardInfo(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const user = await db.select({
    id: users.id,
    name: users.name,
    username: users.username,
  }).from(users).where(eq(users.id, userId)).limit(1);
  if (user.length === 0) return null;

  const profile = await getOrCreateProfile(userId);
  const bear = await db.select().from(bears).where(eq(bears.userId, userId)).limit(1);

  return {
    user: user[0],
    profile,
    bear: bear[0] || null,
  };
}

export async function searchUsers(query: string, currentUserId: number, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: users.id,
    name: users.name,
    username: users.username,
  }).from(users)
    .where(
      and(
        sql`${users.id} != ${currentUserId}`,
        sql`(${users.name} LIKE ${`%${query}%`} OR ${users.username} LIKE ${`%${query}%`})`
      )
    )
    .limit(limit);
}


// ==================== ROLE QUOTAS & DAILY USAGE ====================

/** Get all role quotas */
export async function getAllRoleQuotas(): Promise<RoleQuota[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roleQuotas);
}

/** Get quota for a specific role */
export async function getRoleQuota(role: string): Promise<RoleQuota | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(roleQuotas).where(eq(roleQuotas.role, role as any));
  return rows[0] ?? null;
}

/** Update quota for a specific role */
export async function updateRoleQuota(
  role: string,
  data: {
    dailyClassroomLimit?: number;
    dailyExamLimit?: number;
    dailyChatLimit?: number;
    dailyCourseLimit?: number;
    description?: string;
  }
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(roleQuotas).set(data).where(eq(roleQuotas.role, role as any));
}

/** Get today's usage count for a user and feature type */
export async function getDailyUsageCount(
  userId: number,
  featureType: "classroom" | "exam" | "chat" | "course"
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const rows = await db.select().from(dailyUsageRecords)
    .where(and(
      eq(dailyUsageRecords.userId, userId),
      sql`${dailyUsageRecords.usageDate} = ${today}`,
      eq(dailyUsageRecords.featureType, featureType)
    ));
  return rows[0]?.usageCount ?? 0;
}

/** Increment daily usage count for a user and feature type (UPSERT) */
export async function incrementDailyUsage(
  userId: number,
  featureType: "classroom" | "exam" | "chat" | "course"
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const today = new Date().toISOString().split("T")[0];
  
  // Use raw SQL for UPSERT with ON DUPLICATE KEY UPDATE
  await db.execute(sql`
    INSERT INTO daily_usage_records (userId, usageDate, featureType, usageCount)
    VALUES (${userId}, ${today}, ${featureType}, 1)
    ON DUPLICATE KEY UPDATE usageCount = usageCount + 1, updatedAt = CURRENT_TIMESTAMP
  `);
  
  // Return the new count
  return getDailyUsageCount(userId, featureType);
}

/** Check if a user can use a feature (returns { allowed, used, limit, remaining }) */
export async function checkDailyQuota(
  userId: number,
  userRole: string,
  featureType: "classroom" | "exam" | "chat" | "course"
): Promise<{ allowed: boolean; used: number; limit: number; remaining: number }> {
  const quota = await getRoleQuota(userRole);
  if (!quota) {
    // No quota config found, default to deny
    return { allowed: false, used: 0, limit: 0, remaining: 0 };
  }

  let limit: number;
  switch (featureType) {
    case "classroom": limit = quota.dailyClassroomLimit; break;
    case "exam": limit = quota.dailyExamLimit; break;
    case "chat": limit = quota.dailyChatLimit; break;
    case "course": limit = quota.dailyCourseLimit; break;
    default: limit = 0;
  }

  // -1 means unlimited
  if (limit === -1) {
    const used = await getDailyUsageCount(userId, featureType);
    return { allowed: true, used, limit: -1, remaining: -1 };
  }

  // 0 means disabled
  if (limit === 0) {
    return { allowed: false, used: 0, limit: 0, remaining: 0 };
  }

  const used = await getDailyUsageCount(userId, featureType);
  const remaining = Math.max(0, limit - used);
  return { allowed: used < limit, used, limit, remaining };
}

/** Update a user's role */
export async function updateUserRole(userId: number, role: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ role: role as any }).where(eq(users.id, userId));
}

/** Get all daily usage records for a specific user today */
export async function getUserDailyUsageSummary(userId: number): Promise<Record<string, number>> {
  const db = await getDb();
  if (!db) return {};
  const today = new Date().toISOString().split("T")[0];
  const rows = await db.select().from(dailyUsageRecords)
    .where(and(
      eq(dailyUsageRecords.userId, userId),
      sql`${dailyUsageRecords.usageDate} = ${today}`
    ));
  const summary: Record<string, number> = {};
  for (const row of rows) {
    summary[row.featureType] = row.usageCount;
  }
  return summary;
}


// ==================== USER DISPLAY ID & ONLINE STATUS ====================

/** Find a user by their displayId (e.g. BEAR60055) */
export async function getUserByDisplayId(displayId: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(users).where(eq(users.displayId, displayId)).limit(1);
  return rows[0] || null;
}

/** Update user's lastActiveAt timestamp (call on each API request) */
export async function updateUserActivity(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ lastActiveAt: new Date() }).where(eq(users.id, userId));
}

/** Get friends list with online status (active within last 5 minutes = online) */
export async function getFriendsWithOnlineStatus(userId: number) {
  const db = await getDb();
  if (!db) return [];
  // Get accepted friendships
  const friendRows = await db.select().from(friendships)
    .where(and(
      sql`(${friendships.userId} = ${userId} OR ${friendships.friendId} = ${userId})`,
      eq(friendships.status, "accepted")
    ));
  
  const friendIds = friendRows.map(f => f.userId === userId ? f.friendId : f.userId);
  if (friendIds.length === 0) return [];

  // Get friend user info with bears
  const friendUsers = [];
  for (const fId of friendIds) {
    const [user] = await db.select({
      id: users.id,
      name: users.name,
      displayId: users.displayId,
      lastActiveAt: users.lastActiveAt,
    }).from(users).where(eq(users.id, fId)).limit(1);
    
    if (!user) continue;

    const [bear] = await db.select({
      bearName: bears.bearName,
      bearType: bears.bearType,
      tier: bears.tier,
      level: bears.level,
    }).from(bears).where(eq(bears.userId, fId)).limit(1);

    const [profile] = await db.select({
      emoji: userProfiles.emoji,
      bio: userProfiles.bio,
    }).from(userProfiles).where(eq(userProfiles.userId, fId)).limit(1);

    // Online if active within last 5 minutes
    const isOnline = user.lastActiveAt
      ? (Date.now() - new Date(user.lastActiveAt).getTime()) < 5 * 60 * 1000
      : false;

    friendUsers.push({
      ...user,
      isOnline,
      bear: bear || null,
      profile: profile || null,
    });
  }

  // Sort: online first, then by name
  friendUsers.sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return (a.name || "").localeCompare(b.name || "");
  });

  return friendUsers;
}

// ==================== BLOG POSTS ====================

/** Create a new blog post */
export async function createBlogPost(data: {
  userId: number;
  title: string;
  content: string;
  summary?: string;
  coverUrl?: string;
  category?: "note" | "daily" | "bear_story" | "study_tips";
  tags?: string;
  status?: "draft" | "published";
}) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(blogPosts).values(data);
  return result[0].insertId;
}

/** Update a blog post */
export async function updateBlogPost(postId: number, userId: number, data: {
  title?: string;
  content?: string;
  summary?: string;
  coverUrl?: string;
  category?: "note" | "daily" | "bear_story" | "study_tips";
  tags?: string;
  status?: "draft" | "published";
}) {
  const db = await getDb();
  if (!db) return false;
  const result = await db.update(blogPosts)
    .set(data)
    .where(and(eq(blogPosts.id, postId), eq(blogPosts.userId, userId)));
  return (result[0] as any).affectedRows > 0;
}

/** Delete a blog post */
export async function deleteBlogPost(postId: number, userId: number) {
  const db = await getDb();
  if (!db) return false;
  // Delete likes first
  await db.delete(blogLikes).where(eq(blogLikes.postId, postId));
  const result = await db.delete(blogPosts)
    .where(and(eq(blogPosts.id, postId), eq(blogPosts.userId, userId)));
  return (result[0] as any).affectedRows > 0;
}

/** Get a single blog post by ID */
export async function getBlogPostById(postId: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(blogPosts).where(eq(blogPosts.id, postId)).limit(1);
  return rows[0] || null;
}

/** Get published blog posts (feed) with pagination */
export async function getPublishedBlogPosts(limit: number = 20, offset: number = 0, category?: string) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(blogPosts.status, "published")];
  if (category && category !== "all") {
    conditions.push(eq(blogPosts.category, category as any));
  }
  return db.select().from(blogPosts)
    .where(and(...conditions))
    .orderBy(desc(blogPosts.createdAt))
    .limit(limit)
    .offset(offset);
}

/** Get a user's own blog posts (including drafts) */
export async function getUserBlogPosts(userId: number, limit: number = 50, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blogPosts)
    .where(eq(blogPosts.userId, userId))
    .orderBy(desc(blogPosts.createdAt))
    .limit(limit)
    .offset(offset);
}

/** Toggle like on a blog post */
export async function toggleBlogLike(postId: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  // Check if already liked
  const existing = await db.select().from(blogLikes)
    .where(and(eq(blogLikes.postId, postId), eq(blogLikes.userId, userId)))
    .limit(1);
  
  if (existing.length > 0) {
    // Unlike
    await db.delete(blogLikes).where(and(eq(blogLikes.postId, postId), eq(blogLikes.userId, userId)));
    await db.update(blogPosts).set({ likeCount: sql`GREATEST(${blogPosts.likeCount} - 1, 0)` }).where(eq(blogPosts.id, postId));
    return false; // now unliked
  } else {
    // Like
    await db.insert(blogLikes).values({ postId, userId });
    await db.update(blogPosts).set({ likeCount: sql`${blogPosts.likeCount} + 1` }).where(eq(blogPosts.id, postId));
    return true; // now liked
  }
}

/** Check if user has liked a post */
export async function hasUserLikedPost(postId: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select().from(blogLikes)
    .where(and(eq(blogLikes.postId, postId), eq(blogLikes.userId, userId)))
    .limit(1);
  return rows.length > 0;
}

/** Increment view count for a blog post */
export async function incrementBlogViewCount(postId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(blogPosts).set({ viewCount: sql`${blogPosts.viewCount} + 1` }).where(eq(blogPosts.id, postId));
}

// ==================== BEAR MOODS (PET STATUS) ====================

/** Get or create bear mood status */
export async function getOrCreateBearMood(bearId: number, userId: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(bearMoods).where(eq(bearMoods.bearId, bearId)).limit(1);
  if (rows.length > 0) return rows[0];
  
  // Create default mood
  await db.insert(bearMoods).values({ bearId, userId });
  const newRows = await db.select().from(bearMoods).where(eq(bearMoods.bearId, bearId)).limit(1);
  return newRows[0] || null;
}

/** Update bear mood stats */
export async function updateBearMood(bearId: number, data: Partial<{
  mood: "happy" | "studying" | "sleeping" | "hungry" | "playing" | "thinking" | "excited" | "tired";
  hunger: number;
  energy: number;
  happiness: number;
  cleanliness: number;
  lastFedAt: Date;
  lastPlayedAt: Date;
  lastSleptAt: Date;
}>) {
  const db = await getDb();
  if (!db) return;
  await db.update(bearMoods).set(data).where(eq(bearMoods.bearId, bearId));
}

/** Feed the bear: increase hunger, happiness */
export async function feedBear(bearId: number) {
  const db = await getDb();
  if (!db) return null;
  await db.update(bearMoods).set({
    hunger: sql`LEAST(${bearMoods.hunger} + 20, 100)`,
    happiness: sql`LEAST(${bearMoods.happiness} + 5, 100)`,
    lastFedAt: new Date(),
    mood: "happy",
  }).where(eq(bearMoods.bearId, bearId));
  return getOrCreateBearMood(bearId, 0);
}

/** Play with the bear: increase happiness, decrease energy */
export async function playWithBear(bearId: number) {
  const db = await getDb();
  if (!db) return null;
  await db.update(bearMoods).set({
    happiness: sql`LEAST(${bearMoods.happiness} + 15, 100)`,
    energy: sql`GREATEST(${bearMoods.energy} - 10, 0)`,
    hunger: sql`GREATEST(${bearMoods.hunger} - 5, 0)`,
    lastPlayedAt: new Date(),
    mood: "playing",
  }).where(eq(bearMoods.bearId, bearId));
  return getOrCreateBearMood(bearId, 0);
}

/** Put the bear to sleep: increase energy */
export async function sleepBear(bearId: number) {
  const db = await getDb();
  if (!db) return null;
  await db.update(bearMoods).set({
    energy: sql`LEAST(${bearMoods.energy} + 30, 100)`,
    lastSleptAt: new Date(),
    mood: "sleeping",
  }).where(eq(bearMoods.bearId, bearId));
  return getOrCreateBearMood(bearId, 0);
}

/** Clean the bear: increase cleanliness */
export async function cleanBear(bearId: number) {
  const db = await getDb();
  if (!db) return null;
  await db.update(bearMoods).set({
    cleanliness: sql`LEAST(${bearMoods.cleanliness} + 25, 100)`,
    happiness: sql`LEAST(${bearMoods.happiness} + 5, 100)`,
    mood: "happy",
  }).where(eq(bearMoods.bearId, bearId));
  return getOrCreateBearMood(bearId, 0);
}

/** Decay bear stats over time (called periodically or on access) */
export async function decayBearStats(bearId: number) {
  const db = await getDb();
  if (!db) return null;
  const mood = await getOrCreateBearMood(bearId, 0);
  if (!mood) return null;

  const now = Date.now();
  const hoursSinceUpdate = (now - new Date(mood.updatedAt).getTime()) / (1000 * 60 * 60);
  
  if (hoursSinceUpdate < 1) return mood; // Only decay once per hour

  const decayAmount = Math.floor(hoursSinceUpdate * 2); // 2 points per hour
  
  await db.update(bearMoods).set({
    hunger: sql`GREATEST(${bearMoods.hunger} - ${decayAmount}, 0)`,
    energy: sql`GREATEST(${bearMoods.energy} - ${Math.floor(decayAmount * 0.5)}, 0)`,
    happiness: sql`GREATEST(${bearMoods.happiness} - ${Math.floor(decayAmount * 0.8)}, 0)`,
    cleanliness: sql`GREATEST(${bearMoods.cleanliness} - ${Math.floor(decayAmount * 0.3)}, 0)`,
  }).where(eq(bearMoods.bearId, bearId));

  // Update mood based on lowest stat
  const updated = await getOrCreateBearMood(bearId, 0);
  if (updated) {
    let newMood: typeof mood.mood = "happy";
    const minStat = Math.min(updated.hunger, updated.energy, updated.happiness, updated.cleanliness);
    if (minStat < 20) {
      if (updated.hunger <= minStat) newMood = "hungry";
      else if (updated.energy <= minStat) newMood = "tired";
      else newMood = "thinking";
    } else if (minStat < 50) {
      newMood = "thinking";
    }
    if (newMood !== updated.mood) {
      await db.update(bearMoods).set({ mood: newMood }).where(eq(bearMoods.bearId, bearId));
    }
  }

  return getOrCreateBearMood(bearId, 0);
}

/** Assign displayId to a user if they don't have one */
export async function ensureDisplayId(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const [user] = await db.select({ displayId: users.displayId }).from(users).where(eq(users.id, userId)).limit(1);
  if (user?.displayId) return user.displayId;
  const displayId = `BEAR${userId}`;
  await db.update(users).set({ displayId }).where(eq(users.id, userId));
  return displayId;
}

// ==================== DAILY CHECK-IN ====================

/** Get today's date string in YYYY-MM-DD format (UTC+8) */
export function getTodayDateStr(): string {
  const now = new Date();
  // Use UTC+8 for China timezone
  const offset = 8 * 60 * 60 * 1000;
  const local = new Date(now.getTime() + offset);
  return local.toISOString().slice(0, 10);
}

/** Get yesterday's date string in YYYY-MM-DD format (UTC+8) */
export function getYesterdayDateStr(): string {
  const now = new Date();
  const offset = 8 * 60 * 60 * 1000;
  const local = new Date(now.getTime() + offset - 24 * 60 * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

/** Check if user has already checked in today */
export async function hasCheckedInToday(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const today = getTodayDateStr();
  const rows = await db.select().from(dailyCheckins)
    .where(and(eq(dailyCheckins.userId, userId), eq(dailyCheckins.checkinDate, today)))
    .limit(1);
  return rows.length > 0;
}

/** Get user's latest check-in to calculate streak */
export async function getLatestCheckin(userId: number): Promise<DailyCheckin | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(dailyCheckins)
    .where(eq(dailyCheckins.userId, userId))
    .orderBy(desc(dailyCheckins.checkinDate))
    .limit(1);
  return rows[0] || null;
}

/** Perform daily check-in and return result */
export async function performCheckin(userId: number): Promise<{ expAwarded: number; streakCount: number; alreadyCheckedIn: boolean }> {
  const db = await getDb();
  if (!db) return { expAwarded: 0, streakCount: 0, alreadyCheckedIn: false };

  const today = getTodayDateStr();
  const yesterday = getYesterdayDateStr();

  // Check if already checked in today
  const existing = await db.select().from(dailyCheckins)
    .where(and(eq(dailyCheckins.userId, userId), eq(dailyCheckins.checkinDate, today)))
    .limit(1);
  if (existing.length > 0) {
    return { expAwarded: 0, streakCount: existing[0].streakCount, alreadyCheckedIn: true };
  }

  // Calculate streak
  const lastCheckin = await db.select().from(dailyCheckins)
    .where(eq(dailyCheckins.userId, userId))
    .orderBy(desc(dailyCheckins.checkinDate))
    .limit(1);

  let streakCount = 1;
  if (lastCheckin.length > 0 && lastCheckin[0].checkinDate === yesterday) {
    streakCount = lastCheckin[0].streakCount + 1;
  }

  // Calculate XP: base 5 + streak bonus (max 15 for 7+ day streak)
  const streakBonus = Math.min(10, Math.floor((streakCount - 1) * 1.5));
  const expAwarded = 5 + streakBonus;

  await db.insert(dailyCheckins).values({
    userId,
    checkinDate: today,
    expAwarded,
    streakCount,
  });

  return { expAwarded, streakCount, alreadyCheckedIn: false };
}

/** Get check-in history for a user (last N days) */
export async function getCheckinHistory(userId: number, limit: number = 30): Promise<DailyCheckin[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(dailyCheckins)
    .where(eq(dailyCheckins.userId, userId))
    .orderBy(desc(dailyCheckins.checkinDate))
    .limit(limit);
}

// ==================== DAILY CARE ACTIONS ====================

/** Max care actions per type per day */
export const CARE_ACTION_DAILY_LIMIT = 3;
/** XP per care action */
export const CARE_ACTION_XP = 3;

/** Count today's care actions of a specific type for a user */
export async function countTodayCareActions(userId: number, actionType: "feed" | "play" | "sleep" | "clean"): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const today = getTodayDateStr();
  const rows = await db.select({ count: sql<number>`COUNT(*)` }).from(dailyCareActions)
    .where(and(
      eq(dailyCareActions.userId, userId),
      eq(dailyCareActions.actionType, actionType),
      eq(dailyCareActions.actionDate, today),
    ));
  return rows[0]?.count || 0;
}

/** Count ALL today's care actions for a user (across all types) */
export async function countAllTodayCareActions(userId: number): Promise<Record<string, number>> {
  const db = await getDb();
  if (!db) return {};
  const today = getTodayDateStr();
  const rows = await db.select({
    actionType: dailyCareActions.actionType,
    count: sql<number>`COUNT(*)`,
  }).from(dailyCareActions)
    .where(and(
      eq(dailyCareActions.userId, userId),
      eq(dailyCareActions.actionDate, today),
    ))
    .groupBy(dailyCareActions.actionType);
  
  const result: Record<string, number> = { feed: 0, play: 0, sleep: 0, clean: 0 };
  for (const row of rows) {
    result[row.actionType] = Number(row.count);
  }
  return result;
}

/** Record a care action and return XP awarded (0 if limit reached) */
export async function recordCareAction(userId: number, bearId: number, actionType: "feed" | "play" | "sleep" | "clean"): Promise<{ expAwarded: number; remainingToday: number }> {
  const db = await getDb();
  if (!db) return { expAwarded: 0, remainingToday: 0 };

  const today = getTodayDateStr();
  const count = await countTodayCareActions(userId, actionType);

  if (count >= CARE_ACTION_DAILY_LIMIT) {
    return { expAwarded: 0, remainingToday: 0 };
  }

  await db.insert(dailyCareActions).values({
    userId,
    bearId,
    actionDate: today,
    actionType,
    expAwarded: CARE_ACTION_XP,
  });

  return { expAwarded: CARE_ACTION_XP, remainingToday: CARE_ACTION_DAILY_LIMIT - count - 1 };
}

// ==================== DAILY CHAT EXP TRACKING ====================

/** Max chat XP per day */
export const DAILY_CHAT_XP_CAP = 30;

/** Get or create today's chat exp log */
export async function getOrCreateChatExpLog(userId: number, bearId: number): Promise<DailyChatExpLog> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const today = getTodayDateStr();
  const existing = await db.select().from(dailyChatExpLogs)
    .where(and(
      eq(dailyChatExpLogs.userId, userId),
      eq(dailyChatExpLogs.bearId, bearId),
      eq(dailyChatExpLogs.chatDate, today),
    ))
    .limit(1);

  if (existing.length > 0) return existing[0];

  await db.insert(dailyChatExpLogs).values({
    userId,
    bearId,
    chatDate: today,
    totalExpToday: 0,
    messageCount: 0,
  });

  const newRows = await db.select().from(dailyChatExpLogs)
    .where(and(
      eq(dailyChatExpLogs.userId, userId),
      eq(dailyChatExpLogs.bearId, bearId),
      eq(dailyChatExpLogs.chatDate, today),
    ))
    .limit(1);
  return newRows[0];
}

/** Record chat XP and return actual XP awarded (respecting daily cap) */
export async function recordChatExp(userId: number, bearId: number, requestedXp: number): Promise<{ actualXp: number; totalToday: number; capped: boolean }> {
  const db = await getDb();
  if (!db) return { actualXp: 0, totalToday: 0, capped: true };

  const log = await getOrCreateChatExpLog(userId, bearId);
  
  if (log.totalExpToday >= DAILY_CHAT_XP_CAP) {
    return { actualXp: 0, totalToday: log.totalExpToday, capped: true };
  }

  const actualXp = Math.min(requestedXp, DAILY_CHAT_XP_CAP - log.totalExpToday);
  const today = getTodayDateStr();

  await db.update(dailyChatExpLogs).set({
    totalExpToday: log.totalExpToday + actualXp,
    messageCount: log.messageCount + 1,
  }).where(and(
    eq(dailyChatExpLogs.userId, userId),
    eq(dailyChatExpLogs.bearId, bearId),
    eq(dailyChatExpLogs.chatDate, today),
  ));

  return { actualXp, totalToday: log.totalExpToday + actualXp, capped: (log.totalExpToday + actualXp) >= DAILY_CHAT_XP_CAP };
}

// ==================== DAILY TASKS SUMMARY ====================

/** Get daily tasks status for a user */
export async function getDailyTasksStatus(userId: number) {
  const today = getTodayDateStr();
  
  // Check-in status
  const checkedIn = await hasCheckedInToday(userId);
  const latestCheckin = await getLatestCheckin(userId);
  const yesterday = getYesterdayDateStr();
  let currentStreak = 0;
  if (checkedIn && latestCheckin) {
    currentStreak = latestCheckin.streakCount;
  } else if (!checkedIn && latestCheckin && latestCheckin.checkinDate === yesterday) {
    currentStreak = latestCheckin.streakCount; // Streak not broken yet
  }

  // Care actions status
  const careActions = await countAllTodayCareActions(userId);
  const totalCareActions = Object.values(careActions).reduce((a, b) => a + b, 0);
  const maxCareActions = CARE_ACTION_DAILY_LIMIT * 4; // 4 action types

  // Chat exp status
  const bear = await getBearByUserId(userId);
  let chatExpToday = 0;
  if (bear) {
    const db = await getDb();
    if (db) {
      const logs = await db.select().from(dailyChatExpLogs)
        .where(and(
          eq(dailyChatExpLogs.userId, userId),
          eq(dailyChatExpLogs.chatDate, today),
        ))
        .limit(1);
      chatExpToday = logs[0]?.totalExpToday || 0;
    }
  }

  return {
    checkin: {
      done: checkedIn,
      streak: currentStreak,
      expReward: checkedIn ? 0 : 5 + Math.min(10, Math.floor(currentStreak * 1.5)),
    },
    care: {
      actions: careActions,
      totalDone: totalCareActions,
      maxTotal: maxCareActions,
      expPerAction: CARE_ACTION_XP,
    },
    chat: {
      expToday: chatExpToday,
      dailyCap: DAILY_CHAT_XP_CAP,
      capped: chatExpToday >= DAILY_CHAT_XP_CAP,
    },
  };
}


// ==================== PARENT-CHILD BINDINGS ====================

export async function createParentChildBinding(data: InsertParentChildBinding) {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(parentChildBindings).values(data).$returningId();
  return result;
}

export async function getParentBindings(parentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(parentChildBindings).where(and(eq(parentChildBindings.parentId, parentId), eq(parentChildBindings.status, "active")));
}

export async function getChildBindings(childId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(parentChildBindings).where(and(eq(parentChildBindings.childId, childId), eq(parentChildBindings.status, "active")));
}

export async function getBindingByParentAndChild(parentId: number, childId: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(parentChildBindings).where(and(eq(parentChildBindings.parentId, parentId), eq(parentChildBindings.childId, childId)));
  return rows[0] || null;
}

export async function updateBindingStatus(id: number, status: "pending" | "active" | "revoked") {
  const db = await getDb();
  if (!db) return;
  await db.update(parentChildBindings).set({ status }).where(eq(parentChildBindings.id, id));
}

// ==================== PARENT TASKS ====================

export async function createParentTask(data: InsertParentTask) {
  const db = await getDb();
  if (!db) return null;
  const [result] = await db.insert(parentTasks).values(data).$returningId();
  return result;
}

export async function getParentTasksByParent(parentId: number, childId?: number) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(parentTasks.parentId, parentId)];
  if (childId) conditions.push(eq(parentTasks.childId, childId));
  return db.select().from(parentTasks).where(and(...conditions)).orderBy(desc(parentTasks.createdAt));
}

export async function getParentTasksByChild(childId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(parentTasks).where(and(eq(parentTasks.childId, childId), not(eq(parentTasks.status, "cancelled")))).orderBy(desc(parentTasks.createdAt));
}

export async function getParentTaskById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(parentTasks).where(eq(parentTasks.id, id));
  return rows[0] || null;
}

export async function updateParentTask(id: number, data: Partial<InsertParentTask>) {
  const db = await getDb();
  if (!db) return;
  await db.update(parentTasks).set(data).where(eq(parentTasks.id, id));
}

export async function deleteParentTask(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(parentTasks).set({ status: "cancelled" as const }).where(eq(parentTasks.id, id));
}

export async function getActiveTaskCountForChild(childId: number) {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ count: sql<number>`count(*)` }).from(parentTasks).where(and(eq(parentTasks.childId, childId), sql`${parentTasks.status} IN ('pending', 'in_progress')`));
  return rows[0]?.count || 0;
}
