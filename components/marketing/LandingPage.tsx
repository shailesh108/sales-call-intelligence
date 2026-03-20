"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Headphones,
  Mic,
  Shield,
  Sparkles,
  Users,
  UserCircle,
} from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { LandingPipelineDemo } from "./LandingPipelineDemo";

const steps = [
  {
    step: 1,
    title: "Upload the call",
    body: "A rep or admin uploads the recording and enters who was on the call: customer name, phone, and location. Optionally add the customer’s email so they can sign in later and see their own history.",
    icon: Mic,
  },
  {
    step: 2,
    title: "Transcribe & analyze",
    body: "The system transcribes audio, then runs analysis: summary, sentiment, talk-time split, keywords, discovery coverage, scores, coaching notes, follow-up action items, and structured strengths / improvement notes.",
    icon: Headphones,
  },
  {
    step: 3,
    title: "Review in the workspace",
    body: "Admins see team performance, trends, and per-rep activity. Employees see the calls assigned to them with full detail. Everyone works from one consistent call record.",
    icon: BarChart3,
  },
  {
    step: 4,
    title: "Customer portal (optional)",
    body: "When a portal email is set on a call, that customer can register, sign in, and open My calls to review summaries, recordings, and follow-ups—without seeing internal coaching scores.",
    icon: UserCircle,
  },
];

const roles = [
  {
    title: "Admin",
    icon: Shield,
    points: [
      "Upload on behalf of reps and assign calls to the right employee",
      "Performance dashboard, team management, and coaching email tools",
      "Full visibility across calls and analytics",
    ],
  },
  {
    title: "Employee",
    icon: Users,
    points: [
      "Upload and review calls tied to your customers",
      "Personal dashboard, call list, and detailed call pages",
      "Action items and AI insights for every conversation",
    ],
  },
  {
    title: "Customer",
    icon: UserCircle,
    points: [
      "Separate sign-up for people on the other end of the line",
      "My calls shows only conversations linked to your email",
      "Read summaries and next steps in plain language",
    ],
  },
];

const springTransition = { type: "spring" as const, stiffness: 380, damping: 28 };
const easeOut = [0.22, 1, 0.36, 1] as const;

function AmbientOrbs({ reduced }: { reduced: boolean }) {
  if (reduced) return null;
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden"
      aria-hidden
    >
      <motion.div
        className="absolute -left-32 top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
        animate={{ x: [0, 24, 0], y: [0, 16, 0], opacity: [0.4, 0.65, 0.4] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl"
        animate={{ x: [0, -20, 0], y: [0, 28, 0], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-32 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl"
        animate={{ scale: [1, 1.08, 1], opacity: [0.25, 0.45, 0.25] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    restDelta: 0.001,
  });
  const opacity = useTransform(scrollYProgress, [0, 0.05], [0, 1]);

  return (
    <motion.div
      className="fixed left-0 right-0 top-0 z-[100] h-0.5 origin-left bg-gradient-to-r from-primary via-violet-500 to-cyan-500"
      style={{ scaleX, opacity }}
    />
  );
}

export function LandingPage() {
  const reduced = useReducedMotion();
  const t = reduced ? { duration: 0 } : { duration: 0.55, ease: easeOut };
  const tSlow = reduced ? { duration: 0 } : { duration: 0.7, ease: easeOut };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-br from-muted/40 via-background to-background">
      <AmbientOrbs reduced={!!reduced} />
      <ScrollProgress />

      <motion.header
        initial={reduced ? false : { y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={t}
        className="sticky top-0 z-50 border-b border-border/50 bg-background/70 backdrop-blur-md supports-[backdrop-filter]:bg-background/55"
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <motion.div
            className="flex items-center gap-2"
            whileHover={reduced ? undefined : { scale: 1.02 }}
            transition={springTransition}
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
              <motion.div
                animate={
                  reduced
                    ? undefined
                    : { rotate: [0, 8, -8, 0], scale: [1, 1.05, 1] }
                }
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Sparkles className="h-5 w-5" />
              </motion.div>
            </div>
            <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text font-semibold tracking-tight text-transparent">
              Sales Call IQ
            </span>
          </motion.div>
          <motion.div
            whileHover={reduced ? undefined : { y: -1, scale: 1.02 }}
            whileTap={reduced ? undefined : { scale: 0.97 }}
          >
            <Link
              href="/login"
              className={cn(buttonVariants({ size: "sm" }), "gap-1.5 shadow-md shadow-primary/15")}
            >
              Sign in
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </motion.header>

      <main className="relative mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center">
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={t}
            className="text-sm font-medium uppercase tracking-[0.2em] text-primary"
          >
            How it works
          </motion.p>
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ ...tSlow, delay: reduced ? 0 : 0.06 }}
            className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-[2.5rem] md:leading-tight"
          >
            <span className="bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-transparent">
              From recording to coaching
            </span>
            <br />
            <span className="bg-gradient-to-r from-primary via-violet-500 to-cyan-600 bg-clip-text text-transparent">
              one intelligent workflow
            </span>
          </motion.h1>
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ ...t, delay: reduced ? 0 : 0.12 }}
            className="mx-auto mt-5 max-w-2xl text-pretty text-muted-foreground sm:text-lg"
          >
            Sales Call Intelligence helps your team capture conversations, run
            consistent AI analysis, and share the right view with reps,
            leaders, and customers.
          </motion.p>
          <LandingPipelineDemo />
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ ...t, delay: reduced ? 0 : 0.18 }}
            className="mt-10 flex flex-col items-center justify-center"
          >
            <motion.div
              whileHover={reduced ? undefined : { y: -3, scale: 1.02 }}
              whileTap={reduced ? undefined : { scale: 0.98 }}
              transition={springTransition}
            >
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "relative min-w-[200px] gap-2 overflow-hidden shadow-lg shadow-primary/25 ring-1 ring-primary/20"
                )}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  Sign in
                  <ArrowRight className="h-4 w-4" />
                </span>
                {!reduced && (
                  <motion.span
                    className="absolute inset-0 bg-gradient-to-r from-primary via-violet-600 to-primary opacity-0"
                    whileHover={{ opacity: 0.15 }}
                    transition={{ duration: 0.25 }}
                  />
                )}
              </Link>
            </motion.div>
          </motion.div>
        </div>

        <section className="mt-24">
          <motion.h2
            initial={reduced ? false : { opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={t}
            className="text-lg font-semibold tracking-tight"
          >
            End-to-end flow
          </motion.h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Four stages from upload to customer visibility
          </p>
          <ol className="relative mt-8 space-y-0">
            <div
              className="absolute left-[21px] top-8 bottom-8 hidden w-px bg-gradient-to-b from-primary/50 via-border to-transparent sm:block"
              aria-hidden
            />
            {steps.map(({ step, title, body, icon: Icon }, i) => (
              <motion.li
                key={step}
                initial={reduced ? false : { opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{
                  ...t,
                  delay: reduced ? 0 : i * 0.08,
                }}
                className="relative"
              >
                <motion.div
                  whileHover={
                    reduced
                      ? undefined
                      : { y: -4, transition: springTransition }
                  }
                  className="group mb-4 flex gap-4 rounded-2xl border border-border/60 bg-card/50 p-5 shadow-sm backdrop-blur-sm transition-shadow hover:border-primary/25 hover:shadow-md hover:shadow-primary/5 sm:pl-2"
                >
                  <div className="relative z-10 flex shrink-0 flex-col items-center sm:w-11">
                    <motion.div
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/10 text-primary ring-2 ring-background"
                      whileHover={
                        reduced ? undefined : { rotate: [0, -4, 4, 0], scale: 1.05 }
                      }
                      transition={{ duration: 0.45 }}
                    >
                      <Icon className="h-5 w-5" />
                    </motion.div>
                  </div>
                  <div className="min-w-0 space-y-1.5 pt-0.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Step {step}
                    </p>
                    <h3 className="font-semibold transition-colors group-hover:text-primary">
                      {title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {body}
                    </p>
                  </div>
                </motion.div>
              </motion.li>
            ))}
          </ol>
        </section>

        <section className="mt-20">
          <motion.h2
            initial={reduced ? false : { opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={t}
            className="text-lg font-semibold tracking-tight"
          >
            Who uses what
          </motion.h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Same product, role-appropriate access
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {roles.map(({ title, icon: Icon, points }, i) => (
              <motion.div
                key={title}
                initial={reduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-20px" }}
                transition={{
                  ...t,
                  delay: reduced ? 0 : i * 0.1,
                }}
                whileHover={
                  reduced
                    ? undefined
                    : {
                        y: -6,
                        transition: springTransition,
                      }
                }
                className="group rounded-2xl border border-border/60 bg-gradient-to-b from-card/80 to-card/40 p-5 shadow-sm backdrop-blur-sm transition-shadow hover:border-primary/20 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-semibold">{title}</h3>
                </div>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <motion.span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-br from-primary to-violet-500"
                        initial={false}
                        whileHover={{ scale: 1.3 }}
                      />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </section>

        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 200, damping: 24 }
          }
          className="relative mt-20 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-violet-500/5 to-transparent p-px"
        >
          <div className="rounded-[15px] bg-card/90 px-6 py-10 text-center backdrop-blur-md sm:px-10">
            <motion.div
              animate={
                reduced
                  ? undefined
                  : { scale: [1, 1.04, 1], opacity: [0.8, 1, 0.8] }
              }
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary"
            >
              <Sparkles className="h-6 w-6" />
            </motion.div>
            <p className="text-lg font-semibold">Ready to open your workspace?</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Use the account your organization gave you, or register if sign-up is
              enabled.
            </p>
            <motion.div
              className="mt-8 inline-block"
              whileHover={reduced ? undefined : { scale: 1.04 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
            >
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 shadow-lg shadow-primary/20"
                )}
              >
                Go to login
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </main>

      <motion.footer
        initial={reduced ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="relative border-t border-border/50 py-10 text-center text-xs text-muted-foreground"
      >
        Sales Call Intelligence — internal workspace and optional customer
        portal.
      </motion.footer>
    </div>
  );
}
