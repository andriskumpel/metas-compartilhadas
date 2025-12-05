import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  challenges: router({
    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1).max(255),
        description: z.string().optional(),
        startDate: z.date(),
        endDate: z.date(),
        participantEmails: z.array(z.string().email()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const challengeId = await db.createChallenge({
          title: input.title,
          description: input.description,
          startDate: input.startDate,
          endDate: input.endDate,
          createdBy: ctx.user.id,
        });

        // Add creator as participant
        await db.addParticipant({
          challengeId,
          userId: ctx.user.id,
        });

        // Add other participants by email
        if (input.participantEmails && input.participantEmails.length > 0) {
          for (const email of input.participantEmails) {
            const users = await db.getUsersByEmail(email);
            if (users.length > 0) {
              await db.addParticipant({
                challengeId,
                userId: users[0].id,
              });
            }
          }
        }

        return { id: challengeId };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getChallengesByUser(ctx.user.id);
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const challenge = await db.getChallengeById(input.id);
        if (!challenge) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found" });
        }

        const isParticipant = await db.isUserParticipant(ctx.user.id, input.id);
        if (!isParticipant) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You are not a participant of this challenge" });
        }

        const participants = await db.getParticipantsByChallengeId(input.id);
        const goals = await db.getGoalsByChallenge(input.id);

        return {
          ...challenge,
          participants,
          goals,
        };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const challenge = await db.getChallengeById(input.id);
        if (!challenge) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found" });
        }
        if (challenge.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the creator can edit this challenge" });
        }

        const { id, ...updateData } = input;
        await db.updateChallenge(id, updateData);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const challenge = await db.getChallengeById(input.id);
        if (!challenge) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found" });
        }
        if (challenge.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the creator can delete this challenge" });
        }

        await db.deleteChallenge(input.id);
        return { success: true };
      }),

    generateShareLink: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const challenge = await db.getChallengeById(input.id);
        if (!challenge) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found" });
        }
        if (challenge.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the creator can generate share links" });
        }

        const token = await db.generateShareToken(input.id);
        return { token };
      }),

    disableSharing: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const challenge = await db.getChallengeById(input.id);
        if (!challenge) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found" });
        }
        if (challenge.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the creator can disable sharing" });
        }

        await db.disableSharing(input.id);
        return { success: true };
      }),

    getByShareToken: publicProcedure
      .input(z.object({ token: z.string() }))
      .query(async ({ input }) => {
        const challenge = await db.getChallengeByShareToken(input.token);
        if (!challenge) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found or not public" });
        }

        const participants = await db.getParticipantsByChallengeId(challenge.id);
        const goals = await db.getGoalsByChallenge(challenge.id);

        return {
          ...challenge,
          participants,
          goals,
        };
      }),

    addParticipant: protectedProcedure
      .input(z.object({
        challengeId: z.number(),
        email: z.string().email(),
      }))
      .mutation(async ({ ctx, input }) => {
        const isParticipant = await db.isUserParticipant(ctx.user.id, input.challengeId);
        if (!isParticipant) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You are not a participant of this challenge" });
        }

        const users = await db.getUsersByEmail(input.email);
        if (users.length === 0) {
          throw new TRPCError({ 
            code: "NOT_FOUND", 
            message: "Usuário não encontrado. O amigo precisa criar uma conta primeiro em " + process.env.VITE_OAUTH_PORTAL_URL 
          });
        }

        const targetUser = users[0];
        const alreadyParticipant = await db.isUserParticipant(targetUser.id, input.challengeId);
        if (alreadyParticipant) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Este usuário já é um participante" });
        }

        await db.addParticipant({
          challengeId: input.challengeId,
          userId: targetUser.id,
        });

        return { success: true };
      }),
  }),

  goals: router({
    create: protectedProcedure
      .input(z.object({
        challengeId: z.number(),
        title: z.string().min(1).max(255),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const isParticipant = await db.isUserParticipant(ctx.user.id, input.challengeId);
        if (!isParticipant) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You are not a participant of this challenge" });
        }

        const goalId = await db.createGoal({
          challengeId: input.challengeId,
          userId: ctx.user.id,
          title: input.title,
          description: input.description,
        });

        return { id: goalId };
      }),

    listByChallenge: protectedProcedure
      .input(z.object({ challengeId: z.number() }))
      .query(async ({ ctx, input }) => {
        const isParticipant = await db.isUserParticipant(ctx.user.id, input.challengeId);
        if (!isParticipant) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You are not a participant of this challenge" });
        }

        return await db.getGoalsByChallenge(input.challengeId);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const goal = await db.getGoalById(input.id);
        if (!goal) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });
        }
        if (goal.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You can only edit your own goals" });
        }

        const { id, ...updateData } = input;
        await db.updateGoal(id, updateData);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const goal = await db.getGoalById(input.id);
        if (!goal) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });
        }
        if (goal.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You can only delete your own goals" });
        }

        await db.deleteGoal(input.id);
        return { success: true };
      }),
  }),

  dailyChecks: router({
    toggle: protectedProcedure
      .input(z.object({
        goalId: z.number(),
        checkDate: z.date().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Use timezone de São Paulo para determinar a data do check
        const { startOfDayInSaoPaulo } = await import("@shared/timezone");
        const checkDate = input.checkDate ? startOfDayInSaoPaulo(input.checkDate) : startOfDayInSaoPaulo();
        
        const existingCheck = await db.getDailyCheckByGoalAndDate(input.goalId, checkDate);

        if (existingCheck) {
          // For simplicity, we'll just return success if check already exists
          return { success: true, action: "already_checked" };
        }

        await db.createDailyCheck({
          goalId: input.goalId,
          userId: ctx.user.id,
          checkDate: checkDate,
          completed: true,
        });

        return { success: true, action: "checked" };
      }),

    listByGoal: protectedProcedure
      .input(z.object({ goalId: z.number() }))
      .query(async ({ input }) => {
        return await db.getDailyChecksByGoal(input.goalId);
      }),
  }),

  progress: router({
    getGoalProgress: protectedProcedure
      .input(z.object({
        goalId: z.number(),
        startDate: z.date(),
        endDate: z.date(),
      }))
      .query(async ({ input }) => {
        return await db.getGoalProgress(input.goalId, input.startDate, input.endDate);
      }),

    getChallengeProgress: protectedProcedure
      .input(z.object({
        challengeId: z.number(),
      }))
      .query(async ({ ctx, input }) => {
        return await db.getChallengeProgress(input.challengeId, ctx.user.id);
      }),
  }),
});

export type AppRouter = typeof appRouter;
