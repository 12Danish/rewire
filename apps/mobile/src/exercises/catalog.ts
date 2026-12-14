export interface ExerciseOption {
  id: string;
  label: string;
  sublabel?: string;
}

export interface ExerciseRound {
  id: string;
  noodlePrompt: string;
  scenarioTitle: string;
  scenarioBody: string;
  question: string;
  options: ExerciseOption[];
  correctOptionId: string;
  explanation: string;
}

export interface StageExerciseSet {
  stageNumber: number;
  title: string;
  pillar: 'focus' | 'logic' | 'synthesis';
  pillarLabel: string;
  rounds: ExerciseRound[];
}

export const EXERCISE_CATALOG: Record<number, StageExerciseSet> = {
  1: {
    stageNumber: 1,
    title: 'Signal: Stroop Interference',
    pillar: 'focus',
    pillarLabel: 'FOCUS & SIGNAL',
    rounds: [
      {
        id: 's1-r1',
        noodlePrompt: 'Sounds super confident, right? Look closer.',
        scenarioTitle: 'AI-Generated LinkedIn Post',
        scenarioBody:
          '“Companies that switched to a 4-day workweek reported 30% higher annual revenue. Therefore, cutting Fridays is the fastest way for any struggling startup to grow sales.”',
        question: 'What makes this argument hollow?',
        options: [
          {
            id: 'a',
            label: 'Survivorship & selection bias',
            sublabel: 'Already-profitable companies are the ones that can afford 4-day weeks.',
          },
          {
            id: 'b',
            label: 'The percentage is too small',
            sublabel: '30% revenue growth is not meaningful for startups.',
          },
          {
            id: 'c',
            label: 'Fridays are the busiest sales day',
            sublabel: 'Most B2B deals only close on Friday afternoons.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'Fluent prose often disguises reversed causality. Healthy companies experiment with 4-day weeks, whereas cutting Fridays did not magically create product demand.',
      },
      {
        id: 's1-r2',
        noodlePrompt: 'Check the hidden jump between premise and conclusion.',
        scenarioTitle: 'AI Strategy Memo',
        scenarioBody:
          '“Customer churn dropped 12% in the month after we added an AI chat widget. That proves users want AI embedded into every single workflow in our product.”',
        question: 'Which logical flaw is hiding here?',
        options: [
          {
            id: 'a',
            label: 'Too few decimals in the metric',
            sublabel: '12% needs to be reported to two decimal places.',
          },
          {
            id: 'b',
            label: 'Post-hoc fallacy & overgeneralization',
            sublabel: 'One correlation in support chat doesn’t prove every workflow needs AI.',
          },
          {
            id: 'c',
            label: 'Chat widgets never affect churn',
            sublabel: 'Support speed has zero relationship with retention.',
          },
        ],
        correctOptionId: 'b',
        explanation:
          'Two traps in one sentence: assuming timing equals cause (post-hoc), and extrapolating a narrow support win to the entire product.',
      },
      {
        id: 's1-r3',
        noodlePrompt: 'Last one for Stage 1: spot the vanity signal.',
        scenarioTitle: 'AI Pitch Summary',
        scenarioBody:
          '“9 out of 10 beta testers described our interface as ‘clean and modern,’ confirming strong product-market fit ahead of our paid launch.”',
        question: 'Why doesn’t this prove product-market fit?',
        options: [
          {
            id: 'a',
            label: 'Aesthetic compliments ≠ willingness to pay',
            sublabel: 'Polite praise costs nothing; retention and payment prove value.',
          },
          {
            id: 'b',
            label: '10 testers is always an invalid sample',
            sublabel: 'You can never learn anything from 10 users.',
          },
          {
            id: 'c',
            label: 'Users dislike modern interfaces',
            sublabel: 'People prefer cluttered tools for serious work.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'Compliments are the easiest metric to collect and the weakest predictor of revenue. Real fit shows up when users return unprompted or pay.',
      },
    ],
  },

  2: {
    stageNumber: 2,
    title: 'Constraint Deduction Matrix',
    pillar: 'logic',
    pillarLabel: 'STRUCTURED LOGIC',
    rounds: [
      {
        id: 's2-r1',
        noodlePrompt: 'No prompts. Chain the 3 clues step by step.',
        scenarioTitle: 'Release Ownership Puzzle',
        scenarioBody:
          'Three engineers (Maya, Omar, and Lin) each own one service: Auth, Billing, or Search.\n• Maya does not own Billing or Search.\n• Omar does not own Billing.',
        question: 'Who owns the Billing service?',
        options: [
          { id: 'a', label: 'Maya' },
          { id: 'b', label: 'Omar' },
          { id: 'c', label: 'Lin' },
        ],
        correctOptionId: 'c',
        explanation:
          'Maya can only own Auth. With Billing ruled out for both Maya and Omar, Lin must own Billing (leaving Search for Omar).',
      },
      {
        id: 's2-r2',
        noodlePrompt: 'Eliminate the impossible to isolate the root cause.',
        scenarioTitle: '2:00 PM Latency Spike',
        scenarioBody:
          'API latency spiked at 2:00 PM. Only one component caused it: Cache, Database, or CDN.\n• Static images (CDN) stayed fast at 20ms.\n• Requests that bypassed the Cache were still slow.',
        question: 'Which component caused the spike?',
        options: [
          { id: 'a', label: 'Cache' },
          { id: 'b', label: 'Database' },
          { id: 'c', label: 'CDN' },
        ],
        correctOptionId: 'b',
        explanation:
          'Fast images rule out the CDN. Slow cache-bypassed requests rule out the Cache. Only the Database remains.',
      },
      {
        id: 's2-r3',
        noodlePrompt: 'Trace the dependency chain carefully.',
        scenarioTitle: 'Launch Sequence',
        scenarioBody:
          'Four tasks must run one after another: Audit, Migrate, Deploy, Announce.\n• Migrate must happen immediately after Audit.\n• Announce must be last.\n• Deploy cannot be first.',
        question: 'Which task MUST run second?',
        options: [
          { id: 'a', label: 'Migrate' },
          { id: 'b', label: 'Deploy' },
          { id: 'c', label: 'Audit' },
        ],
        correctOptionId: 'a',
        explanation:
          'Announce is 4th. Since Migrate immediately follows Audit and Deploy cannot be 1st, the only valid order is Audit → Migrate → Deploy → Announce.',
      },
    ],
  },

  3: {
    stageNumber: 3,
    title: 'First-Principles Reframe',
    pillar: 'synthesis',
    pillarLabel: 'CREATIVE SYNTHESIS',
    rounds: [
      {
        id: 's3-r1',
        noodlePrompt: 'Skip the generic AI playbook. Think from first principles.',
        scenarioTitle: 'Day-4 Drop-Off',
        scenarioBody:
          'New users love Day 1 of your learning app, but 70% vanish by Day 4. An AI assistant suggests: “Send 3 daily push notifications with exclamation marks.”',
        question: 'What is the strongest first-principles move instead?',
        options: [
          {
            id: 'a',
            label: 'Shrink Day 2 to 3 sessions & show visible progress early',
            sublabel: 'Lower activation friction and prove personal gain before habits fade.',
          },
          {
            id: 'b',
            label: 'Add a 20-screen onboarding tutorial',
            sublabel: 'Explain every button before letting them start.',
          },
          {
            id: 'c',
            label: 'Send 5 push notifications instead of 3',
            sublabel: 'More reminders force compliance.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'Notifications treat the symptom (forgetting) instead of the cause (effort > perceived reward). Making early wins effortless and tangible builds real pull.',
      },
      {
        id: 's3-r2',
        noodlePrompt: 'Redesign the system, not the calendar.',
        scenarioTitle: '6 Hours of Aimless Meetings',
        scenarioBody:
          'A 6-person team spends 6 hours every week in status meetings, yet big product decisions still get delayed by two weeks.',
        question: 'Which structural change fixes the root bottleneck?',
        options: [
          {
            id: 'a',
            label: 'Replace status readouts with a 1-page written decision memo',
            sublabel: 'Use live time strictly to resolve open trade-offs with one named owner.',
          },
          {
            id: 'b',
            label: 'Use an AI notetaker to transcribe all 6 hours',
            sublabel: 'Longer transcripts create clarity automatically.',
          },
          {
            id: 'c',
            label: 'Split the 6 hours into twelve 30-minute status calls',
            sublabel: 'Same updates, more calendar fragmentation.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'Recording a broken meeting still wastes 6 hours. Separating async status from owned decision memos removes the actual bottleneck.',
      },
      {
        id: 's3-r3',
        noodlePrompt: 'Final Stage 3 challenge: find the durable moat.',
        scenarioTitle: 'The Free Clone',
        scenarioBody:
          'A well-funded competitor launches a free clone of your core feature set overnight. Panic sets in.',
        question: 'Where does a small team build an advantage a clone can’t copy?',
        options: [
          {
            id: 'a',
            label: 'Cut your price to $0 and hope for ads',
            sublabel: 'Race to the bottom against deeper pockets.',
          },
          {
            id: 'b',
            label: 'Own a sharp niche workflow + user taste & progress history',
            sublabel: 'Deeply solved edge cases and accumulated personal progress create real switching value.',
          },
          {
            id: 'c',
            label: 'Add 15 unrelated AI features this weekend',
            sublabel: 'Bloat the interface to look bigger.',
          },
        ],
        correctOptionId: 'b',
        explanation:
          'Features are cheap to clone; taste, tight niche focus, and accumulated user progress compound over time.',
      },
    ],
  },

  4: {
    stageNumber: 4,
    title: 'Adversarial Steelmanning',
    pillar: 'focus',
    pillarLabel: 'LIFETIME PRO · FOCUS',
    rounds: [
      {
        id: 's4-r1',
        noodlePrompt: 'Welcome to Lifetime Pro! Steelman the opposing view.',
        scenarioTitle: 'Remote vs. In-Person Debate',
        scenarioBody:
          'You strongly believe remote work is superior. Before pitching a permanent remote policy to your CEO, you want to steelman the strongest counter-argument.',
        question: 'Which statement is a true steelman (not a strawman)?',
        options: [
          {
            id: 'a',
            label: '“Managers just want to micromanage people at desks.”',
            sublabel: 'Attacks motive instead of the strongest case.',
          },
          {
            id: 'b',
            label: '“High-bandwidth spontaneous collaboration speeds up ambiguous early-stage work.”',
            sublabel: 'Captures the strongest genuine trade-off you must solve for.',
          },
          {
            id: 'c',
            label: '“Offices are old-fashioned and expensive.”',
            sublabel: 'Restates your own side.',
          },
        ],
        correctOptionId: 'b',
        explanation:
          'Steelmanning forces you to address the real trade-off (high-bandwidth ambiguity), which makes your final proposal 10x more persuasive.',
      },
      {
        id: 's4-r2',
        noodlePrompt: 'Stress-test your own pricing decision.',
        scenarioTitle: 'One-Time Price vs. Subscription',
        scenarioBody:
          'You chose a $29 one-time lifetime unlock for your app. What is the single sharpest counter-argument you must plan around?',
        question: 'Pick the strongest steelman against one-time pricing:',
        options: [
          {
            id: 'a',
            label: '“Ongoing API & server costs per active user must stay well below $29 lifetime.”',
            sublabel: 'Forces disciplined unit economics and lean architecture.',
          },
          {
            id: 'b',
            label: '“Users love paying monthly subscriptions forever.”',
            sublabel: 'Ignores real subscription fatigue.',
          },
          {
            id: 'c',
            label: '“Stripe does not support one-time payments.”',
            sublabel: 'Factually false.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'Great thinkers spot the structural constraint early: keeping per-user compute costs near zero makes one-time pricing both beloved and highly profitable.',
      },
    ],
  },

  5: {
    stageNumber: 5,
    title: 'Second-Order Consequence Map',
    pillar: 'logic',
    pillarLabel: 'LIFETIME PRO · LOGIC',
    rounds: [
      {
        id: 's5-r1',
        noodlePrompt: 'Think two moves ahead before pulling the lever.',
        scenarioTitle: 'Referral Bonus Launch',
        scenarioBody:
          'A consumer app offers "$20 instant cash for every friend who signs up with an email." Signups surge 500% in 48 hours.',
        question: 'What is the most likely second-order consequence?',
        options: [
          {
            id: 'a',
            label: 'Fake-account farming drains cash with near-zero retention',
            sublabel: 'Paying for unverified signups rewards gaming instead of real usage.',
          },
          {
            id: 'b',
            label: 'Every referred user immediately becomes a power user',
            sublabel: 'Cash incentives guarantee long-term intrinsic motivation.',
          },
          {
            id: 'c',
            label: 'Organic word-of-mouth doubles forever with zero cost',
            sublabel: 'Ignores incentive distortion.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'First-order thinking sees a signup spike; second-order thinking sees the incentive loop. Always tie rewards to a completed core action, not a raw email.',
      },
      {
        id: 's5-r2',
        noodlePrompt: 'Trace the hidden ripple effect.',
        scenarioTitle: 'Measuring Engineers by Lines of Code',
        scenarioBody:
          'An executive announces bonuses will be tied directly to lines of code merged per week.',
        question: 'What happens two months later?',
        options: [
          {
            id: 'a',
            label: 'Codebase bloats with verbose boilerplate & avoided refactors',
            sublabel: 'Deleting bad code shrinks your bonus, so complexity explodes.',
          },
          {
            id: 'b',
            label: 'Software quality and elegance skyrocket',
            sublabel: 'More lines always means better architecture.',
          },
          {
            id: 'c',
            label: 'Bugs drop to zero automatically',
            sublabel: 'Line count has no link to defect rate.',
          },
        ],
        correctOptionId: 'a',
        explanation:
          'Goodhart’s Law in action: when a measure becomes a target, it ceases to be a good measure.',
      },
    ],
  },
};
