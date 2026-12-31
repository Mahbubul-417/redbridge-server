import type { Request, Response } from "express";
import Stripe from "stripe";
import { connectDB } from "../config/db.js";

const getStripe = () => {
    const key = process.env.STRIPE_SECRET_KEY;

    if (!key) {
        throw new Error("STRIPE_SECRET_KEY is missing");
    }

    return new Stripe(key);
};

// Create Stripe checkout session
export const createCheckoutSession = async (req: Request, res: Response) => {
    try {
        const user = res.locals.authUser;
        const { amount } = req.body;

        if (typeof amount !== "number" || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid funding amount",
            });
        }

        const stripe = getStripe();

        const session = await stripe.checkout.sessions.create({

            mode: "payment",
            customer_email: user.email,
            metadata: {
                userId: user.id,
            },
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: "RedBridge Donation Funding",
                        },
                        unit_amount: Math.round(amount * 100),
                    },
                    quantity: 1,
                },
            ],

            success_url: `${process.env.CLIENT_URL}/funding/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.CLIENT_URL}/funding`,
        });

        return res.status(200).json({
            success: true,
            checkoutUrl: session.url,
        });
    } catch (error) {
        console.error("Stripe checkout error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create checkout session",
        });
    }
};


export const verifyCheckoutSession = async (req: Request, res: Response) => {
    try {
        const { sessionId } = req.body;

        if (typeof sessionId !== "string" || !sessionId) {
            return res.status(400).json({
                success: false,
                message: "Session ID is required",
            });
        }

        const stripe = getStripe();
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (
            session.payment_status !== "paid" ||
            !session.metadata?.userId
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment not verified",
            });
        }

        const db = await connectDB();

        await db.collection("fundings").updateOne(
            { stripeSessionId: session.id },
            {
                $setOnInsert: {
                    userId: session.metadata.userId,
                    email:
                        session.customer_details?.email ||
                        session.customer_email ||
                        "",
                    amount: session.amount_total,
                    currency: session.currency,
                    stripeSessionId: session.id,
                    createdAt: new Date(),
                },
            },
            { upsert: true }
        );

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
        });
    } catch (error) {
        console.error("Payment verification error:", error);
        return res.status(500).json({
            success: false,
            message: "Payment verification failed",
        });
    }
};

export const getFundings = async (_req: Request, res: Response) => {
  try {
    const db = await connectDB();

    const fundings = await db.collection("fundings")
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    const result = await db.collection("fundings").aggregate([
      {
        $group: {
          _id: null,
          totalFunding: { $sum: "$amount" },
        },
      },
    ]).toArray();

    return res.status(200).json({
      success: true,
      data: fundings,
      totalFunding: result[0]?.totalFunding || 0,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch funding records",
    });
  }
};