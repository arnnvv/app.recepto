export const FAQ_CATEGORIES = [
  {
    id: "understanding-recepto",
    label: "Understanding Recepto",
    description: "Learn what Recepto does and how it works",
    icon: "info",
  },
  {
    id: "identifying-leads",
    label: "Finding & Prioritizing Leads",
    description: "How we identify and prioritize high-intent leads",
    icon: "chart",
  },
  {
    id: "pricing-value",
    label: "Pricing & Value",
    description: "Understanding investment and value",
    icon: "dollar",
  },
  {
    id: "setup-optimization",
    label: "Setup & Optimization",
    description: "Setting up and optimizing your lead generation",
    icon: "settings",
  },
  {
    id: "using-platform",
    label: "Using the Platform",
    description: "Using the platform effectively",
    icon: "monitor",
  },
  {
    id: "delivery-model",
    label: "Delivery & Service",
    description: "Delivery model and service options",
    icon: "truck",
  },
  {
    id: "integrations-setup",
    label: "Integrations & Setup",
    description: "Integrations and technical setup",
    icon: "plug",
  },
  {
    id: "user-management",
    label: "User Management",
    description: "User management and access control",
    icon: "users",
  },
  {
    id: "organizational-network",
    label: "Network Tracking",
    description: "Organizational network tracking",
    icon: "network",
  },
  {
    id: "filters-targeting",
    label: "Filters & Targeting",
    description: "Filters and targeting options",
    icon: "filter",
  },
  {
    id: "platform-expectations",
    label: "Platform Expectations",
    description: "What to expect from the platform",
    icon: "info",
  },
  {
    id: "engaging-leads",
    label: "Engaging Leads",
    description: "Engaging with leads effectively",
    icon: "message",
  },
];

export const FAQ_QUESTIONS = {
  "understanding-recepto": [
    {
      id: "what-is-recepto",
      label: "What is Recepto and how is it different?",
      answer:
        'Recepto is built for revenue teams of B2B companies and only tracks 3rd party data and signals. Most other intent players track internal (1st party - website visitors, trials, etc.) or partner (2nd party) signals. Our core value comes from understanding "what to track" and "how" and "where" to track based on your business.\n\nRecepto focuses on your active prospects who may not have heard about your solution but are grappling with problems you can solve for. We go very deep into solving this one problem and help you expand the funnel with leads that you would not have got otherwise. In that sense we are complimentary to other ways you generate your leads today.\n\nRecepto is built on first principles from the grounds up; our founding team has a great mix of sales, marketing and AI experience. Once you see our product, you will know why is it unique and will be convinced that nothing like this exists in the world today that works so well that it feels like magic.',
    },
    {
      id: "what-is-play",
      label: "What is a Play?",
      answer:
        "Plays use your business triggers and signals to automatically find and contact prospects who have a problem that you solve for. Think of them as your tribal knowledge that is codified and scaled up so that your revenue teams can be more efficient.",
    },
    {
      id: "cold-outreach-or-intent",
      label: "Is this cold outreach, or always based on intent?",
      answer:
        "Recepto is always Intent + ICP (Ideal customer profile) based. We act on live buying signals rather than broad cold lists.",
    },
    {
      id: "data-sources",
      label: "Do you source data only from LinkedIn, or multiple sources?",
      answer:
        "We have 100+ sources from which we get our leads today. The number of sources are increasing on a consistent basis. We check across multiple source channels for each lead before bringing it into your account. Leads from Linkedin might be <10% of our total lead volume.",
    },
    {
      id: "genuine-intent",
      label: "How genuine is the intent tracking at Recepto?",
      answer:
        "Intent tracking at Recepto is 100% genuine. A lead is only created when a suitable signal or trigger is found.",
    },
    {
      id: "contact-details",
      label: "Is this a data dump or do we get actual contact details with context?",
      answer:
        "For any lead that is unlocked, you get context and enriched contacts of decision makers (wherever available). If the lead is sourced from a single public source, you would also get direct links to the source.",
    },
    {
      id: "signal-level",
      label: "Are signals at a prospect (person) or account level?",
      answer:
        "Both account and persona-level signals are tracked but the leads are typically created at a company level.",
    },
    {
      id: "finding-contacts",
      label: "How do you find names and contact details for leads?",
      answer:
        "We enrich from public sources, validate, and attach context to each contact. As far as enrichment is concerned, we might be just like any other enrichment site.",
    },
    {
      id: "source-attribution",
      label: "Where is the source attribution for each lead? Can we see the original source/post?",
      answer:
        "Typically a Play consists of multiple signals and triggers and hence leads within that Play might come from multiple sources. In cases where the source is singular, we show you the original source of that lead so that you have more context.",
    },
    {
      id: "ai-models",
      label: "Do you use crawlers or agents? What AI models generate messaging?",
      answer:
        "We use the latest LLMs and crawlers for collection and classification and copy generation, with human review as needed. Typically from a few million signals that we access everyday, we generate a few leads that might be relevant to you.",
    },
    {
      id: "private-forums",
      label: "Do you pull signals from private forums like Okta or Workday communities?",
      answer:
        "In case you are a member of any such private community, we can help you track those communities for relevant signals and also enrich the personas automatically. But that data only is visible in your account and remains private to you.",
    },
    {
      id: "edit-variables",
      label: "What does it mean to edit the variables in a Play?",
      answer:
        "A play typically is a set of business triggers and signals. For Recepto, these business triggers can be edited by you within the boundaries of that Play. The variables and filters typically are around your ICP or intent signals that you want to track.",
    },
  ],
  "identifying-leads": [
    {
      id: "intent-score",
      label: "How is the intent score calculated?",
      answer:
        "Our intent score is calculated from a combination of these factors:\n1) Match between your business signals and lead intent\n2) Match between your desired ICP and the source ICP\n3) Historical credibility of the source channel in surfacing the right intent for your industry.\n\nThe higher the intent score, the more relevant and hot the lead should be.",
    },
    {
      id: "leads-not-relevant",
      label: "Why are my leads not very relevant?",
      answer:
        "Typically, all leads are created from your subscribed Plays and by definition they hunt for leads based on ICP and Play variables defined by you.\n\nIn cases where the leads don't appear very relevant, we may need to sharpen your ICP, sharpen the variables in your play or abandon the current play and define new ones.",
    },
    {
      id: "few-leads",
      label: "Why do I have so few leads?",
      answer:
        "If the lead volume is low, we can increase it by:\n1) Widening your ICP definitions\n2) Relaxing some conditions or variables in the currently subscribed Plays\n3) Subscribing to more Plays.",
    },
    {
      id: "icp-match",
      label: "How do I know that a particular lead is from my ICP?",
      answer:
        "Before a lead is unlocked, there are tags (geography, industry, funding, employees, title, source) that gives you an idea whether a particular lead is within your ICP definition or not. Post unlocking, you get the details of the company as well as the decision makers and if they are outside your ICP definition, you can give feedback on that lead via our platform or reachout to us to rectify that.",
    },
    {
      id: "feedback-leads",
      label: "How can I give feedback on my leads generated through my Plays?",
      answer:
        "For each lead, you can go and give feedback on the relevancy. We encourage such feedbacks because it goes straight to our algorithm to improve it for you. If the feedback is positive, it tries to go deeper into that source and if its negative, it tries to avoid that source in future.",
    },
  ],
  "pricing-value": [
    {
      id: "pricing-work",
      label: "How does the pricing work?",
      answer:
        "We have 3 plans - Growth, Professional and Enterprise. Depending on your stage of the company and the budget, you can start with any of the first 3 plans. The primary difference in each of the plans is around the number of Plays you can subscribe to and the reach-out options that you have based on the leads created for you. This in turn affects the volume of the leads that you can get and the time you need to spend on Recepto to get positive responses.",
    },
    {
      id: "cost-per-lead",
      label: "Is there a cost of each lead?",
      answer:
        "Yes each lead on the Recepto platform varies from 2 credits to 10 credits depending on the lead scores and which Play does it come from.",
    },
    {
      id: "different-credits",
      label: "What's the rationale for different leads requiring different credits to unlock?",
      answer:
        "The number of credits required is primarily dependent on\n1) Intent score\n2) Whether the lead is generated from a generic Play or a premium Play.",
    },
    {
      id: "pilot-credits",
      label: "How many Pilot credits do I get? How do they work?",
      answer:
        "We give discretionary pilot credits on a case to case basis. These help you get familiar with our platform and build confidence in lead quality.",
    },
    {
      id: "credits-deducted",
      label: "When do my credits get deducted?",
      answer:
        "Credits are deducted as soon as a lead is unlocked and we get some CTA (Call to action - any one or more of email, phone, linkedin) for that lead. In case we can't get a CTA, the credits don't get deducted.",
    },
    {
      id: "purchase-credits",
      label: "How do I purchase more credits?",
      answer: "You can purchase more credits by going to Settings > Billing Details > Add On Credits.",
    },
    {
      id: "credits-usage",
      label: "How do I know how many credits were used and when?",
      answer: "You can see the usage of credits by going to Settings > Credits Usage.",
    },
    {
      id: "cost-per-credit",
      label: "What is the cost of each credit?",
      answer:
        "The cost of each credit is pegged to be close to a dollar. The exact cost varies based on which plan are you in, how many credits did you get in that plan and whether you ended up buying extra credits in that month or not.",
    },
    {
      id: "credits-carry-over",
      label: "Do Credits carry over to the next month?",
      answer:
        "Yes, you can carry over your credits to the next month provided the total credits in your account is less than 2X of the monthly credits in that plan and also that you are in any paid plan on the system.",
    },
    {
      id: "play-subscription-credits",
      label: "If I subscribe to a new play for $149, do I get credits as well?",
      answer:
        "Yes, whenever you subscribe to a new Play, you get 149 credits along with it that can be used to unlock leads from that Play.",
    },
    {
      id: "pricing-per-user",
      label: "Is pricing per user or per account?",
      answer: "Pricing is at the account level with pooled credits; you can add users without linear per-seat cost.",
    },
    {
      id: "manual-vs-automatic",
      label: "Is there a difference if leads are unlocked manually or automatically?",
      answer:
        "Yes, for a short time period, we are offering a 50% discount when our Scout agent unlocks the leads for you. So rather than X credits, you are charged X/2 credits for that lead.",
    },
    {
      id: "multi-channel-reachout",
      label: "How do you do multi channel reachout?",
      answer:
        "We currently use third party tools to enable the multi-channel reachouts. For email, we prefer Smartlead, for linkedin, we prefer HeyReach and for whatsapp and rich text messages, we prefer Twilio. Automated calling is planned soon.",
    },
  ],
  "setup-optimization": [
    {
      id: "improve-signals",
      label: "How can I improve my signals and triggers?",
      answer:
        "Signals and Triggers form the basis of what Plays are recommended to you and how they perform. The sharper you define them while filling our initial onboarding form or via the configurations screen, the better Plays are recommended to you. The Plays performance is also improved because the Play variables pick up values from your configuration page as well.",
    },
    {
      id: "improve-icp",
      label: "How can I improve my ICP (Ideal Customer Profile) tracking?",
      answer:
        "ICP consists of many dimensions. The main dimensions are Geography, Industry, Team size, Revenues, Funding Stage, Persona of buyer (Level and Department). You can tweak any of these variables based on your preference.",
    },
    {
      id: "multiple-icp",
      label: "Can I track multiple ICPs?",
      answer:
        "(Coming soon) Yes you will be able to track multiple ICPs within the same account and assign Plays to any of the ICPs defined in your account.",
    },
    {
      id: "algorithm-update",
      label: 'How soon does the algorithm update post my changes in "Configuration" section?',
      answer: "The algorithm gets updated in near real time.",
    },
  ],
  "using-platform": [
    {
      id: "premium-play",
      label: "What is a Premium Play?",
      answer:
        "Premium Plays are deeper and much more difficult to implement. But because of this same reason, they can give back leads that might be gold for you. Typically, Premium plays may have custom sources, deeper research driven tracking, bottom of the funnel leads or premium ICP targeting.",
    },
    {
      id: "cta-details",
      label: "What details will I get under CTA? Email? LinkedIn? Phone?",
      answer:
        "CTA (Call to Action) is a means to reach out to your prospect. Recepto will endeavour to give you at least one of Email, Linkedin, Twitter or Phone number when a lead is unlocked. In case the lead comes from a single identifiable source, you will also get the source link so that you have more context before you initiate your conversation.",
    },
    {
      id: "no-cta-after-unlock",
      label: "Why don't I see any CTA after I unlock a lead? How long do I have to wait?",
      answer:
        "In some cases, we get the intent but may not get the ICP or its CTA. In our experience, 50% of cases show CTAs immediately. For others, we hunt for 24 hours for public CTAs. If not found, you can ignore that lead and no credits will be deducted for such leads.",
    },
    {
      id: "system-refresh",
      label: "How often does the system refresh with new leads?",
      answer: "The system refreshes in near real time - as soon as a new lead is processed, it's immediately visible.",
    },
    {
      id: "export-leads",
      label: "Can I export my unlocked leads?",
      answer: "Yes, you can export your unlocked leads directly from the Recepto platform in CSV format.",
    },
    {
      id: "unibox",
      label: "What is Unibox?",
      answer:
        "Unibox is the central place where responses to your reach-outs flow in. You can see the original lead source, the initial message and the exact response that you got.",
    },
    {
      id: "outbox",
      label: "What is Outbox?",
      answer: "Outbox as the name suggests is where you can see what messages are going out to your prospects.",
    },
  ],
  "delivery-model": [
    {
      id: "platform-only",
      label: "Is Recepto a platform only, or do you also run it as a service?",
      answer:
        "Recepto is a platform that you can use on your own. We help with all the training and handholding required to achieve that",
    },
    {
      id: "autonomous-or-human",
      label: "Is execution autonomous or human-in-the-loop?",
      answer: "We support both autonomous execution and human-in-the-loop, and can also push data to your CRM.",
    },
    {
      id: "ai-sdr",
      label: "Do you have an AI SDR that handles outreach?",
      answer:
        "We orchestrate outreach via third-party tools; these integrations come out-of-the-box and are either available as an add-on or bundled in the plan costs.",
    },
    {
      id: "control-messages",
      label: "Do we control the exact messages and templates?",
      answer: "Yes. You approve copy and can customize templates and variables at a Play level",
    },
    {
      id: "ice-breaker",
      label: "What is the ice-breaker message and how is it created?",
      answer:
        "For any lead, Recepto is aware of the sources, the company behind it and the intent strength of a particular signal. Our AI reachout algorithm uses all this intent data along with your key value proposition to create an ice-breaker message that has the highest probability to get a response",
    },
  ],
  "integrations-setup": [
    {
      id: "crm-integration",
      label: "Do you integrate with our CRM (Salesforce, HubSpot)?",
      answer:
        "Yes, we can integrate with your CRM and push the leads and context directly to your existing sales stack",
    },
    {
      id: "marketing-campaigns",
      label: "Can I run marketing campaigns on the unlocked leads?",
      answer:
        "Yes, you can either use our infrastructure or can import the leads to your CRM / Sequencing tool to run campaigns on the Recepto leads",
    },
    {
      id: "own-tools",
      label: "I have my own HeyReach / Smartlead account. Can I keep using the same?",
      answer: "Yes, we can leverage your existing accounts to share the Recepto leads",
    },
  ],
  "user-management": [
    {
      id: "admin-vs-user",
      label: "What's the difference between Admin and user accounts?",
      answer:
        "Admin accounts have additional privileges like ability to change the configuration of ICP, editing the Plays and its Variables and also to subscribe or unsubscribe to a Play. Members typically don't have these editing rights and only have view rights.\n\nAlso, Admins can invite other Admins / Members and see org-wide analytics. Members can invite members and see personal analytics",
    },
    {
      id: "invite-users",
      label: "How can I invite other people in my organization?",
      answer:
        "Number of invites are limited by the plan you are on. Within the plan, you can invite other people directly from the platform.",
    },
    {
      id: "leads-visibility",
      label: "Is an unlocked lead visible to all org users in the CRM?",
      answer: "Yes, an unlocked lead is visible to all users in the organization.",
    },
    {
      id: "agency-multiple-clients",
      label: "I am an agency and have multiple clients. How do I use Recepto across those clients?",
      answer:
        "You can create multiple ICP profiles (one for each of your clients) and have Plays mapped to that specific ICP",
    },
  ],
  "organizational-network": [
    {
      id: "professional-network",
      label: "What does tracking my own professional network mean?",
      answer:
        "Recepto enables you to connect your business WhatsApp groups and public Slack channels that you are part of to your account. Any relevant leads coming from those groups or workspaces also flow in to your Recepto account. If you are in any paid plan (Growth onwards), this data remains private to your account. The benefit from Recepto is that it automatically enriches the person behind the intent so that you can reach out to them easily. We leave it to your discretion to disclose to the community admins that you have connected your workspaces and groups to Recepto.\n\nIn addition to this, you can also track your named prospects actively on LinkedIn for any signals.",
    },
    {
      id: "organizational-rollups",
      label: "What are Organizational Rollups?",
      answer:
        "Recepto has a feature that for admins, they would be able to see enriched leads coming out from the business networks of all members and other admins if its connected to the Recepto platform. This helps you not miss any leads and leverage your own organizational network to the fullest",
    },
  ],
  "filters-targeting": [
    {
      id: "company-size-filter",
      label: "Can we hard-enforce company size (e.g., 51–100) as a condition?",
      answer:
        "Yes. With Plays, we can enforce exact ranges like 51–100 people in the ICP and combine with other intent data to give highly relevant leads",
    },
    {
      id: "headquarter-vs-team-location",
      label: "Is headquarter location used, or team location, in filters?",
      answer: "We can filter by HQ, operational location, or both depending on your ICP definition.",
    },
    {
      id: "named-prospects",
      label: 'Can we create a "Named Prospects" tab for our top 30 accounts?',
      answer:
        "Yes. We can monitor a direct list of named prospects and surface new signals automatically. Leads from named prospects generally have a higher Intent score",
    },
  ],
  "platform-expectations": [
    {
      id: "meeting-booking-rate",
      label: "What meeting booking rate should we expect?",
      answer:
        "This number varies dramatically across channels and plays. You can hope to see 5% to 10% positive response rates on an average for your reachouts with Recepto. From those responses, you can expect 50% meeting rates. These numbers are for automated responses. Manual responses would definitely be higher if done well.",
    },
    {
      id: "response-rates-channels",
      label: "What response rates should we expect per channel?",
      answer:
        "Typical early benchmarks: LinkedIn ≈ 20% reply, WhatsApp ≈ 10%, email varies with domain warmup and copy but should be around 2 to 3%",
    },
    {
      id: "leads-exclusive",
      label: "Are leads exclusive, or shared with other clients?",
      answer:
        "Leads may be shared across max 3 clients of same industry. Under our fair usage policy, We limit only three unlocks per lead to the first three requesters.",
    },
  ],
  "engaging-leads": [
    {
      id: "explain-finding-contacts",
      label: "How should we explain to prospects how we found their contact?",
      answer:
        "Be transparent: we used publicly available or user-permitted sources and reached out due to a relevant intent signal.",
    },
    {
      id: "whatsapp-us-numbers",
      label: "Can Recepto send WhatsApp messages to US numbers?",
      answer:
        "WhatsApp is limited in the US; we use rich SMS plus LinkedIn and email as primary channels for US prospects",
    },
    {
      id: "us-outreach-priorities",
      label: "For US-focused outreach, which channels should we prioritize?",
      answer: "Prioritize LinkedIn, rich SMS, and email for the US market.",
    },
    {
      id: "automate-linkedin",
      label: "Can we automate LinkedIn outreach safely? What daily limits?",
      answer: "Yes, using tools like HeyReach; cap around 10 messages per account per day to stay safe.",
    },
    {
      id: "email-accounts-needed",
      label: "How many email accounts do we need to meaningfully scale outreach?",
      answer:
        "Plan for 2-3 warmed email accounts across 2-3 domains each with about 30 sends per account per day including follow-ups.",
    },
    {
      id: "multi-channel-cadence",
      label: "What multi-channel cadence performs best for cold-to-warm sequences?",
      answer: "A good starter: Email Day0, WhatsApp Day3, LinkedIn Day5, then repeat with tailored follow-ups.",
    },
    {
      id: "how-found-number",
      label: "How did you find my number and send WhatsApp messages?",
      answer: "We enriched public data to find contact info and used Twilio to send compliant messages.",
    },
  ],
};
