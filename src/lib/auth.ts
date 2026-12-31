
import { betterAuth } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import type { Db } from "mongodb";
import { client } from "../config/db.js";

export const createAuth = (db: Db) => {
  return betterAuth({
    database: mongodbAdapter(db, {
      client,
    }),

    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,

    trustedOrigins: [
      process.env.CLIENT_URL || "http://localhost:3000",
    ],

    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email") {
          return;
        }

        const email = ctx.body?.email;

        if (typeof email !== "string") {
          return;
        }

        const user = await db.collection("user").findOne({
          email: email.toLowerCase(),
        });

        if (user?.status === "blocked") {
          throw new APIError("FORBIDDEN", {
            message: "Your account has been blocked. Please contact the administrator.",
          });
        }
      }),
    },

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },

    user: {
      additionalFields: {
        bloodGroup: {
          type: "string",
          required: true,
          input: true,
        },
        district: {
          type: "string",
          required: true,
          input: true,
        },
        upazila: {
          type: "string",
          required: true,
          input: true,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "donor",
          input: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
      },
    },

    plugins: [
      jwt({
        jwt: {
          definePayload: ({ user }) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
          }),
        },
      }),
    ],
  });
};
